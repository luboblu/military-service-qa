const I18N = {
  zh: {
    title: "役知未來 MiliVerse",
    subtitle: "役男出境、出境就學、緩徵、體檢、抽籤、入營常見問題",
    notice: "AI 回答僅供參考，個案請洽戶籍地區公所兵役課。請勿輸入身分證字號、護照號碼等個資。",
    welcome: "今天想了解什麼？", hello: "常見問題", tools: "申辦小工具", check: "身分自我檢查",
    send: "送出",
    placeholder: "輸入兵役問題…",
    footer: "資料來源：臺北市政府兵役局、臺北市 12 區公所、移民署、僑委會及全國法規資料庫。本服務非政府官方網站。",
    sources: "參考來源", searching: "查詢資料中…", error: "發生錯誤，請稍後再試", ai: "此回答由 AI 產生", original: "中文原文", helpful: "有幫助", unhelpful: "有問題", why: "哪裡有問題？（可複選）", comment: "補充說明（選填，請勿輸入個資）", submit: "送出回報", cancel: "取消", includes: "送出時會一併附上這一題的問題與回答，供兵役課檢查；不會附上其他對話。", thanks: "謝謝你的回報！", thanksUp: "謝謝！", newChat: "開新對話",
    reasons: { wrong_info: "資訊錯誤", outdated: "資訊過時", off_topic: "答非所問", too_vague: "太籠統", bad_source: "出處或連結有誤", bad_translation: "翻譯有誤", other: "其他" },
    ctxTitle: "你的情況（選填）", ctxHint: "選了之後，回答會依你的情況說明。只用選項，不需要任何個人資料；只存在這個分頁。", ctxNone: "未選",
    ctxFields: { identity: "身分", location: "所在地", stage: "辦理階段" },
    ctxLabels: null, // Chinese labels come from the server
    conceptsTitle: "常見誤解澄清", guidesTitle: "申辦路徑導覽", conceptAsk: "常見誤解：", guideAsk: "申辦導覽：",
    piiBlock: "這段文字好像有身分證字號、護照號碼、手機或 Email 等個人資料，所以沒有送出。請刪掉後再送出；問兵役規定不需要提供個資。",
    stages: { understand: "理解問題", search: "查找官方資料", write: "撰寫回答" },
    retrying: "連線不穩，重新查詢中…", busy: "目前使用人數較多，請稍後再按一次送出。", cut: "回答中途中斷，內容可能不完整，請再問一次",
    summary: "問答摘要", admin: "管理員", toMenu: "↑ 情況與選單", sumTitle: "本次問答摘要", sumHint: "摘要只在你的瀏覽器產生，伺服器不保存。關閉分頁或按「開新對話」後就會清除。",
    sumCopy: "複製", sumDownload: "下載", sumPrint: "列印", sumClose: "關閉", copied: "已複製", sumEmpty: "目前還沒有問答。",
    sumHead: "役知未來 MiliVerse｜本次問答摘要", sumTime: "產生時間", sumCtx: "你的情況", sumQ: "問", sumA: "答", sumSrc: "來源",
    sumFoot: "本摘要由 AI 回答整理，僅供參考；正式確認請以電話或 Email 洽戶籍地區公所兵役課為準（信義區公所 02-2723-9777、bp-10416@gov.taipei）。",
    examples: [
      "我在國外念大學，放假回台灣要帶什麼才能再出境？",
      "役男短期出國觀光要怎麼申請？可以出去多久？",
      "在大陸念大學有什麼限制？",
      "出國就學最高可以念到幾歲？",
      "返國期間想先做兵役體檢要怎麼預約？",
      "雙重國籍要不要當兵？",
    ],
  },
  en: {
    title: "MiliVerse",
    subtitle: "Common questions on leaving Taiwan, studying abroad, deferment, physical exams, draft lottery and enlistment",
    notice: "AI answers are for reference only. Confirm your case with your local district office. Do not enter personal details such as ID or passport numbers.",
    welcome: "How can I help?", hello: "Common questions", tools: "Service tools", check: "Check your status",
    send: "Send",
    placeholder: "Type your question…",
    footer: "Sources: Taipei City Department of Compulsory Military Service, 12 Taipei district offices, National Immigration Agency handbook. This is not an official government website.",
    sources: "Sources (in Chinese)", searching: "Searching…", error: "Something went wrong, please try again later", ai: "AI-generated answer", original: "Original Chinese answer (official wording)", helpful: "Helpful", unhelpful: "Report a problem", why: "What was wrong? (choose any)", comment: "Details (optional, no personal data please)", submit: "Send report", cancel: "Cancel", includes: "This question and answer will be attached so the office can check it; nothing else from the conversation is sent.", thanks: "Thanks for the report!", thanksUp: "Thanks!", newChat: "New chat",
    reasons: { wrong_info: "Wrong information", outdated: "Outdated", off_topic: "Didn't answer my question", too_vague: "Too vague", bad_source: "Bad source or link", bad_translation: "Bad translation", other: "Other" },
    ctxTitle: "Your situation (optional)", ctxHint: "Answers will follow what you pick. Options only, no personal data; kept in this tab only.", ctxNone: "Not set",
    ctxFields: { identity: "I am", location: "Location", stage: "Stage" },
    ctxLabels: {
      identity: { general: "Draft-age man (general)", study: "Studying abroad (not mainland China)", study_cn: "Studying in mainland China", overseas: "Overseas Chinese (or applying for that status)", family: "Family member asking" },
      location: { tw: "In Taiwan", abroad: "Abroad" },
      stage: { pre: "Under 18 / no household survey notice yet", survey: "Household survey (兵籍調查)", exam: "Physical exam (徵兵檢查)", draft: "Exam done, waiting for lottery or enlistment", exit: "Planning to leave Taiwan", returned: "Living or studying abroad, visiting Taiwan" },
    },
    conceptsTitle: "Common misconceptions", guidesTitle: "Step-by-step guides", conceptAsk: "Misconception: ", guideAsk: "Guide: ",
    conceptNames: { deregistered: "\"My household registration was removed, so I don't have to serve\"", renounce_nationality: "\"Giving up ROC nationality gets me out of service\"", no_household: "\"Every ROC passport holder must serve\"", dual_nationality: "\"Dual nationals are overseas Chinese and don't serve\"", overseas_status_endorsement: "\"An overseas status endorsement makes me an overseas Chinese draftee\"", overseas_stay_unlimited: "\"Overseas Chinese can stay in Taiwan as long as they like\"", how_to_apply_overseas: "\"I can apply for overseas Chinese status abroad or online\"" },
    guideNames: { overseas_exit: "Overseas Chinese draftees: leaving Taiwan after a visit", overseas_survey: "Overseas Chinese draftees: household survey and status", study_abroad: "Studying abroad (incl. Hong Kong/Macau)", study_cn: "Studying in mainland China" },
    piiBlock: "This looks like it contains personal data (ID or passport number, phone or email), so it was not sent. Please remove it and send again; you don't need personal data to ask about the rules.",
    stages: { understand: "Understanding your question", search: "Searching official sources", write: "Writing the answer" },
    retrying: "Connection hiccup, trying again…", busy: "The service is busy right now. Please send your question again in a moment.", cut: "The answer was cut off and may be incomplete; please ask again",
    summary: "Summary", admin: "Admin", toMenu: "↑ Options", sumTitle: "Summary of this conversation", sumHint: "Made in your browser only; the server keeps nothing. It is cleared when you close the tab or start a new chat.",
    sumCopy: "Copy", sumDownload: "Download", sumPrint: "Print", sumClose: "Close", copied: "Copied", sumEmpty: "No questions yet.",
    sumHead: "MiliVerse | Conversation summary", sumTime: "Created", sumCtx: "Your situation", sumQ: "Q", sumA: "A", sumSrc: "Sources",
    sumFoot: "AI-generated, for reference only. Your district office's military affairs section (Xinyi: 02-2723-9777) has the final say.",
    examples: [
      "I study at a university abroad. What do I need to leave Taiwan again after a visit home?",
      "How do I apply for a short trip abroad as a draft-age man?",
      "I have dual nationality. Do I have to do military service?",
      "Up to what age can I study abroad?",
    ],
  },
  vi: {
    title: "MiliVerse",
    subtitle: "Câu hỏi thường gặp về xuất cảnh, du học, hoãn nhập ngũ, khám sức khỏe, bốc thăm và nhập ngũ tại Đài Loan",
    notice: "Câu trả lời của AI chỉ để tham khảo. Hãy xác nhận với văn phòng quận nơi đăng ký hộ khẩu. Không nhập số định danh hoặc hộ chiếu.",
    welcome: "Bạn muốn hỏi gì?", hello: "Câu hỏi thường gặp", tools: "Công cụ hỗ trợ", check: "Kiểm tra tư cách",
    send: "Gửi",
    placeholder: "Nhập câu hỏi…",
    footer: "Nguồn: Sở Nghĩa vụ Quân sự thành phố Đài Bắc, 12 văn phòng quận tại Đài Bắc, sổ tay của Sở Di dân. Đây không phải trang web chính thức của chính phủ.",
    sources: "Nguồn tham khảo (tiếng Trung)", searching: "Đang tìm…", error: "Đã xảy ra lỗi, vui lòng thử lại sau", ai: "Câu trả lời do AI tạo ra", original: "Câu trả lời gốc bằng tiếng Trung", helpful: "Hữu ích", unhelpful: "Báo lỗi", why: "Có vấn đề gì? (chọn nhiều)", comment: "Mô tả thêm (không bắt buộc, không nhập thông tin cá nhân)", submit: "Gửi báo lỗi", cancel: "Hủy", includes: "Câu hỏi và câu trả lời này sẽ được gửi kèm để văn phòng kiểm tra; không gửi phần hội thoại khác.", thanks: "Cảm ơn bạn đã báo lỗi!", thanksUp: "Cảm ơn!", newChat: "Cuộc trò chuyện mới",
    reasons: { wrong_info: "Thông tin sai", outdated: "Thông tin cũ", off_topic: "Không đúng câu hỏi", too_vague: "Quá chung chung", bad_source: "Nguồn/liên kết sai", bad_translation: "Dịch sai", other: "Khác" },
    ctxTitle: "Tình huống của bạn (không bắt buộc)", ctxHint: "Câu trả lời sẽ dựa theo lựa chọn của bạn. Chỉ chọn, không cần thông tin cá nhân; chỉ lưu trong thẻ này.", ctxNone: "Chưa chọn",
    ctxFields: { identity: "Thân phận", location: "Nơi ở", stage: "Giai đoạn" },
    ctxLabels: {
      identity: { general: "Nam trong độ tuổi nghĩa vụ", study: "Du học nước ngoài (không phải Trung Quốc đại lục)", study_cn: "Du học tại Trung Quốc đại lục", overseas: "Kiều dân (hoặc đang xin thân phận kiều dân)", family: "Người nhà hỏi giúp" },
      location: { tw: "Đang ở Đài Loan", abroad: "Đang ở nước ngoài" },
      stage: { pre: "Dưới 18 tuổi / chưa nhận thông báo điều tra binh tịch", survey: "Điều tra binh tịch (兵籍調查)", exam: "Khám sức khỏe nghĩa vụ (徵兵檢查)", draft: "Đã khám, chờ bốc thăm hoặc nhập ngũ", exit: "Chuẩn bị xuất cảnh", returned: "Sống hoặc học ở nước ngoài, đang về Đài Loan" },
    },
    conceptsTitle: "Hiểu lầm thường gặp", guidesTitle: "Hướng dẫn thủ tục", conceptAsk: "Hiểu lầm: ", guideAsk: "Hướng dẫn: ",
    conceptNames: { deregistered: "\"Bị xóa hộ khẩu thì không phải đi nghĩa vụ\"", renounce_nationality: "\"Bỏ quốc tịch Trung Hoa Dân Quốc thì không phải đi nghĩa vụ\"", no_household: "\"Ai có hộ chiếu Trung Hoa Dân Quốc cũng phải đi nghĩa vụ\"", dual_nationality: "\"Có hai quốc tịch là kiều dân, không phải đi nghĩa vụ\"", overseas_status_endorsement: "\"Có dấu xác nhận kiều cư là kiều dân nghĩa vụ\"", overseas_stay_unlimited: "\"Kiều dân về Đài Loan ở bao lâu cũng được\"", how_to_apply_overseas: "\"Có thể xin thân phận kiều dân ở nước ngoài hoặc trực tuyến\"" },
    guideNames: { overseas_exit: "Kiều dân nghĩa vụ: xin xuất cảnh sau khi về nước", overseas_survey: "Kiều dân nghĩa vụ: điều tra binh tịch và thân phận", study_abroad: "Du học nước ngoài (kể cả Hồng Kông, Ma Cao)", study_cn: "Du học tại Trung Quốc đại lục" },
    piiBlock: "Nội dung có vẻ chứa thông tin cá nhân (số CMND, hộ chiếu, điện thoại hoặc email) nên chưa được gửi. Vui lòng xóa đi rồi gửi lại; hỏi về quy định không cần thông tin cá nhân.",
    stages: { understand: "Đang hiểu câu hỏi", search: "Đang tìm tài liệu chính thức", write: "Đang soạn câu trả lời" },
    retrying: "Kết nối không ổn định, đang thử lại…", busy: "Hệ thống đang bận, vui lòng gửi lại câu hỏi sau ít phút.", cut: "Câu trả lời bị gián đoạn và có thể chưa đầy đủ, vui lòng hỏi lại",
    summary: "Tóm tắt", admin: "Quản trị", toMenu: "↑ Tùy chọn", sumTitle: "Tóm tắt cuộc hỏi đáp", sumHint: "Chỉ tạo trên trình duyệt của bạn, máy chủ không lưu. Sẽ bị xóa khi đóng thẻ hoặc bắt đầu cuộc trò chuyện mới.",
    sumCopy: "Sao chép", sumDownload: "Tải xuống", sumPrint: "In", sumClose: "Đóng", copied: "Đã sao chép", sumEmpty: "Chưa có câu hỏi nào.",
    sumHead: "MiliVerse | Tóm tắt", sumTime: "Thời gian", sumCtx: "Tình huống", sumQ: "Hỏi", sumA: "Đáp", sumSrc: "Nguồn",
    sumFoot: "Do AI tạo ra, chỉ để tham khảo; câu trả lời của bộ phận nghĩa vụ quân sự văn phòng quận (Tín Nghĩa: 02-2723-9777) là căn cứ cuối cùng.",
    examples: [
      "Con tôi đang du học, khi về Đài Loan nghỉ hè cần giấy tờ gì để xuất cảnh lại?",
      "Con tôi có hai quốc tịch thì có phải đi nghĩa vụ quân sự không?",
      "Thanh niên trong độ tuổi nghĩa vụ đi du lịch nước ngoài ngắn hạn cần xin phép thế nào?",
    ],
  },
};
const LANG_ATTR = { zh: "zh-Hant-TW", en: "en", vi: "vi" };
let lang = localStorage.getItem("lang") || (navigator.language || "").slice(0, 2);
if (!I18N[lang]) lang = "zh";
const t = (k) => I18N[lang][k] ?? I18N.zh[k];
// 身分自我檢查 (idcheck.js) brings its own strings.
if (typeof IDCHECK !== "undefined") for (const l of Object.keys(I18N)) Object.assign(I18N[l], IDCHECK.i18n[l] || {});

const log = document.getElementById("log");
const form = document.getElementById("f");
const q = document.getElementById("q");
const send = document.getElementById("send");
const chips = document.getElementById("chips");
// Conversation history and the chosen situation live only in this browser tab (sessionStorage) and are
// sent with each question, so follow-ups work while the server stores nothing (DEC-15/DEC-18).
const history = JSON.parse(sessionStorage.getItem("history") || "[]");
const saveHistory = () => sessionStorage.setItem("history", JSON.stringify(history));
const ctx = JSON.parse(sessionStorage.getItem("ctx") || "{}");
let menu = { context: {}, concepts: [], guides: [] };

function esc(s) { return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }

// ---- FR-01: situation (identity / location / stage), options only -----------------------
const ctxLabel = (field, key) => t("ctxLabels")?.[field]?.[key] || menu.context[field]?.[key] || key;
function renderContext() {
  const grid = document.getElementById("ctxGrid");
  grid.replaceChildren();
  for (const field of Object.keys(menu.context)) {
    const label = document.createElement("label");
    label.textContent = t("ctxFields")[field] + " ";
    const sel = document.createElement("select");
    sel.setAttribute("aria-label", t("ctxFields")[field]);
    sel.add(new Option(t("ctxNone"), ""));
    for (const key of Object.keys(menu.context[field])) sel.add(new Option(ctxLabel(field, key), key, false, ctx[field] === key));
    sel.onchange = () => { if (sel.value) ctx[field] = sel.value; else delete ctx[field]; sessionStorage.setItem("ctx", JSON.stringify(ctx)); showContext(); };
    label.appendChild(sel);
    grid.appendChild(label);
  }
  showContext();
}
const contextLine = () => Object.keys(menu.context).filter((f) => ctx[f]).map((f) => `${t("ctxFields")[f]}：${ctxLabel(f, ctx[f])}`).join("；");
function showContext() { document.getElementById("ctxNow").textContent = contextLine() ? `（${contextLine()}）` : ""; }

// ---- FR-03 / FR-04 menus --------------------------------------------------------------
function renderMenus() {
  const box = (id, items, name, ask, key) => {
    const el = document.getElementById(id);
    el.replaceChildren();
    for (const it of items) {
      const label = t(name)?.[it.id] || (it.myth || it.title);
      const b = document.createElement("button");
      b.type = "button"; b.className = "chip"; b.textContent = label;
      b.onclick = () => ask_({ [key]: it.id }, t(ask) + label);
      el.appendChild(b);
    }
  };
  box("concepts", menu.concepts, "conceptNames", "conceptAsk", "concept");
  box("guides", menu.guides, "guideNames", "guideAsk", "guide");
}

function applyLang(next) {
  lang = next; localStorage.setItem("lang", lang);
  document.documentElement.lang = LANG_ATTR[lang];
  document.title = lang === "zh" ? t("title") + "｜AI 智慧兵役服務平台" : t("title");
  document.querySelectorAll("[data-t]").forEach((el) => { el.textContent = t(el.dataset.t); });
  q.placeholder = t("placeholder");
  document.getElementById("language").value = lang;
  chips.replaceChildren();
  for (const e of t("examples")) {
    const b = document.createElement("button");
    b.type = "button"; b.className = "chip"; b.textContent = e;
    b.onclick = () => { if (!send.disabled) ask_({ question: e }, e); };
    chips.appendChild(b);
  }
  renderContext(); renderMenus();
  if (typeof IDCHECK !== "undefined") IDCHECK.rerender?.();
}
document.getElementById("language").onchange = e => applyLang(e.target.value);
// Header buttons (created before the first applyLang so their labels follow the language).
const reset = document.createElement("button");
reset.type = "button"; reset.className = "newchat"; reset.dataset.t = "newChat";
reset.onclick = () => { sessionStorage.removeItem("history"); location.reload(); };
const sumBtn = document.createElement("button");
sumBtn.type = "button"; sumBtn.dataset.t = "summary";
sumBtn.onclick = () => openSummary();
const adminBtn = document.createElement("a");
adminBtn.href = "/admin"; adminBtn.className = "adminlink"; adminBtn.dataset.t = "admin";
document.querySelector(".langs").append(sumBtn, reset);
document.querySelector("footer").append(adminBtn);
if (typeof IDCHECK !== "undefined") IDCHECK.init();
applyLang(lang);
fetch("/api/content").then((r) => r.json()).then((m) => { menu = m; renderContext(); renderMenus(); }).catch(() => {});

// Small, safe markdown subset: escape first, then add bold, lists, paragraphs, citations, links.
function md(src) {
  const lines = esc(src).split("\n");
  let html = "", list = null;
  const close = () => { if (list) { html += `</${list}>`; list = null; } };
  for (let line of lines) {
    line = line.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/\[(\d+(?:\s*[,，、]\s*\d+)*)\]/g, '<span class="cite">[$1]</span>')
      .replace(/(https:\/\/[^\s<（）()]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');
    let m;
    if ((m = line.match(/^\s*[-*•]\s+(.*)/))) { if (list !== "ul") { close(); html += "<ul>"; list = "ul"; } html += `<li>${m[1]}</li>`; }
    else if ((m = line.match(/^\s*\d+[.、)]\s*(.*)/))) { if (list !== "ol") { close(); html += "<ol>"; list = "ol"; } html += `<li>${m[1]}</li>`; }
    else if (/^#{1,4}\s/.test(line)) { close(); html += `<p><strong>${line.replace(/^#+\s*/, "")}</strong></p>`; }
    else if (line.trim()) { close(); html += `<p>${line}</p>`; }
    else close();
  }
  close();
  return html;
}

/** Removes citation numbers the model made up (higher than the number of sources). */
function dropBadCites(text, n) {
  // The model sometimes opens with a heading like 「簡短回答（…）：」 despite the prompt.
  text = text.replace(/^\s*(?:簡短回答|簡答|重點回答|簡要回答)[^\n]{0,80}?[:：]\s*\n+/, "");
  // 「…[4][2]。[4]」 → 「…[4][2]。」: one citation group per point.
  text = text.replace(/((?:\[\d+\])+)\s*([。．.；;])\s*((?:\[\d+\])+)/g, (m, a, p, b) => {
    const extra = (b.match(/\d+/g) || []).filter((k) => !a.includes(`[${k}]`)).map((k) => `[${k}]`).join("");
    return `${a}${extra}${p}`;
  });
  if (!n) return text;
  return text.replace(/\s*\[(\d+)\]/g, (m, k) => (+k >= 1 && +k <= n ? m : ""));
}

// After the first exchange the situation box and menus scroll away: one button brings them back.
const toMenu = document.getElementById("toMenu");
toMenu.onclick = () => document.querySelector(".intro").scrollIntoView({ behavior: "smooth", block: "start" });
function add(role, html) {
  toMenu.hidden = false;
  const d = document.createElement("div");
  d.className = `msg ${role}`;
  d.innerHTML = html;
  log.appendChild(d);
  d.scrollIntoView({ behavior: "smooth", block: "end" });
  return d;
}

const sourcesHtml = (sources) => !sources?.length ? "" : `<div class="sources">${t("sources")}<ol>` + sources.map((s) =>
  `<li>${s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.source)}</a>` : esc(s.source)}${s.title ? `｜${esc(s.title)}` : ""}${s.crawled ? `（${esc(s.crawled)}）` : ""}</li>`).join("") + "</ol></div>";

q.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit(); }
});
q.addEventListener("input", () => { q.style.height = "auto"; q.style.height = Math.min(q.scrollHeight, 160) + "px"; });

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const question = q.value.trim();
  if (!question || send.disabled) return;
  if (PII.some((re) => re.test(question))) { piiWarn.textContent = t("piiBlock"); piiWarn.hidden = false; q.focus(); return; }
  piiWarn.hidden = true;
  q.value = ""; q.style.height = "auto";
  ask_({ question }, question);
});

/** One round trip: `payload` is {question} or a menu pick ({concept} / {guide}); `shown` is the user bubble text. */
class Retryable extends Error {}

// FR-11 / UC-06: personal data is never sent. The question stays in the box so the user can remove it.
// (The server masks the same patterns again as a safety net.)
const PII = [
  /(?<![A-Za-z0-9])[A-Za-z][12890]\d{8}(?![A-Za-z0-9])/, // national ID
  /(?<![A-Za-z0-9])[A-Za-z][A-Da-d]\d{8}(?![A-Za-z0-9])/, // resident certificate
  /(?<![A-Za-z0-9])(?:[A-Za-z]{1,2}\d{7,9}|\d{9})(?![A-Za-z0-9])/, // passport
  /(?<!\d)(?:\+?886[-\s]?)?0?9\d{2}[-\s]?\d{3}[-\s]?\d{3}(?!\d)/, // mobile
  /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/, // email
];
const piiWarn = document.createElement("div");
piiWarn.className = "piiwarn"; piiWarn.setAttribute("role", "alert"); piiWarn.hidden = true;
form.before(piiWarn);
q.addEventListener("input", () => { if (!piiWarn.hidden && !PII.some((re) => re.test(q.value))) piiWarn.hidden = true; });

async function ask_(payload, shown) {
  if (send.disabled) return;
  add("user", esc(shown));
  const pending = add("bot", `<span class="typing">${t("searching")}</span>`);
  send.disabled = true;
  try {
    // The host occasionally drops a request (resource limits); retry quietly before showing an error.
    for (let attempt = 0; ; attempt++) {
      try { await stream(payload, shown, pending); break; }
      catch (err) {
        if (!(err instanceof Retryable) || attempt >= 2) throw err;
        pending.innerHTML = `<span class="typing">${t("retrying")}</span>`;
        await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
      }
    }
  } catch (err) {
    pending.innerHTML = `<p>${t(err instanceof Retryable ? "busy" : "error")}${err instanceof Retryable ? "" : ` (${esc(String(err.message || err))})`}</p>`;
  } finally {
    send.disabled = false; q.focus();
  }
}

async function stream(payload, shown, pending) {
    let res;
    try {
      res = await fetch("/api/chat/stream", { method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...payload, history: history.map(({ role, content }) => ({ role, content })), context: ctx, lang }) });
    } catch { throw new Retryable("network"); }
    if (!res.ok || !res.body) {
      if (res.status >= 500 || !(res.headers.get("content-type") || "").includes("json")) throw new Retryable(res.status);
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || res.status);
    }
    let text = "", sources = [], final = null, raf = 0, stage = "";
    const STAGES = ["understand", "search", "write"];
    const progress = () => `<ol class="progress">` + STAGES.map((s, i) => {
      const at = STAGES.indexOf(stage);
      return `<li class="${i < at ? "done" : i === at ? "now" : ""}">${esc(t("stages")[s])}</li>`;
    }).join("") + "</ol>";
    let shownTop = false;
    const render = () => {
      raf = 0;
      // Bring the start of the answer into view once, so long answers are read from the top.
      if (text && !shownTop) { shownTop = true; requestAnimationFrame(() => (pending.previousElementSibling || pending).scrollIntoView({ behavior: "smooth", block: "start" })); }
      let html = md(dropBadCites(text || "", sources.length)) || (stage ? progress() : `<span class="typing">${t("searching")}</span>`);
      if (final?.original) html += `<details class="sources"><summary>${t("original")}</summary>${md(final.original)}</details>`;
      html += sourcesHtml(sources);
      if (final?.model) html += `<div class="aimeta">${t("ai")}・${esc(final.model)}</div>`;
      pending.innerHTML = html;
    };
    const schedule = () => { if (!raf) raf = requestAnimationFrame(render); };
    const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
    let buf = "";
    for (;;) {
      let chunk;
      try { chunk = await reader.read(); } catch { chunk = { done: true }; }
      const { value, done } = chunk;
      if (done) break;
      buf += value;
      let i;
      while ((i = buf.indexOf("\n\n")) >= 0) {
        const frame = buf.slice(0, i); buf = buf.slice(i + 2);
        const ev = (frame.match(/^event: (.*)$/m) || [])[1];
        const dataLine = (frame.match(/^data: (.*)$/m) || [])[1];
        if (!ev || !dataLine) continue;
        const d = JSON.parse(dataLine);
        if (ev === "meta") { sources = d.sources || []; schedule(); }
        else if (ev === "stage") { stage = d.name; schedule(); }
        else if (ev === "delta") { text += d.text; schedule(); }
        else if (ev === "done") { final = d; schedule(); }
        else if (ev === "error") throw new Error(d.error);
      }
    }
    // Stream cut before the end: retry if nothing was shown yet, otherwise say so under the partial answer.
    if (!final) {
      if (!text) throw new Retryable("cut");
      text += `\n\n（${t("cut")}）`;
    }
    render();
    const src = sources.map(({ source, title, url }) => ({ source, title, url }));
    text = dropBadCites(text, src.length);
    history.push({ role: "user", content: shown }, { role: "assistant", content: text, sources: src });
    if (history.length > 24) history.splice(0, history.length - 24);
    saveHistory();
    if (final?.message_id) pending.appendChild(feedbackBar({ ...final, question: shown, answer: text }));
}

// ---- FR-17: summary built in the browser only (copy / download / print) -----------------
const dlg = document.getElementById("summary");
function summaryText() {
  const lines = [t("sumHead"), `${t("sumTime")}：${new Date().toLocaleString(LANG_ATTR[lang])}`];
  if (contextLine()) lines.push(`${t("sumCtx")}：${contextLine()}`);
  if (!history.length) lines.push("", t("sumEmpty"));
  for (let i = 0; i + 1 < history.length; i += 2) {
    const a = history[i + 1];
    lines.push("", "────────", `${t("sumQ")}${i / 2 + 1}：${history[i].content}`, "", `${t("sumA")}：`, a.content.replace(/\*\*/g, ""));
    if (a.sources?.length) lines.push("", `${t("sumSrc")}：`, ...a.sources.map((s, k) => `[${k + 1}] ${s.source}${s.title ? `｜${s.title}` : ""}${s.url ? ` ${s.url}` : ""}`));
  }
  lines.push("", "────────", t("sumFoot"));
  return lines.join("\n");
}
function openSummary() {
  document.getElementById("sumText").textContent = summaryText();
  dlg.showModal();
}
document.getElementById("sumClose").onclick = () => dlg.close();
document.getElementById("sumCopy").onclick = async (e) => {
  try { await navigator.clipboard.writeText(summaryText()); e.target.textContent = t("copied"); setTimeout(() => (e.target.textContent = t("sumCopy")), 1500); }
  catch { const r = document.createRange(); r.selectNodeContents(document.getElementById("sumText")); getSelection().removeAllRanges(); getSelection().addRange(r); }
};
document.getElementById("sumDownload").onclick = () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["﻿" + summaryText()], { type: "text/plain;charset=utf-8" }));
  a.download = `兵役問答摘要-${new Date().toISOString().slice(0, 10)}.txt`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
document.getElementById("sumPrint").onclick = () => window.print();

// ---- Error reports (FR-12) ----------------------------------------------------------
function feedbackBar(turn) {
  const bar = document.createElement("div");
  bar.className = "feedback";
  const up = document.createElement("button"); up.type = "button"; up.textContent = "👍 " + t("helpful");
  const down = document.createElement("button"); down.type = "button"; down.textContent = "👎 " + t("unhelpful");
  const send = async (rating, reasons = [], comment = "") => {
    const res = await fetch("/api/feedback", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({
      message_id: turn.message_id, rating, reasons, comment, question: turn.question, answer: turn.answer,
      sources: (turn.sources || []).map((s) => ({ id: s.id, title: s.title })), type: turn.type, model: turn.model || "", lang,
    }) });
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || res.status);
  };
  up.onclick = async () => { try { await send("up"); bar.textContent = t("thanksUp"); } catch (e) { bar.textContent = `${t("error")} (${e.message})`; } };
  down.onclick = () => {
    const form = document.createElement("form");
    form.className = "report";
    form.innerHTML = `<p>${esc(t("why"))}</p>` + Object.entries(t("reasons")).map(([k, v]) =>
      `<label><input type="checkbox" value="${k}"> ${esc(v)}</label>`).join("") +
      `<textarea maxlength="500" rows="2" placeholder="${esc(t("comment"))}"></textarea><p class="hint">${esc(t("includes"))}</p>` +
      `<div><button type="submit">${esc(t("submit"))}</button> <button type="button" class="cancel">${esc(t("cancel"))}</button></div>`;
    form.querySelector(".cancel").onclick = () => form.replaceWith(bar);
    form.onsubmit = async (e) => {
      e.preventDefault();
      const reasons = [...form.querySelectorAll("input:checked")].map((i) => i.value);
      try { await send("down", reasons, form.querySelector("textarea").value); form.outerHTML = `<div class="feedback">${esc(t("thanks"))}</div>`; }
      catch (err) { form.querySelector(".hint").textContent = `${t("error")} (${err.message})`; }
    };
    bar.replaceWith(form);
  };
  bar.append(up, down);
  return bar;
}

// Restore the conversation after a reload (same tab only).
for (let i = 0; i + 1 < history.length; i += 2) {
  add("user", esc(history[i].content));
  add("bot", md(history[i + 1].content) + sourcesHtml(history[i + 1].sources));
}
