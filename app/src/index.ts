import { mentionedDistrict, officeChunks, dutyIndex, mainContacts } from "./office";
import kb from "./kb.json";
import { Index, type Chunk, type Hit } from "./search";
import { answer, isChinese, languageName, toChineseQuery, translate, type Env, type OnDelta, type Turn } from "./llm";
import { handleMcp } from "./mcp";
import { hybridSearch } from "./embed";
import { analyze, directSearch, retrieve, type Analysis } from "./retrieve";
import { evidenceSufficient, looksLikeInjection, PII_NOTICE, redactPII, unsupportedTopic } from "./guard";
import { adminApi, purgeOldFeedback, submitFeedback } from "./feedback";
import { matchSystemFaq, systemFaqById, SYSTEM_FAQ_MENU, type SystemFaq } from "./system";
import { resolveAcceptance } from "./followup";
import { CONCEPTS, CONTENT_MENU, GUIDES, conceptText, describeContext, guideText } from "./content";

const data = kb as { builtAt: string; chunks: Chunk[] };
const index = new Index(data.chunks);

const MAX_Q = 500;
// Use a citywide referral when the local office is unknown.
const OFFICE = "戶籍地區公所兵役課或臺北市政府兵役局 (02)2365-4361";

const API_HEADERS = {
  "cache-control": "no-store",
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin",
};

function json(obj: unknown, status = 200, extra: Record<string, string> = {}) {
  return Response.json(obj, { status, headers: { ...API_HEADERS, ...extra } });
}

/** Fixed replies, written once in Chinese (translated for foreign-language users). */
const MSG = {
  injection: "抱歉，我只能依兵役課的官方資料回答兵役相關問題，無法變更系統規則或角色。請直接描述你想了解的兵役事項。",
  outOfScope: (topic: string) =>
    `抱歉，${topic ? `「${topic}」` : "這個問題"}不在本服務範圍內。我只能回答臺灣兵役相關問題，例如役男出境、出境就學、僑民役男、緩徵、體檢、抽籤與入營。`,
  chat: "你好！我是信義役點通，可以回答役男出境、出境就學、僑民役男、緩徵、體檢、抽籤與入營等問題。請直接描述你的情況與想辦的事。",
  noEvidence: `知識庫裡找不到足以回答這個問題的資料，為避免提供錯誤資訊，這題先不由 AI 回答。建議洽詢${OFFICE}。`,
  degraded: `AI 回答服務暫時無法使用。以下是最相關的原文段落；如需協助請洽${OFFICE}：`,
};

type Kind = "answer" | "system" | "refusal" | "referral" | "degraded" | "concept" | "guide";
type Body = { question?: unknown; history?: unknown; context?: unknown; concept?: unknown; guide?: unknown; lang?: unknown };
// A sample sentence in the page's language, so translate() picks the right target language for fixed text.
const LANG_PROBE: Record<string, string> = { en: "Please explain in English.", vi: "Vui lòng giải thích bằng tiếng Việt." };
interface Emit {
  meta(m: Record<string, unknown>): void;
  delta: OnDelta;
  stage?(name: "understand" | "search" | "write"): void; // progress shown while waiting
}

async function reply(env: Env, zh: string, question: string, foreign: boolean, emit: Emit): Promise<{ text: string; original?: string }> {
  if (!foreign) {
    emit.delta(zh);
    return { text: zh };
  }
  try {
    const tr = await translate(env, zh, question, emit.delta);
    return { text: tr.text, original: zh };
  } catch {
    emit.delta(zh);
    return { text: zh };
  }
}

async function systemReply(env: Env, f: SystemFaq, question: string, foreign: boolean, emit: Emit) {
  if (foreign && languageName(question) !== "Vietnamese" && /^[\x00-\x7F\s]*$/.test(question.replace(/[’‘“”]/g, ""))) {
    emit.delta(f.answer_en);
    return { text: f.answer_en, original: f.answer_zh };
  }
  return reply(env, f.answer_zh, question, foreign, emit);
}

/** The whole chat pipeline; JSON and SSE endpoints differ only in how `emit` delivers it. */
async function runChat(env: Env, body: Body, emit: Emit): Promise<Record<string, unknown>> {
  // FR-03 / FR-04: a concept card or guide picked from the menu is fixed, reviewed text (only translated).
  const card = CONCEPTS.find((c) => c.id === body.concept);
  const guide = GUIDES.find((g) => g.id === body.guide);
  if (card || guide) {
    const probe = LANG_PROBE[String(body.lang)] || "";
    const zh = card ? conceptText(card) : guideText(guide!);
    const srcs = (card ? card.sources : guide!.sources).map((x, i) => ({ n: i + 1, id: `${card ? "concept" : "guide"}:${(card || guide)!.id}`, source: x.title, title: "", url: x.url, crawled: "" }));
    const type: Kind = card ? "concept" : "guide";
    emit.meta({ type, sources: srcs });
    const r = await reply(env, zh, probe, Boolean(probe), emit);
    return { type, pii: [], message_id: crypto.randomUUID(), ...r, sources: srcs, model: r.original ? "AI 翻譯" : "" };
  }

  const raw = String(body.question || "").trim().slice(0, MAX_Q);
  if (!raw) throw new HttpError(400, "請輸入問題");
  const { text: contextText } = describeContext(body.context);

  // FR-11 / NFR-02: mask personal data before anything reaches the AI service.
  const { text: question, found: pii } = redactPII(raw);
  const history: Turn[] = (Array.isArray(body.history) ? body.history : [])
    .filter((t): t is Turn => t && (t.role === "user" || t.role === "assistant") && typeof t.content === "string")
    .slice(-6)
    .map((t) => ({ role: t.role, content: redactPII(t.content).text }));
  const foreign = !isChinese(question);
  const prevUser = [...history].reverse().find((t) => t.role === "user")?.content || "";
  if (pii.length) {
    const note = foreign && languageName(question) !== "Vietnamese" ? PII_NOTICE.en : PII_NOTICE.zh;
    emit.delta(`${note}\n\n`);
  }

  // message_id lets the user attach a report to this answer; nothing is stored unless they do.
  const messageId = crypto.randomUUID();
  let analysis: Analysis | null = null;
  const done = (type: Kind, extra: Record<string, unknown>) => ({
    type, pii, message_id: messageId,
    ...(analysis ? { category: analysis.category, needs_info: analysis.needsInfo } : {}),
    ...extra,
  });
  const timings: Record<string, number> = {};
  const t0 = Date.now();

  // 1. Deterministic guards (no AI call).
  if (looksLikeInjection(question)) {
    emit.meta({ type: "refusal", sources: [] });
    return done("refusal", await reply(env, MSG.injection, question, foreign, emit));
  }
  const topic = unsupportedTopic(question);
  if (topic) {
    emit.meta({ type: "refusal", sources: [] });
    return done("refusal", await reply(env, MSG.outOfScope(topic), question, foreign, emit));
  }
  const sysDirect = matchSystemFaq(question);
  if (sysDirect && !mentionedDistrict(question)) {
    emit.meta({ type: "system", sources: [] });
    return done("system", { ...(await systemReply(env, sysDirect, question, foreign, emit)), faq: sysDirect.id });
  }

  // 2a. 「好／要」: accepting the previous answer's offer (deterministic, as in AIA); a bare 「好」 is small talk.
  const acc = resolveAcceptance(question, history);
  if (acc.bare) {
    emit.meta({ type: "system", sources: [] });
    return done("system", await reply(env, MSG.chat, question, foreign, emit));
  }
  const asked = acc.standalone || question;

  // 2b. Analyzer: follow-up resolution, intent/scope, injection, search queries + HyDE.
  emit.stage?.("understand");
  const candidate = !foreign && !history.length && !contextText && !pii.length ? directSearch(index, asked) : null;
  const direct = candidate && evidenceSufficient(candidate.queries, candidate.hits).ok ? candidate : null;
  if (!direct && env.OPENAI_API_KEY) {
    try {
      analysis = await analyze(env, asked, history, SYSTEM_FAQ_MENU, contextText);
    } catch (e) {
      console.error("analyze_failed", String(e));
    }
    timings.analyze = Date.now() - t0;
  }
  if (analysis?.injection) {
    emit.meta({ type: "refusal", sources: [] });
    return done("refusal", await reply(env, MSG.injection, question, foreign, emit));
  }
  if (analysis?.intent === "SYSTEM" && !mentionedDistrict(question)) {
    const f = systemFaqById(analysis.systemFaq) || systemFaqById("system-capabilities")!;
    emit.meta({ type: "system", sources: [] });
    return done("system", { ...(await systemReply(env, f, question, foreign, emit)), faq: f.id });
  }
  if (analysis?.intent === "CHAT") {
    emit.meta({ type: "system", sources: [] });
    return done("system", await reply(env, MSG.chat, question, foreign, emit));
  }
  if (analysis?.intent === "OUT_OF_SCOPE") {
    emit.meta({ type: "refusal", sources: [] });
    return done("refusal", await reply(env, MSG.outOfScope(""), question, foreign, emit));
  }

  // 3. Retrieval (hybrid search over rewritten queries + HyDE, then rerank).
  emit.stage?.("search");
  const q = !analysis && foreign ? `${await toChineseQuery(env, question)} ${question}` : asked;
  const r = direct ?? await retrieve(env, index, data.builtAt, q, analysis, prevUser, 6, contextText);
  Object.assign(timings, r.timings);
  const hits: Hit[] = r.hits;
  const sources = hits.map((h, i) => ({ n: i + 1, id: h.id, source: h.source, title: h.title, url: h.url, crawled: h.crawled }));
  const retrieval = { direct: !!direct, queries: r.queries, reranked: r.reranked, ms: timings };

  // 4. Evidence gate: don't let the model improvise when nothing relevant was found.
  const gate = evidenceSufficient(r.queries, hits);
  if (!gate.ok) {
    emit.meta({ type: "referral", sources: [], retrieval });
    return done("referral", { ...(await reply(env, MSG.noEvidence, question, foreign, emit)), retrieval, gate: gate.reason });
  }

  // 5. Answer (streamed), translated for foreign-language questions.
  emit.meta({ type: "answer", sources, retrieval });
  emit.stage?.("write");
  const standalone = analysis?.standalone && analysis.standalone !== question ? analysis.standalone : asked;
  let partial = "";
  try {
    const t = Date.now();
    const a = await answer(env, foreign ? question : standalone, history, hits, foreign, (d) => {
      partial += d;
      timings.firstDelta ??= Date.now() - t0;
      emit.delta(d);
    }, contextText);
    timings.answer = Date.now() - t;
    return done("answer", { ...(direct ? { category: direct.category } : {}), text: a.text, original: a.original, model: a.model, sources, retrieval });
  } catch (e) {
    if(e instanceof Error && e.message==="partial stream") {
      const notice=foreign?"[Response interrupted. Please retry.]":"【回答中斷，請重新提問。】";
      emit.delta("\n\n"+notice);
      return done("degraded", { text: partial + "\n\n" + notice, sources, retrieval });
    }
    console.error("llm_error", String(e));
    const text = `${MSG.degraded}\n\n` + hits.slice(0, 3).map((h, i) => `**[${i + 1}] ${h.title}**\n${h.text.slice(0, 400)}…`).join("\n\n");
    emit.delta(text);
    return done("degraded", { text, sources, retrieval });
  }
}

/** FR-14 / BR-04 / DR-04: one anonymous row per question (category, handling, type, language). Never the question text. */
async function recordStat(env: Env, body: Body, r: Record<string, unknown>): Promise<void> {
  if (!env.DB) return;
  const type = String(r.type || "");
  const category =
    type === "concept" ? "觀念澄清" : type === "guide" ? "申辦導覽" : type === "system" ? "系統說明" : type === "refusal" ? "範圍外或防護" :
    String(r.category || "其他兵役");
  const handling = ["referral", "refusal", "degraded"].includes(type) ? "referral" : r.needs_info ? "need_info" : "general";
  const lang = ["zh", "en", "vi"].includes(String(body.lang)) ? String(body.lang) : "zh";
  const hasContext = describeContext(body.context).text ? 1 : 0;
  try {
    await env.DB.prepare("INSERT INTO question_stats (category, handling, type, lang, has_context) VALUES (?1, ?2, ?3, ?4, ?5)")
      .bind(category, handling, type, lang, hasContext).run();
  } catch (e) {
    console.error("stat_failed", String(e));
  }
}

class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function readBody(req: Request): Promise<Body> {
  try {
    return await req.json();
  } catch {
    throw new HttpError(400, "請以 JSON 傳送 question");
  }
}

async function chatJson(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  try {
    const body = await readBody(req);
    let text = "";
    const result = await runChat(env, body, { meta: () => {}, delta: (d) => (text += d) });
    if (req.headers.get("user-agent") !== "military-qa-eval") ctx.waitUntil(recordStat(env, body, result)); // keep test runs out of the stats
    return json({ ...result, answer: text });
  } catch (e) {
    if (e instanceof HttpError) return json({ error: e.message }, e.status);
    console.error("chat_error", String(e));
    return json({ error: "server error" }, 500);
  }
}

function chatStream(req: Request, env: Env, ctx: ExecutionContext): Response {
  const { readable, writable } = new TransformStream<Uint8Array, Uint8Array>();
  const writer = writable.getWriter();
  const enc = new TextEncoder();
  const send = (event: string, payload: unknown) =>
    writer.write(enc.encode(`event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`)).catch(() => {});
  // Batch token deltas (one write per ~80 ms instead of per token): fewer writes, less CPU.
  let pendingText = "";
  let timer: ReturnType<typeof setTimeout> | null = null;
  const flush = () => {
    if (timer) clearTimeout(timer);
    timer = null;
    if (pendingText) send("delta", { text: pendingText });
    pendingText = "";
  };
  const delta = (d: string) => {
    pendingText += d;
    if (!timer) timer = setTimeout(flush, 80);
  };
  ctx.waitUntil(
    (async () => {
      try {
        const body = await readBody(req);
        const result = await runChat(env, body, { meta: (m) => { flush(); send("meta", m); }, delta, stage: (name) => send("stage", { name }) });
        flush();
        await send("done", result);
        await recordStat(env, body, result);
      } catch (e) {
        flush();
        await send("error", { error: e instanceof HttpError ? e.message : "server error" });
        if (!(e instanceof HttpError)) console.error("chat_error", String(e));
      } finally {
        await writer.close().catch(() => {});
      }
    })(),
  );
  return new Response(readable, { headers: { ...API_HEADERS, "content-type": "text/event-stream; charset=utf-8" } });
}

/** AIA: 每個 IP 每分鐘最多 15 次請求（Durable Object 精確計數；未綁定時不限制）。 */
async function limited(req: Request, env: Env): Promise<Response | null> {
  if (!env.RATE_LIMITER) return null;
  const ip = req.headers.get("cf-connecting-ip") || "unknown";
  try {
    const { ok, retryAfter } = await env.RATE_LIMITER.get(env.RATE_LIMITER.idFromName(ip)).check();
    if (ok) return null;
    return json({ error: "請求太頻繁，請稍後再試。Too many requests, please try again shortly." }, 429, { "retry-after": String(retryAfter) });
  } catch (e) {
    console.error("ratelimit_failed", String(e));
    return null; // fail open: never block real users because the limiter itself broke
  }
}

export { RateLimiter } from "./ratelimit";

export default {
  async fetch(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(req.url);
    const p = url.pathname;
    if (p === "/mcp" || p.startsWith("/api/admin/") || ((p === "/api/chat" || p === "/api/chat/stream" || p === "/api/feedback") && req.method === "POST")) {
      const blocked = await limited(req, env);
      if (blocked) return blocked;
    }
    if (p === "/mcp") return handleMcp(req, index, data.builtAt, (q, k, kind) => hybridSearch(env, index, data.builtAt, q, k, kind));
    if (p === "/api/content" && req.method === "GET") return json(CONTENT_MENU, 200, { "cache-control": "public, max-age=60" });
    if (p === "/api/health") return json({ ok: true, chunks: data.chunks.length + officeChunks.length + dutyIndex.chunks.length + mainContacts.length, builtAt: data.builtAt });
    if (p === "/api/search" && req.method === "GET") {
      const q = redactPII((url.searchParams.get("q") || "").slice(0, MAX_Q)).text;
      return json({ results: q ? (await hybridSearch(env, index, data.builtAt, q, 8)).map(({ text, ...h }) => ({ ...h, snippet: text.slice(0, 200) })) : [] });
    }
    if (p === "/api/chat" && req.method === "POST") return chatJson(req, env, ctx);
    if (p === "/api/chat/stream" && req.method === "POST") return chatStream(req, env, ctx);
    if (p === "/api/feedback" && req.method === "POST") return submitFeedback(req, env, json);
    if (p.startsWith("/api/admin/")) return adminApi(req, env, json, p);
    if (p.startsWith("/api/")) return json({ error: "not found" }, 404);
    return env.ASSETS.fetch(req);
  },
  async scheduled(_ctl: ScheduledController, env: Env): Promise<void> {
    const n = await purgeOldFeedback(env);
    if (n) console.log("feedback_purged", n);
  },
} satisfies ExportedHandler<Env>;
