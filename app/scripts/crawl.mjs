// Weekly refresh of ../sources/web/*.md from the official sites (run by .github/workflows/update-kb.yml).
//
// Each file is a list of "## title / 來源：url / body" sections. For every section whose page we know how to read
// (臺北市政府兵役局, 僑務委員會, 內政部移民署, 全國法規資料庫) the page is fetched again and the text replaced;
// list pages are checked for new items, which are appended. Safety first:
//  - a page that fails, or comes back much shorter than before, keeps its previous text;
//  - attachments (PDF/DOCX) and pages we can't parse are kept as they are;
//  - only 最新消息 drops items that left the official list, and only when the list itself loaded fine.
// A file's `crawled` date changes only when its content changed, so an unchanged week makes no commit.
//
// Run: node scripts/crawl.mjs [--dry]   (prints a summary; --dry writes nothing)
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import * as cheerio from "cheerio";

const here = dirname(fileURLToPath(import.meta.url));
const WEB = join(here, "..", "..", "sources", "web");
const DRY = process.argv.includes("--dry");
const TODAY = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10); // Taiwan date
const UA = "Mozilla/5.0 (compatible; military-service-qa-updater/1.0; +https://github.com/luboblu/military-service-qa)";
const MIN_RATIO = 0.4; // new text shorter than 40% of the old one is treated as a broken fetch

const log = [];
const note = (s) => { log.push(s); console.log(s); };

// ---------- fetching ----------
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function get(url) {
  for (let i = 0; i < 3; i++) {
    try {
      const res = await fetch(url, { headers: { "user-agent": UA, "accept-language": "zh-TW,zh;q=0.9" }, redirect: "follow", signal: AbortSignal.timeout(30000) });
      if (res.ok) {
        await sleep(400); // be polite to government servers
        return await res.text();
      }
      if (res.status < 500) return null;
    } catch {}
    await sleep(2000 * (i + 1));
  }
  return null;
}

// ---------- HTML → plain text in the same style as the existing files ----------
const BLOCK = new Set(["p", "div", "br", "li", "tr", "h1", "h2", "h3", "h4", "h5", "h6", "section", "table", "ul", "ol", "dd", "dt"]);
function toText($, el) {
  const out = [];
  const walk = (node) => {
    if (node.type === "text") { out.push(node.data); return; }
    if (node.type !== "tag" && node.type !== "root") return;
    const tag = node.name;
    if (["script", "style", "noscript", "button"].includes(tag)) return;
    if (tag === "td" || tag === "th") { out.push(" "); }
    if (BLOCK.has(tag)) out.push("\n");
    if (tag === "a") {
      const href = $(node).attr("href") || "";
      const text = $(node).text().replace(/\s+/g, " ").trim();
      if (/^https?:\/\//.test(href) && !text.includes(href)) { out.push(`${text} (${href})`); return; }
    }
    for (const c of node.children || []) walk(c);
    if (BLOCK.has(tag)) out.push("\n");
  };
  walk(el);
  return out.join("")
    .replace(/ /g, " ")
    .split("\n").map((l) => l.replace(/[ \t]+/g, " ").trim())
    .filter((l) => l && !/^(資料)?(點閱次數|點閱數|瀏覽人次|瀏覽次數)[:：]/.test(l)) // counters change on every visit
    .join("\n");
}
const abs = (href, base) => { try { return new URL(href, base).href; } catch { return ""; } };

// ---------- per-site page readers: url → { title, body } | null ----------
const readers = [
  {
    // 臺北市政府兵役局 article page
    test: (u) => /^https:\/\/docms\.gov\.taipei\/News_Content\.aspx/.test(u),
    async read(url) {
      const html = await get(url);
      if (!html) return null;
      const $ = cheerio.load(html);
      const box = $("#CCMS_Content");
      const title = box.find("h3").first().text().trim();
      const body = box.find(".essay").map((_, e) => toText($, e)).get().join("\n").trim();
      const files = [];
      // Attachments sit in a list below the article (outside #CCMS_Content).
      $('a[href*="Download.ashx"]').each((_, a) => {
        const href = abs($(a).attr("href"), url);
        const name = ($(a).text() || $(a).attr("title") || "").replace(/\s+/g, " ").replace(/\[?另開新視窗\]?/g, "")
          .replace(/\s*(pdf|docx?|xlsx?|odt|ods|jpe?g|png)\s*\([\d.,]+\s*[KMG]?B\)$/i, "").replace(/\.(pdf|docx?|xlsx?|odt|ods|jpe?g|png)$/i, "").trim();
        if (href && !files.some((f) => f.includes(href))) files.push(`- [${name || "附件"}](${href})`);
      });
      const text = body + (files.length ? `\n\n附件：\n${files.join("\n")}` : "");
      return title && text ? { title, body: text } : null;
    },
  },
  {
    // 僑務委員會 detail page (Detail.aspx redirects to VDetail.aspx)
    test: (u) => /^https:\/\/www\.ocac\.gov\.tw\/OCAC\/Pages\/V?Detail\.aspx/.test(u),
    async read(url) {
      const html = await get(url);
      if (!html) return null;
      const $ = cheerio.load(html);
      const title = $("#ctl00_ContentPlaceHolder1_lbPageTitle").text().trim();
      const body = $("#h_content").length ? toText($, $("#h_content")[0]) : "";
      return title && body ? { title, body } : null;
    },
  },
  {
    // 內政部移民署 service / FAQ page
    test: (u) => /^https:\/\/www\.immigration\.gov\.tw\/5385\//.test(u),
    async read(url) {
      const html = await get(url);
      if (!html) return null;
      const $ = cheerio.load(html);
      const cp = $("section.cp").first();
      const title = $("h2").filter((_, e) => $(e).text().trim()).first().text().trim();
      const body = cp.length ? toText($, cp[0]) : "";
      return title && body ? { title, body } : null;
    },
  },
  {
    // 全國法規資料庫 whole law or single article
    test: (u) => /^https:\/\/law\.moj\.gov\.tw\/LawClass\/Law(All|Single)\.aspx/.test(u),
    async read(url) {
      const html = await get(url);
      if (!html) return null;
      const $ = cheerio.load(html);
      const rows = $(".law-reg-content .row").map((_, r) => {
        const no = $(r).find(".col-no").text().replace(/\s+/g, " ").trim();
        const data = $(r).find(".col-data").text().replace(/\s+/g, "").trim();
        return data ? (no ? `${no} ${data}` : data) : "";
      }).get().filter(Boolean);
      return rows.length ? { title: "", body: rows.join("\n") } : null;
    },
  },
];
const readerFor = (url) => readers.find((r) => r.test(url));

// ---------- list pages: where new items come from ----------
const docmsIndex = JSON.parse(readFileSync(join(WEB, "docms-index.json"), "utf8"));
const listFor = {
  ...Object.fromEntries(docmsIndex.filter((x) => x.url.includes("/News.aspx")).map((x) => [`docms-${x.section}.md`, { url: x.url, kind: "docms", newest: x.section === "最新消息" ? 40 : 0 }])),
  "ocac-役政用華僑身分證明書專區.md": { url: "https://www.ocac.gov.tw/OCAC/Pages/List.aspx?nodeid=8050", kind: "ocac", prefix: "最新消息｜" },
};

async function listLinks(spec) {
  if (spec.kind === "docms") {
    const n = new URL(spec.url).searchParams.get("n");
    const html = await get(`${spec.url}&page=1&PageSize=200`);
    if (!html) return null;
    const $ = cheerio.load(html);
    const links = new Set();
    $('a[href*="News_Content.aspx"]').each((_, a) => {
      const u = abs($(a).attr("href"), spec.url);
      if (u && new URL(u).searchParams.get("n") === n) links.add(u);
    });
    return [...links];
  }
  if (spec.kind === "ocac") {
    const html = await get(spec.url);
    if (!html) return null;
    const $ = cheerio.load(html);
    const links = new Set();
    $('a[href*="Detail.aspx?nodeid=8050"]').each((_, a) => { const u = abs($(a).attr("href"), spec.url); if (u) links.add(u.replace("/VDetail.aspx", "/Detail.aspx")); });
    return [...links];
  }
  return null;
}

// ---------- the markdown files ----------
function parse(md) {
  const m = md.match(/^---\n([\s\S]*?)\n---\n\n# (.*)\n/);
  if (!m) throw new Error("unexpected file header");
  const head = m[1], h1 = m[2];
  const sections = [];
  for (const part of md.slice(m[0].length).split(/\n(?=## )/)) {
    const s = part.match(/^## (.*)\n\n來源：(\S+)\n\n?([\s\S]*)$/);
    if (s) sections.push({ title: s[1].trim(), url: s[2].trim(), body: s[3].replace(/\s+$/, "") });
    else if (part.trim()) sections.push({ raw: part.trim() });
  }
  return { head, h1, sections };
}
function render({ head, h1, sections }) {
  const parts = sections.map((s) => s.raw ?? `## ${s.title}\n\n來源：${s.url}${s.body ? `\n\n${s.body}` : ""}`);
  return `---\n${head}\n---\n\n# ${h1}\n\n${parts.join("\n\n")}\n`;
}
const sameUrl = (a, b) => a.replace("/VDetail.aspx", "/Detail.aspx") === b.replace("/VDetail.aspx", "/Detail.aspx");

async function refreshFile(file) {
  const path = join(WEB, file);
  const before = readFileSync(path, "utf8");
  const doc = parse(before);
  const counts = {};
  doc.sections.forEach((s) => { if (s.url) counts[s.url] = (counts[s.url] || 0) + 1; });
  let refreshed = 0, kept = 0, added = 0, removed = 0;

  for (const s of doc.sections) {
    if (!s.url || counts[s.url] > 1) continue; // several sections share this URL: leave them as written
    const reader = readerFor(s.url);
    if (!reader) continue; // attachments and other pages stay as they are
    const page = await reader.read(s.url);
    if (!page || page.body.length < s.body.trim().length * MIN_RATIO) {
      kept++;
      note(`  keep  ${file} › ${s.title.slice(0, 40)} (${page ? "much shorter than before" : "fetch failed"})`);
      continue;
    }
    // 兵役局 and 移民署 titles come from the page; 僑委會 and 法規 titles carry our own prefixes, keep them.
    if (page.title && !file.startsWith("ocac-") && !file.startsWith("law-")) s.title = page.title;
    s.body = page.body;
    refreshed++;
  }

  const spec = listFor[file];
  if (spec) {
    let links = await listLinks(spec);
    // 最新消息 lists years of news: follow only the newest items, as many as we keep.
    if (links && spec.newest) links = links.slice(0, spec.newest);
    if (!links) note(`  list  ${file}: list page failed, no new items checked`);
    else {
      for (const url of links) {
        if (doc.sections.some((s) => s.url && sameUrl(s.url, url))) continue;
        const page = await readerFor(url)?.read(url);
        if (!page) continue;
        doc.sections.push({ title: `${spec.prefix || ""}${page.title}`, url, body: page.body });
        added++;
        note(`  new   ${file} › ${page.title.slice(0, 50)}`);
      }
      // News rolls off the official list; other sections keep everything.
      if (spec.newest && links.length >= 20) {
        const n = new URL(spec.url).searchParams.get("n");
        const keep = doc.sections.filter((s) => {
          const isItem = s.url && /News_Content\.aspx/.test(s.url) && new URL(s.url).searchParams.get("n") === n;
          return !isItem || links.some((u) => sameUrl(u, s.url));
        });
        removed = doc.sections.length - keep.length;
        doc.sections = keep;
      }
    }
  }

  let after = render(doc);
  const changed = after.replace(/crawled: .*/, "") !== before.replace(/crawled: .*/, "");
  if (changed) {
    after = after.replace(/crawled: .*/, `crawled: ${TODAY}`);
    if (!DRY) writeFileSync(path, after);
  }
  note(`${changed ? "CHANGED" : "same   "} ${file}: ${refreshed} refreshed, ${kept} kept, ${added} new, ${removed} removed`);
  return { changed, refreshed, kept, added, removed };
}

const files = readdirSync(WEB).filter((f) => f.endsWith(".md")).sort();
let changedFiles = 0, failures = 0, refreshed = 0, kept = 0;
for (const f of files) {
  try {
    const r = await refreshFile(f);
    if (r.changed) changedFiles++;
    refreshed += r.refreshed; kept += r.kept;
  } catch (e) {
    failures++;
    note(`ERROR   ${f}: ${e.message}`);
  }
}
note(`\n${changedFiles} file(s) changed, ${failures} error(s)${DRY ? " (dry run, nothing written)" : ""}`);
if (process.env.GITHUB_STEP_SUMMARY) writeFileSync(process.env.GITHUB_STEP_SUMMARY, "```\n" + log.join("\n") + "\n```\n", { flag: "a" });
// Nothing could be read at all (e.g. the sites block the runner): fail the run so GitHub e-mails the owner.
if (refreshed === 0 && kept > 0) {
  console.error("No page could be fetched; the knowledge base was left unchanged.");
  process.exit(2);
}
