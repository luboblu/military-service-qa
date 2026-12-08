// Error reports (FR-12, DR-03, AC-12), modelled on the NTPU assistant's /api/feedback:
// thumbs up/down + whitelisted reasons + short comment. Unlike AIA (log events), reports go to D1
// so 兵役課 staff can review and close them on /admin. Personal data is masked before storage.
import type { Env } from "./llm";
import { redactPII } from "./guard";

export const REASONS: Record<string, string> = {
  wrong_info: "資訊錯誤，與實際規定不符",
  outdated: "資訊過時",
  off_topic: "答非所問",
  too_vague: "太籠統，不夠具體",
  bad_source: "找不到出處或連結有誤",
  bad_translation: "翻譯有誤或看不懂",
  other: "其他",
};
const STATUSES = ["new", "in_progress", "resolved", "dismissed"];
const MAX_COMMENT = 500;

type Json = (obj: unknown, status?: number) => Response;

const clip = (v: unknown, n: number) => redactPII(String(v ?? "").trim()).text.slice(0, n);

export async function submitFeedback(req: Request, env: Env, json: Json): Promise<Response> {
  if (!env.DB) return json({ error: "回報功能尚未啟用" }, 503);
  let b: Record<string, unknown>;
  try {
    b = await req.json();
  } catch {
    return json({ error: "請以 JSON 傳送" }, 400);
  }
  const rating = String(b.rating || "").toLowerCase();
  if (rating !== "up" && rating !== "down") return json({ error: "rating 必須是 up 或 down" }, 400);
  const messageId = String(b.message_id || "").trim().slice(0, 64);
  if (!/^[A-Za-z0-9-]{8,64}$/.test(messageId)) return json({ error: "缺少 message_id" }, 400);
  const reasons = [...new Set((Array.isArray(b.reasons) ? b.reasons : []).filter((r): r is string => typeof r === "string" && r in REASONS))];
  const sources = (Array.isArray(b.sources) ? b.sources : [])
    .slice(0, 8)
    .map((s) => ({ id: String((s as { id?: unknown })?.id ?? "").slice(0, 16), title: String((s as { title?: unknown })?.title ?? "").slice(0, 120) }));
  // Re-submitting the same message (e.g. changing 👍 to 👎) updates the report instead of duplicating it.
  await env.DB.prepare(
    `INSERT INTO feedback (message_id, rating, reasons, comment, question, answer, sources, type, model, lang)
     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)
     ON CONFLICT (message_id) DO UPDATE SET rating = ?2, reasons = ?3, comment = ?4, created_at = datetime('now')`,
  )
    .bind(
      messageId, rating, JSON.stringify(reasons), clip(b.comment, MAX_COMMENT), clip(b.question, 500), clip(b.answer, 4000),
      JSON.stringify(sources), String(b.type || "").slice(0, 16), String(b.model || "").slice(0, 64), String(b.lang || "").slice(0, 8),
    )
    .run();
  return json({ status: "ok" });
}

// ---- Staff side (/admin) -------------------------------------------------------------
function authorized(req: Request, env: Env): boolean {
  const token = env.ADMIN_TOKEN || "";
  const got = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (token.length < 8 || got.length !== token.length) return false;
  let diff = 0;
  for (let i = 0; i < token.length; i++) diff |= token.charCodeAt(i) ^ got.charCodeAt(i);
  return diff === 0;
}

export async function adminApi(req: Request, env: Env, json: Json, path: string): Promise<Response> {
  if (!env.DB || !env.ADMIN_TOKEN) return json({ error: "管理功能尚未設定（需要 D1 與 ADMIN_TOKEN）" }, 503);
  if (!authorized(req, env)) return json({ error: "未授權" }, 401);
  const url = new URL(req.url);

  if (path === "/api/admin/feedback" && req.method === "GET") {
    const status = url.searchParams.get("status") || "";
    const rating = url.searchParams.get("rating") || "";
    const limit = Math.min(200, Math.max(1, Number(url.searchParams.get("limit")) || 50));
    const where: string[] = [];
    const params: string[] = [];
    if (STATUSES.includes(status)) (where.push(`status = ?${params.length + 1}`), params.push(status));
    if (rating === "up" || rating === "down") (where.push(`rating = ?${params.length + 1}`), params.push(rating));
    const { results } = await env.DB.prepare(
      `SELECT * FROM feedback ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY created_at DESC LIMIT ${limit}`,
    ).bind(...params).all();
    return json({ reasons: REASONS, items: results });
  }

  if (path === "/api/admin/stats" && req.method === "GET") {
    const days = Math.min(365, Math.max(1, Number(url.searchParams.get("days")) || 30));
    const since = `-${days} days`;
    const q = (sql: string) => env.DB!.prepare(sql).bind(since).all().then((r) => r.results);
    const [feedback, byCategory, byHandling, byLang, byDay, total] = await Promise.all([
      q(`SELECT rating, status, COUNT(*) AS n FROM feedback WHERE created_at >= datetime('now', ?1) GROUP BY rating, status`),
      q(`SELECT category, COUNT(*) AS n, SUM(handling = 'referral') AS referral, SUM(handling = 'need_info') AS need_info FROM question_stats WHERE created_at >= datetime('now', ?1) GROUP BY category ORDER BY n DESC`),
      q(`SELECT handling, COUNT(*) AS n FROM question_stats WHERE created_at >= datetime('now', ?1) GROUP BY handling`),
      q(`SELECT lang, COUNT(*) AS n FROM question_stats WHERE created_at >= datetime('now', ?1) GROUP BY lang`),
      q(`SELECT date(created_at, '+8 hours') AS day, COUNT(*) AS n FROM question_stats WHERE created_at >= datetime('now', ?1) GROUP BY day ORDER BY day`),
      q(`SELECT COUNT(*) AS n, SUM(has_context) AS with_context FROM question_stats WHERE created_at >= datetime('now', ?1)`),
    ]);
    return json({ days, feedback, last30days: feedback, questions: { total: total[0], byCategory, byHandling, byLang, byDay } });
  }

  const m = path.match(/^\/api\/admin\/feedback\/(\d+)$/);
  if (m && req.method === "PATCH") {
    let b: Record<string, unknown>;
    try {
      b = await req.json();
    } catch {
      return json({ error: "請以 JSON 傳送" }, 400);
    }
    const status = String(b.status || "");
    if (!STATUSES.includes(status)) return json({ error: "status 不正確" }, 400);
    const note = String(b.staff_note ?? "").slice(0, 1000);
    const done = status === "resolved" || status === "dismissed";
    await env.DB.prepare(
      `UPDATE feedback SET status = ?1, staff_note = ?2, handled_at = ${done ? "datetime('now')" : "NULL"} WHERE id = ?3`,
    ).bind(status, note, Number(m[1])).run();
    return json({ status: "ok" });
  }
  return json({ error: "not found" }, 404);
}

/** DR-03: reports are kept for 1 year after they were handled, then deleted. */
export async function purgeOldFeedback(env: Env): Promise<number> {
  if (!env.DB) return 0;
  const r = await env.DB.prepare(
    `DELETE FROM feedback WHERE status IN ('resolved', 'dismissed') AND handled_at < datetime('now', '-1 year')`,
  ).run();
  return r.meta.changes ?? 0;
}
