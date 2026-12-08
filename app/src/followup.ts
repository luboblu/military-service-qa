// Short replies that accept the assistant's own offer ("要我再列出…嗎？" → "好"), ported from the NTPU
// assistant's conversation_guardrail.py (_is_affirmative_reply / _pending_offer / _offer_action).
// Deterministic on purpose: a bare 「好」 must never be left to the model to guess.
import type { Turn } from "./llm";

const AFFIRMATIVE_RE = new RegExp(
  "^(?:好的|好啊|好呀|好喔|好哦|好|我要|要的|要啊|要|我需要|需要|可以的|可以啊|可以|" +
    "麻煩你了|麻煩您了|麻煩你|麻煩您|麻煩了|麻煩|請幫我|幫我|拜託|請|當然|對啊|對|" +
    "是的|嗯嗯|嗯|ok|okay|yes|sure|please|vâng|có|được){1,4}" +
    "(?:整理|整理一下|列出來|列一下|說明|說一下)?(?:一下)?(?:了|吧|喔|哦|啊|呀|囉)*(?:謝謝|感謝|謝謝你|謝謝您|thanks|thank you)?$",
  "i",
);
const PENDING_OFFER_RE =
  /如果(?:你|您)(?:要|需要|想|願意)|(?:需要|要|想)的話|(?:我|也)(?:也)?可以(?:再|直接|幫|替|為)|要不要|是否需要|需要我|需不需要|可以再問我/;
const OFFER_ACTION_RE =
  /(?:幫(?:你|您)|為(?:你|您)|替(?:你|您))?(?:再|直接)?(?<action>(?:整理成|整理|列出|提供|做成|比較|說明|查詢|解釋|告訴你|告訴您).+)$/;

/** Head + tail of a long turn: offers and closing questions sit at the end of an answer. */
export function clipTurn(content: string): string {
  const c = content.trim();
  return c.length > 1200 ? `${c.slice(0, 800)}\n…\n${c.slice(-400)}` : c;
}

export function isAffirmative(q: string): boolean {
  const text = q.trim().toLowerCase().replace(/[\s，,、：:；;！？!?。.~～]+/g, "");
  return Boolean(text) && text.length <= 16 && AFFIRMATIVE_RE.test(text);
}

/** The offer made at the end of the immediately preceding answer, if any. */
export function pendingOffer(history: Turn[]): string | null {
  const last = history[history.length - 1];
  if (!last || last.role !== "assistant") return null;
  const tail = last.content.slice(-500).replace(/\*\*/g, "");
  const sentences = tail.split(/(?<=[。！？!?])|\n/);
  for (let i = sentences.length - 1; i >= 0; i--) {
    const s = (sentences[i] || "").trim();
    if (s && PENDING_OFFER_RE.test(s)) return s.slice(-300);
  }
  return null;
}

function offerAction(offer: string): string {
  const m = offer.match(OFFER_ACTION_RE);
  return (m?.groups?.action || offer).trim().replace(/[嗎呢]?[。！？!?.]*$/, "");
}

/**
 * "好" right after an offer → "<previous question>：<offered content>".
 * Returns null when the reply isn't an acceptance; `bare` is true for a lone 「好」 with nothing to accept (small talk).
 */
export function resolveAcceptance(question: string, history: Turn[]): { standalone: string | null; bare: boolean } {
  if (!isAffirmative(question)) return { standalone: null, bare: false };
  const offer = pendingOffer(history);
  const previous = [...history].reverse().find((t) => t.role === "user")?.content || "";
  if (!offer || !previous) return { standalone: null, bare: true };
  return { standalone: `${previous}：${offerAction(offer)}`, bare: false };
}
