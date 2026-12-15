// Build src/kb.json from ../sources: split every document into retrieval chunks.
// Run: node scripts/build-kb.mjs
import { readFileSync, readdirSync, writeFileSync, existsSync } from "node:fs";
import { join, dirname, basename } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const SRC = join(here, "..", "..", "sources");
const OUT = join(here, "..", "src", "kb.json");
const MAX = 900; // chars per chunk

// Display name + canonical URL for each local (non-web) file.
const LOCAL = {
  "emails/01-出境國外就學-緩徵與返國再出境.md": ["信義區公所兵役課承辦人說明：出境國外就學", ""],
  "emails/02-出境大陸地區就學.md": ["信義區公所兵役課承辦人說明：出境大陸地區就學", ""],
  "emails/03-返國期間體檢與入伍.md": ["信義區公所兵役課承辦人說明：返國期間體檢與入伍", ""],
  "text/役男出境簡介手冊.txt": ["臺北市政府兵役局《役男出境簡介》手冊（114年6月）", "https://docms.gov.taipei/"],
  "text/國外就學返國申請再出境-須備文件.txt": ["國外就學返國申請再出境須備文件（信義區公所）", ""],
  "text/大陸地區就學返國申請再出境-須備文件.txt": ["大陸地區就學返國申請再出境須備文件（信義區公所）", ""],
  "text/僑居身分加簽之條件.txt": ["僑居身分加簽之條件（役男出境手冊摘錄）", ""],
  "text/符合臺商或臺商員工之子就學規定.txt": ["臺商或臺商員工之子就學規定（役男出境手冊摘錄）", ""],
  "text/範例-投審會公文-核准函.txt": ["經濟部投審會核准函範例", ""],
  "text/役男出境就學返國期間辦理徵兵檢查申請書.txt": ["役男出境就學返國期間辦理徵兵檢查申請書", ""],
  "text/教育部認可大陸地區154所高校名冊.txt": ["教育部認可大陸地區大學及高等教育機構名冊（114年6月20日公告）", "https://www.edu.tw/"],
  "text/不予採認之科系.txt": ["不予採認之醫事人員相關大陸地區高等學歷名單", ""],
};

const SITES = {
  docms: ["臺北市政府兵役局", "https://docms.gov.taipei/"],
  dca: ["內政部役政署", "https://dca.moi.gov.tw/"],
  ocac: ["僑務委員會", "https://www.ocac.gov.tw/OCAC/Pages/List.aspx?nodeid=1468"],
  imm: ["內政部移民署", "https://www.immigration.gov.tw/"],
  law: ["全國法規資料庫", "https://law.moj.gov.tw/"],
};

/** Plain-text rendering of a guide (used for search and, in the app, as the extractive answer). */
export function guideText(g) {
  const out = [`適用對象：${g.audience}`];
  for (const st of g.steps) {
    out.push(`\n${st.title}`);
    if (st.where) out.push(`- 辦理地點：${st.where}`);
    if (st.time) out.push(`- 作業時間：${st.time}`);
    for (const d of st.docs) out.push(`- 應備：${d}`);
    if (st.note) out.push(`- 說明：${st.note}`);
  }
  if (g.reminders.length) out.push("\n提醒事項", ...g.reminders.map((r) => `- ${r}`));
  return out.join("\n");
}

// 最新消息 mixes in unrelated city announcements; keep only conscription-related posts.
const RELEVANT = /兵|役|徵|入營|體檢|抽籤|梯次|軍|補充|替代/;

function chunkText(text, max = MAX) {
  // split on blank lines, then pack paragraphs; hard-split very long paragraphs
  const paras = text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const out = [];
  let cur = "";
  for (let p of paras) {
    while (p.length > max) {
      if (cur) { out.push(cur); cur = ""; }
      const cut = Math.max(p.lastIndexOf("。", max), p.lastIndexOf("\n", max), Math.floor(max * 0.6));
      out.push(p.slice(0, cut + 1));
      p = p.slice(cut + 1).trim();
    }
    if (cur && cur.length + p.length + 2 > max) { out.push(cur); cur = ""; }
    cur = cur ? `${cur}\n\n${p}` : p;
  }
  if (cur) out.push(cur);
  return out;
}

// Split a document into titled sections. Markdown uses "## "; transcribed text uses 【...】, ====, and Qn markers.
function sections(raw, isMd) {
  const body = raw.replace(/^---\n[\s\S]*?\n---\n/, "");
  const lines = body.split("\n");
  const secs = [];
  let title = "";
  let url = "";
  let buf = [];
  let group = "";
  const flush = () => {
    const text = buf.join("\n").trim();
    if (text) secs.push({ title: [group, title].filter(Boolean).join(" › "), url, text });
    buf = [];
  };
  for (const line of lines) {
    let m;
    if (isMd && (m = line.match(/^##\s+(.*)/))) { flush(); title = m[1].trim(); url = ""; continue; }
    if (isMd && (m = line.match(/^#\s+(.*)/))) { group = m[1].trim(); continue; }
    if (isMd && (m = line.match(/^來源：(https?:\S+)/))) { url = m[1]; continue; }
    if (!isMd && (m = line.match(/^=+\s*(.*?)\s*=+$/))) { flush(); group = m[1]; title = ""; continue; }
    if (!isMd && (m = line.match(/^【(.*)】$/))) { flush(); title = m[1]; continue; }
    if (!isMd && /^Q\d+\s/.test(line)) { flush(); title = line.replace(/^Q\d+\s*/, "").slice(0, 60); }
    buf.push(line);
  }
  flush();
  return secs;
}

function load(rel, display, defaultUrl, kind) {
  const raw = readFileSync(join(SRC, rel), "utf8");
  const isMd = rel.endsWith(".md");
  const crawled = (raw.match(/^crawled:\s*(\S+)/m) || [])[1] || "";
  const sectionName = (raw.match(/^source:\s*(.+)$/m) || [])[1] || display;
  const docs = [];
  for (const s of sections(raw, isMd)) {
    if (rel.includes("最新消息") && !RELEVANT.test(s.title)) continue;
    const parts = chunkText(s.text);
    parts.forEach((text, i) => {
      docs.push({
        source: display || sectionName,
        kind,
        title: (s.title || display || sectionName) + (parts.length > 1 ? `（${i + 1}/${parts.length}）` : ""),
        url: s.url || defaultUrl,
        crawled,
        text,
      });
    });
  }
  return docs;
}

const chunks = [];
for (const [rel, [display, url]] of Object.entries(LOCAL)) {
  if (!existsSync(join(SRC, rel))) { console.warn("missing", rel); continue; }
  chunks.push(...load(rel, display, url, rel.startsWith("emails") ? "承辦人說明" : "手冊與附件"));
}
const webDir = join(SRC, "web");
for (const f of existsSync(webDir) ? readdirSync(webDir).sort() : []) {
  if (!f.endsWith(".md")) continue;
  const prefix = f.split("-")[0];
  const [site, url] = SITES[prefix] || SITES.dca;
  const section = basename(f, ".md").replace(/^[a-z]+-/, "");
  chunks.push(...load(`web/${f}`, `${site}｜${section}`, url, prefix === "law" ? "法規" : "官方網站"));
}

// FR-03 concept cards and FR-04 guides: also searchable, so free-form questions can use them.
const content = JSON.parse(readFileSync(join(SRC, "concepts.json"), "utf8"));
const guides = JSON.parse(readFileSync(join(SRC, "guides.json"), "utf8"));
for (const c of content.concepts) {
  chunks.push({
    source: "基礎觀念澄清", kind: "觀念澄清", title: `${c.topic}｜常見誤解：${c.myth}`, url: c.sources[0]?.url || "", crawled: content.updated || "",
    text: `常見誤解：${c.myth}\n正確觀念：${c.fact}\n應洽機關：${c.agency}\n出處：${c.sources.map((s) => s.title).join("；")}\n關鍵詞：${c.keywords.join("、")}`,
  });
}
for (const g of guides.guides) {
  chunks.push({ source: "申辦路徑導覽", kind: "申辦導覽", title: g.title, url: g.sources[0]?.url || "", crawled: guides.updated || "", text: guideText(g) });
}
writeFileSync(join(here, "..", "src", "content.json"), JSON.stringify({ concepts: content.concepts, guides: guides.guides, reviewed: Boolean(content.reviewed && guides.reviewed) }));

import { buildOffice } from "./build-office.mjs";
const districtData = buildOffice(chunkText);
const kb = chunks.map((c, i) => ({ id: `c${String(i).padStart(4, "0")}`, ...c }));
writeFileSync(OUT, JSON.stringify({ builtAt: new Date().toISOString(), chunks: kb, districtData }));
const bySource = {};
for (const c of kb) bySource[c.source] = (bySource[c.source] || 0) + 1;
console.log(`kb.json: ${kb.length} chunks, ${(JSON.stringify(kb).length / 1024).toFixed(0)} KB`);
for (const [s, n] of Object.entries(bySource)) console.log(`  ${n}\t${s}`);
