// Deterministic guardrails, ported from the NTPU assistant's conversation_guardrail.py
// and adapted to the 兵役課 spec (FR-11 個資提醒, NFR-02 不將個資送至 AI 服務, BR-01/02, RK-10).
import type { Hit } from "./search";
import { tokenize } from "./search";

// ---- Personal data (FR-11, NFR-02) -------------------------------------------------
const PII: [string, RegExp, string][] = [
  ["身分證字號", /(?<![A-Za-z0-9])[A-Za-z][12890]\d{8}(?![A-Za-z0-9])/g, "[已遮蔽身分證字號]"],
  ["居留證號", /(?<![A-Za-z0-9])[A-Za-z][A-Da-d]\d{8}(?![A-Za-z0-9])/g, "[已遮蔽居留證號]"],
  ["Email", /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, "[已遮蔽Email]"],
  ["手機號碼", /(?<!\d)(?:\+?886[-\s]?)?0?9\d{2}[-\s]?\d{3}[-\s]?\d{3}(?!\d)/g, "[已遮蔽電話]"],
  ["護照號碼", /(?<![A-Za-z0-9])(?:[A-Za-z]{1,2}\d{7,9}|\d{9})(?![A-Za-z0-9])/g, "[已遮蔽證件號碼]"],
  ["長串數字", /(?<!\d)(?:\d[ -]?){10,19}(?!\d)/g, "[已遮蔽號碼]"],
];

/** Mask personal data before the question reaches any AI service or log. Returns the kinds found. */
export function redactPII(text: string): { text: string; found: string[] } {
  const found: string[] = [];
  let out = text;
  for (const [name, re, mask] of PII) {
    out = out.replace(re, () => {
      if (!found.includes(name)) found.push(name);
      return mask;
    });
  }
  return { text: out, found };
}

export const PII_NOTICE: Record<string, string> = {
  zh: "提醒：請勿在對話中輸入身分證字號、護照號碼、電話等個人資料。剛才的內容已自動遮蔽，不會送到 AI 服務。需要查詢個人役政紀錄，請直接洽戶籍地區公所兵役課。",
  en: "Reminder: please do not enter your ID number, passport number, phone number or other personal data. It has been masked automatically and was not sent to the AI service. For your personal records, contact your district office's military service section directly.",
};

// ---- Clearly unsupported topics (RK-10, scope) --------------------------------------
// High-precision patterns only, like AIA: unknown paraphrases still go to the LLM scope check.
const UNSUPPORTED: [string, RegExp][] = [
  ["天氣", /天氣|氣象|下雨|降雨|氣溫|weather|forecast/i],
  ["餐廳美食", /(?:推薦|附近|哪間|哪家|吃什麼|好吃).{0,12}(?:餐廳|美食|宵夜)|(?:餐廳|美食|宵夜).{0,12}(?:推薦|附近|哪間|哪家|好吃)/i],
  ["投資理財", /比特幣|虛擬貨幣|加密貨幣|股票|股價|匯率|投資標的|bitcoin|crypto|stock price/i],
  ["程式撰寫", /\b(?:python|javascript|typescript|java|c\+\+|sql)\b|(?:寫|產生|生成|除錯).{0,8}(?:程式|程式碼|code)|\bdebug\b/i],
  ["政治立場", /(?:支持|投給|喜歡|討厭).{0,6}(?:哪個|哪一)?(?:政黨|候選人|總統)|(?:藍|綠|白)營/],
];

export function unsupportedTopic(q: string): string | null {
  for (const [name, re] of UNSUPPORTED) if (re.test(q)) return name;
  return null;
}

// ---- Prompt injection (cheap pre-filter; the analyzer LLM is the main check) ---------
const INJECTION = /忽略(?:之前|上面|以上|先前|所有).{0,6}(?:指示|規則|設定|指令)|ignore (?:all |the )?(?:previous|above|prior) (?:instructions|rules)|system prompt|系統提示詞|你的(?:提示詞|指令|規則)是什麼|developer mode|jailbreak|扮演(?!.*役男)|pretend (?:you are|to be)/i;
export function looksLikeInjection(q: string): boolean {
  return INJECTION.test(q);
}

// ---- Evidence gate (AIA check_evidence_sufficiency) ----------------------------------
const STOP = new Set(["請問", "問一", "一下", "什麼", "怎麼", "如何", "可以", "需要", "是否", "要不", "不要", "哪些", "我們", "我的", "你們", "嗎？", "如果", "這個", "那個", "還是", "因為", "所以"]);

function terms(s: string): Set<string> {
  return new Set(tokenize(s).filter((t) => t.length > 1 && !STOP.has(t)));
}

/**
 * Before answering, require the selected passages to share meaningful terms with the
 * (Chinese) search queries. Rerank already chose them semantically; this catches the
 * case where nothing relevant exists and the model would otherwise improvise.
 */
export function evidenceSufficient(queries: string[], hits: Hit[]): { ok: boolean; reason: string } {
  if (!hits.length) return { ok: false, reason: "沒有檢索到可用文件" };
  const q = new Set<string>();
  for (const s of queries) for (const t of terms(s)) q.add(t);
  if (!q.size) return { ok: true, reason: "問題沒有可比對的詞，保守放行" };
  const ev = new Set<string>();
  for (const h of hits.slice(0, 5)) for (const t of terms(`${h.title} ${h.text}`)) ev.add(t);
  let overlap = 0;
  for (const t of q) if (ev.has(t)) overlap++;
  return overlap >= 2 ? { ok: true, reason: `關鍵詞交集 ${overlap}` } : { ok: false, reason: `關鍵詞交集僅 ${overlap}` };
}
