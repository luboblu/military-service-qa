// FR-01 user context, FR-03 concept cards, FR-04 guides.
// Cards and guides are reviewed, fixed text (extractive, like the SYSTEM FAQ): the AI only translates them.
import content from "./content.json";

interface Src { title: string; url: string }
export interface Concept { id: string; topic: string; myth: string; fact: string; agency: string; sources: Src[]; keywords: string[] }
interface Step { title: string; where: string; time: string; docs: string[]; note: string }
export interface Guide { id: string; title: string; audience: string; steps: Step[]; reminders: string[]; links: Src[]; sources: Src[] }

const C = content as { concepts: Concept[]; guides: Guide[]; reviewed: boolean };
export const CONCEPTS = C.concepts;
export const GUIDES = C.guides;

// ---- FR-01: non-sensitive context chosen from fixed options (never free text, never personal data) ----
export const CONTEXT_OPTIONS = {
  identity: { general: "一般役男", study: "出境就學役男（國外）", study_cn: "出境就學役男（大陸地區）", overseas: "僑民役男（或想申請僑民身分）", family: "家屬代為詢問" },
  location: { tw: "目前在國內", abroad: "目前在國外" },
  stage: {
    pre: "未滿 18 歲／尚未收到兵籍調查通知",
    survey: "兵籍調查",
    exam: "徵兵檢查（體檢）",
    draft: "已體檢，等待抽籤或入營",
    exit: "準備出境",
    returned: "在國外生活或就學，返國期間",
  },
} as const;

export type UserContext = { identity?: string; location?: string; stage?: string };

/** Keeps only whitelisted option keys and returns a Chinese description for the prompts (or ""). */
export function describeContext(raw: unknown): { ctx: UserContext; text: string } {
  const ctx: UserContext = {};
  const parts: string[] = [];
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  for (const [field, label] of [["identity", "身分"], ["location", "所在地"], ["stage", "辦理階段"]] as const) {
    const opts = CONTEXT_OPTIONS[field] as Record<string, string>;
    const v = String(r[field] ?? "");
    if (v in opts) {
      ctx[field] = v;
      parts.push(`${label}：${opts[v]}`);
    }
  }
  return { ctx, text: parts.join("；") };
}

// ---- FR-03 / FR-04: fixed text ----
const srcLines = (s: Src[]) => s.map((x, i) => `${i + 1}. ${x.title}${x.url ? `：${x.url}` : ""}`).join("\n");

export function conceptText(c: Concept): string {
  return [
    `**常見誤解**\n${c.myth}`,
    `**正確觀念**\n${c.fact}`,
    `**應洽機關**\n${c.agency}`,
    `**官方出處**\n${srcLines(c.sources)}`,
    "以上為通案說明，不代表對個人資格的認定；個案請以應洽機關的答覆為準。",
  ].join("\n\n");
}

export function guideText(g: Guide): string {
  const out = [`**${g.title}**`, `**適用對象**：${g.audience}`];
  for (const st of g.steps) {
    const lines = [`**${st.title}**`];
    if (st.where) lines.push(`- 辦理地點：${st.where}`);
    if (st.time) lines.push(`- 作業時間：${st.time}`);
    for (const d of st.docs) lines.push(`- 應備：${d}`);
    if (st.note) lines.push(`- 說明：${st.note}`);
    out.push(lines.join("\n"));
  }
  if (g.reminders.length) out.push(`**提醒事項**\n${g.reminders.map((r) => `- ${r}`).join("\n")}`);
  out.push(`**官方入口**\n${srcLines(g.links)}`);
  out.push(`**資料出處**\n${srcLines(g.sources)}`);
  out.push("個案狀況或文件有疑義，請洽戶籍地區公所兵役課（信義區公所 02-2723-9777，Email：bp-10416@gov.taipei）。實際申辦請至上列官方入口或臨櫃辦理。");
  return out.join("\n\n");
}

/** Public list for the page's menus (titles only; the text itself comes through /api/chat so it can be translated). */
export const CONTENT_MENU = {
  context: CONTEXT_OPTIONS,
  concepts: CONCEPTS.map((c) => ({ id: c.id, topic: c.topic, myth: c.myth })),
  guides: GUIDES.map((g) => ({ id: g.id, title: g.title })),
  reviewed: C.reviewed,
};
