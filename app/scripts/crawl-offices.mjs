// Run in app/ with Node 22, poppler-utils and unzip. All URLs come from government sites.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { offices, digest } from "./office-fetch.mjs";
import { collect } from "./office-lists.mjs";
import { archive } from "./office-archive.mjs";
import { article, attachment } from "./office-text.mjs";
const out = new URL("../../sources/office-pages.json", import.meta.url);
const old = existsSync(out) ? JSON.parse(readFileSync(out)) : { records: [], bodies: {} };
const previous = new Map(old.records.map((r) => [r.url + "|" + r.title, { ...r, text: old.bodies[r.body] }]));
const date = new Date(Date.now() + 28800000).toISOString().slice(0, 10);
const issues = [];
const fail = (url, message) => {
  issues.push({ url, message });
  console.error(url, message);
};
const city = await archive();
const results = [],
  downloads = [];
for (const office of offices) {
  const { district } = office;
  const { pages, docs, files, referrals } = await collect(office, fail);
  const fileMap = new Map(files);
  const seen = new Set();
  const records = referrals;
  for (const doc of [...docs, ...city.filter((x) => x.district === district)]) {
    const key = new URL(doc.url).searchParams.get("s") || doc.url;
    if (seen.has(key)) continue;
    seen.add(key);
    try {
      records.push(await article(doc, fileMap));
    } catch (e) {
      fail(doc.url, e.message);
    }
  }
  if (records.length < Math.max(1, old.records.filter((r) => r.district === district && !r.hash).length * 0.6))
    throw Error(district + " 沒有資料");
  console.log(district, pages.length, "lists", records.length, "records", fileMap.size, "attachments");
  for (const record of records) results.push({ ...record, district });
  for (const [url, meta] of fileMap) downloads.push([url, { ...meta, district }]);
}
if (process.env.OFFICE_CACHE)
  writeFileSync(
    process.env.OFFICE_CACHE + "/files.json",
    JSON.stringify(downloads.map(([url, m]) => [url, m.title])),
  );
for (const [url, meta] of downloads) {
  try {
    results.push(await attachment(url, meta, previous.get(url + "|" + meta.title)));
  } catch (e) {
    fail(url, e.message);
  }
}
const bodies = {},
  records = [];
for (const { text, ...doc } of results) {
  const body = digest(text);
  bodies[body] = text;
  const prev = previous.get(doc.url + "|" + doc.title);
  const crawled = prev?.body === body ? prev.crawled : date;
  records.push({ ...doc, body, crawled });
}
console.log("records", records.length, "bodies", Object.keys(bodies).length, "errors", issues.length);
if (issues.length || records.length < old.records.length * 0.75) {
  throw Error("Incomplete crawl; retaining previous snapshot");
}
if (!process.argv.includes("--dry")) writeFileSync(out, JSON.stringify({ records, bodies }, null, 2) + "\n");
if (records.some((r) => r.format === "圖片附件")) {
  console.warn("::warning::新增掃描附件待 OCR，暫時收錄檔名與官方原檔連結。");
}
