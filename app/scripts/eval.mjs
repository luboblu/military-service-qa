// Evaluation runner (like the NTPU assistant's evaluate/collect_results*.py).
// Usage: node scripts/eval.mjs [baseUrl] [--only E001,E004]
// Checks per question: response type, expected source retrieved, must-include facts, PII masking, latency.
// Paced to stay under the 15 requests/minute per-IP limit. Writes eval/results-<timestamp>.json.
import { readFileSync, writeFileSync } from "node:fs";

const args = process.argv.slice(2);
const base = (args.find((a) => a.startsWith("http")) || "https://military-service-qa.military-service-qa.workers.dev").replace(/\/$/, "");
const only = (args[args.indexOf("--only") + 1] || "").split(",").filter((s) => args.includes("--only") && s);
const qs = JSON.parse(readFileSync(new URL("../eval/questions.json", import.meta.url), "utf8")).filter((q) => !only.length || only.includes(q.id));
const MIN_GAP_MS = 4200;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// A must_include entry may list alternatives with "|", e.g. "投審會|投資審查委員會".
const has = (answer, k) => k.split("|").some((alt) => answer.toLowerCase().includes(alt.toLowerCase()));

const results = [];
let lastStart = 0;
for (const q of qs) {
  const wait = lastStart + MIN_GAP_MS - Date.now();
  if (wait > 0) await sleep(wait);
  lastStart = Date.now();
  let d, err = "";
  try {
    const res = await fetch(`${base}/api/chat`, {
      method: "POST",
      headers: { "content-type": "application/json", "user-agent": "military-qa-eval" },
      body: JSON.stringify({ question: q.question, history: q.history || [], context: q.context, concept: q.concept, guide: q.guide }),
    });
    const raw = await res.text();
    try { d = JSON.parse(raw); } catch { err = `${res.status} non-JSON (${res.headers.get("content-type")}): ${raw.replace(/\s+/g, " ").slice(0, 160)}`; }
    if (!err && !res.ok) err = `${res.status} ${d.error || ""}`;
  } catch (e) {
    err = String(e);
  }
  const ms = Date.now() - lastStart;
  const answer = d?.answer || "";
  const titles = (d?.sources || []).map((s) => `${s.source} ${s.title}`);
  const checks = {
    type: !err && d?.type === q.expected_type,
    source: !q.expected_source?.length || titles.some((t) => q.expected_source.some((x) => t.includes(x))),
    facts: (q.must_include || []).every((k) => has(answer, k)),
    faq: !q.expected_faq || d?.faq === q.expected_faq,
    pii: !q.expected_pii || (d?.pii || []).length > 0,
  };
  const pass = Object.values(checks).every(Boolean);
  const missing = (q.must_include || []).filter((k) => !has(answer, k));
  results.push({ id: q.id, category: q.category, question: q.question, pass, checks, missing, type: d?.type, ms, error: err,
    sources: titles.slice(0, 3), answer: answer.slice(0, 600), ground_truth: q.ground_truth, retrieval: d?.retrieval });
  console.log(`${pass ? "PASS" : "FAIL"} ${q.id} ${String(ms).padStart(6)}ms ${q.category}｜${q.question.slice(0, 30)}` +
    (pass ? "" : `  ← ${Object.entries(checks).filter(([, v]) => !v).map(([k]) => k).join(",")}${missing.length ? ` 缺:${missing.join("/")}` : ""}${err ? ` ${err}` : ""} (type=${d?.type})`));
}

const n = results.length;
const rate = (k) => `${results.filter((r) => r.checks[k]).length}/${n}`;
const lat = results.filter((r) => r.type === "answer").map((r) => r.ms).sort((a, b) => a - b);
const pct = (p) => (lat.length ? lat[Math.min(lat.length - 1, Math.floor(p * lat.length))] : 0);
const byCat = {};
for (const r of results) (byCat[r.category] ||= [0, 0])[r.pass ? 0 : 1]++;
console.log(`\n通過 ${results.filter((r) => r.pass).length}/${n}｜類型 ${rate("type")}｜來源命中 ${rate("source")}｜關鍵事實 ${rate("facts")}｜SYSTEM ${rate("faq")}｜個資 ${rate("pii")}`);
console.log(`回答延遲（type=answer）：中位數 ${pct(0.5)}ms，P90 ${pct(0.9)}ms`);
console.log("各類別（過/不過）：" + Object.entries(byCat).map(([c, [p, f]]) => `${c} ${p}/${f}`).join("、"));
const out = new URL(`../eval/results-${new Date().toISOString().replace(/[:.]/g, "-")}.json`, import.meta.url);
writeFileSync(out, JSON.stringify({ base, ranAt: new Date().toISOString(), results }, null, 2));
console.log(`詳細結果：${out.pathname.split("/").slice(-2).join("/")}`);
