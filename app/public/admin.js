const STATUS = { new: "新回報", in_progress: "處理中", resolved: "已處理", dismissed: "不處理" };
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
let token = sessionStorage.getItem("adminToken") || "";
let reasons = {};

async function api(path, opts = {}) {
  const res = await fetch(path, { ...opts, headers: { authorization: `Bearer ${token}`, "content-type": "application/json", ...(opts.headers || {}) } });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || res.status), { status: res.status });
  return data;
}

async function load() {
  const q = new URLSearchParams({ status: $("fStatus").value, rating: $("fRating").value, limit: "100" });
  try {
    const [data, stats] = await Promise.all([api(`/api/admin/feedback?${q}`), api("/api/admin/stats")]);
    reasons = data.reasons;
    const down = stats.last30days.filter((r) => r.rating === "down").reduce((a, r) => a + r.n, 0);
    const up = stats.last30days.filter((r) => r.rating === "up").reduce((a, r) => a + r.n, 0);
    const open = stats.last30days.filter((r) => r.rating === "down" && (r.status === "new" || r.status === "in_progress")).reduce((a, r) => a + r.n, 0);
    $("stats").textContent = `近 30 天：👍 ${up}、👎 ${down}（未處理 ${open}）`;
    $("list").innerHTML = data.items.length ? data.items.map(card).join("") : "<p>沒有符合條件的回報。</p>";
    for (const el of document.querySelectorAll(".card")) bind(el);
  } catch (e) {
    if (e.status === 401) return logout("密碼錯誤或已失效");
    $("list").textContent = `讀取失敗：${e.message}`;
  }
}

function card(r) {
  const rs = JSON.parse(r.reasons || "[]").map((k) => `<span>${esc(reasons[k] || k)}</span>`).join("");
  const src = JSON.parse(r.sources || "[]").map((s) => `<li>${esc(s.title)}（${esc(s.id)}）</li>`).join("");
  return `<div class="card" data-id="${r.id}">
    <div class="meta"><span>#${r.id}</span><span>${esc(r.created_at)} UTC</span><span>${r.rating === "down" ? "👎" : "👍"}</span>
      <span>${esc(STATUS[r.status] || r.status)}</span><span>類型：${esc(r.type)}</span><span>語言：${esc(r.lang)}</span><span>${esc(r.model)}</span></div>
    <div class="q">${esc(r.question)}</div>
    <div class="tags">${rs}</div>
    ${r.comment ? `<p>民眾說明：${esc(r.comment)}</p>` : ""}
    <details><summary>AI 回答與來源</summary><pre>${esc(r.answer)}</pre>${src ? `<ol>${src}</ol>` : ""}</details>
    <div class="act">
      <select>${Object.entries(STATUS).map(([k, v]) => `<option value="${k}"${k === r.status ? " selected" : ""}>${v}</option>`).join("")}</select>
      <input type="text" maxlength="1000" placeholder="處理說明（例如：已更正知識庫第幾段）" value="${esc(r.staff_note)}">
      <button type="button">儲存</button><span class="msg"></span>
    </div></div>`;
}

function bind(el) {
  el.querySelector(".act button").onclick = async () => {
    const msg = el.querySelector(".msg");
    try {
      await api(`/api/admin/feedback/${el.dataset.id}`, { method: "PATCH", body: JSON.stringify({ status: el.querySelector("select").value, staff_note: el.querySelector("input").value }) });
      msg.textContent = "已儲存";
    } catch (e) {
      msg.textContent = `失敗：${e.message}`;
    }
  };
}

function logout(reason = "") {
  token = ""; sessionStorage.removeItem("adminToken");
  $("panel").hidden = true; $("login").hidden = false; $("loginMsg").textContent = reason;
}

$("login").onsubmit = async (e) => {
  e.preventDefault();
  token = $("token").value.trim();
  try {
    await api("/api/admin/stats");
    sessionStorage.setItem("adminToken", token);
    $("login").hidden = true; $("panel").hidden = false; $("token").value = "";
    load();
  } catch (err) {
    logout(err.status === 401 ? "密碼錯誤" : `無法登入：${err.message}`);
  }
};
$("reload").onclick = load;
$("fStatus").onchange = load;
$("fRating").onchange = load;
$("logout").onclick = () => logout();

// ---- FR-14: question statistics (no question text, no personal data) ----------------
const HANDLING = { general: "可通案回答", need_info: "需補充資訊", referral: "須轉人工" };
const LANG = { zh: "中文", en: "英文", vi: "越南文" };
function tab(which) {
  $("tabReports").setAttribute("aria-selected", String(which === "reports"));
  $("tabStats").setAttribute("aria-selected", String(which === "stats"));
  $("reportsView").hidden = which !== "reports";
  $("statsView").hidden = which !== "stats";
  if (which === "stats") loadStats();
}
$("tabReports").onclick = () => tab("reports");
$("tabStats").onclick = () => tab("stats");
$("fDays").onchange = loadStats;

const pct = (n, total) => (total ? `${Math.round((n / total) * 100)}%` : "—");
function bars(rows, label, max) {
  return `<table class="bars">${rows.map((r) => `<tr><th scope="row">${esc(label(r))}</th>
    <td><progress max="${max || 1}" value="${r.n}"></progress></td><td class="num">${r.n}</td>${r.extra ? `<td class="sub">${r.extra}</td>` : ""}</tr>`).join("")}</table>`;
}
async function loadStats() {
  try {
    const s = await api(`/api/admin/stats?days=${$("fDays").value}`);
    const q = s.questions;
    const total = q.total?.n || 0;
    const h = Object.fromEntries(q.byHandling.map((r) => [r.handling, r.n]));
    const up = s.feedback.filter((r) => r.rating === "up").reduce((a, r) => a + r.n, 0);
    const down = s.feedback.filter((r) => r.rating === "down").reduce((a, r) => a + r.n, 0);
    const max = (rows) => Math.max(1, ...rows.map((r) => r.n));
    const tiles = [
      ["提問數", total], ["可通案回答", `${h.general || 0}（${pct(h.general || 0, total)}）`],
      ["需補充資訊", `${h.need_info || 0}（${pct(h.need_info || 0, total)}）`], ["須轉人工", `${h.referral || 0}（${pct(h.referral || 0, total)}）`],
      ["有選「你的情況」", pct(q.total?.with_context || 0, total)], ["👍／👎", `${up}／${down}`],
    ];
    $("statsBody").innerHTML = !total ? "<p>這段期間還沒有提問。</p>" :
      `<div class="tiles">${tiles.map(([k, v]) => `<div class="tile"><div class="k">${k}</div><div class="v">${esc(v)}</div></div>`).join("")}</div>
      <h2>問題類別</h2>${bars(q.byCategory.map((r) => ({ ...r, extra: `轉人工 ${r.referral || 0}・需補充 ${r.need_info || 0}` })), (r) => r.category, max(q.byCategory))}
      <h2>使用語言</h2>${bars(q.byLang, (r) => LANG[r.lang] || r.lang, max(q.byLang))}
      <h2>每日提問數</h2>${bars(q.byDay, (r) => r.day, max(q.byDay))}`;
  } catch (e) {
    if (e.status === 401) return logout("密碼錯誤或已失效");
    $("statsBody").textContent = `讀取失敗：${e.message}`;
  }
}
if (token) { $("login").hidden = true; $("panel").hidden = false; load(); }
