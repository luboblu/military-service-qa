// SYSTEM FAQ: questions about the assistant itself get fixed, reviewed answers
// (extractive, not generated) — same approach as the NTPU assistant's system_faq.py.
import content from "./system_content.json";

export interface SystemFaq {
  id: string;
  aliases: string[];
  answer_zh: string;
  answer_en: string;
}

export const SYSTEM_FAQS = (content as { faqs: SystemFaq[] }).faqs;

const norm = (s: string) => s.toLowerCase().replace(/[\s\p{P}\p{S}]/gu, "").replace(/臺/g, "台");

/** Deterministic match: the question is essentially one of the aliases (not a longer military question). */
export function matchSystemFaq(question: string): SystemFaq | null {
  const q = norm(question);
  if (!q || q.length > 30) return null;
  for (const f of SYSTEM_FAQS) {
    for (const a of f.aliases) {
      const n = norm(a);
      if (q === n || (q.includes(n) && q.length <= n.length + 6)) return f;
    }
  }
  return null;
}

export function systemFaqById(id: unknown): SystemFaq | null {
  return SYSTEM_FAQS.find((f) => f.id === id) || null;
}

export const SYSTEM_FAQ_MENU = SYSTEM_FAQS.map((f) => `${f.id}（${f.aliases.slice(0, 3).join("／")}）`).join("；");
