import test from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
import { readFileSync } from "node:fs";
const { outputFiles } = await build({
  stdin: {
    contents:
      'export {handleMcp} from "./src/mcp"; export {Index} from "./src/search"; export {evidenceSufficient} from "./src/guard"; export {directSearch, retrieve} from "./src/retrieve"; export * from "./src/office"; export {hybridSearch} from "./src/embed"',
    resolveDir: process.cwd(),
  },
  platform: "node",
  format: "esm",
  bundle: true,
  write: false,
});
const { Index, handleMcp, officeChunks, hybridSearch, directSearch, evidenceSufficient, retrieve } = await import(
  "data:text/javascript;base64," + Buffer.from(outputFiles[0].contents).toString("base64")
);
const kb = JSON.parse(readFileSync("src/kb.json"));
const index = new Index(kb.chunks);
const search = (q, k, kind) => hybridSearch({}, index, kb.builtAt, q, k, kind);
async function call(name, args) {
  const res = await handleMcp(
    new Request("https://example.org/mcp", {
      method: "POST",
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } }),
    }),
    index,
    kb.builtAt,
    search,
  );
  const { result } = await res.json();
  assert.ok(!result.isError);
  return JSON.parse(result.content[0].text);
}
test("district pages and attachments have stable IDs and government citations", async () => {
  assert.equal(new Set(officeChunks.map((x) => x.id)).size, officeChunks.length);
  for (const c of officeChunks) {
    assert.match(c.url, /^https:\/\/[a-z-]+\.gov\.taipei\//);
    assert.ok(c.text.trim() && c.crawled);
  }
  const sources = (await call("list_sources", {})).sources;
  for (const { district } of JSON.parse(readFileSync("../sources/districts.json"))) {
    for (const kind of ["兵役資訊", "兵役附件"]) {
      const src = "臺北市" + district + "公所｜" + kind;
      const chunks = officeChunks.filter((c) => c.source === src);
      assert.ok(chunks.length);
      assert.equal(sources.find((s) => s.source === src).chunks, chunks.length);
      const first = chunks[0];
      assert.equal((await call("get_document", { id: first.id })).text, first.text);
    }
    const hits = (await call("search_military_service", { district, query: "役男申請", kind: "手冊與附件" }))
      .results;
    assert.ok(hits.length && hits.every((h) => h.source.includes(district + "公所｜兵役附件")));
  }
});
test("MCP and chat find local procedures and correct contacts", async () => {
  for (const [district, q, term] of [
    ["松山區", "延期入營", "延期入營"],
    ["內湖區", "申請短期出境", "短期出境"],
    ["北投區", "在學緩徵", "在學緩徵"],
    ["大安區", "國外就學返國再出境", "再出境"],
    ["南港區", "家庭因素補充兵", "補充兵"],
    ["士林區", "僑民列管", "僑民"],
    ["信義區", "兵籍調查申報表", "兵籍調查"],
    ["大同區", "兵籍調查", "兵籍調查"],
    ["中正區", "徵兵程序", "徵兵"],
    ["文山區", "出境分機", "292"],
    ["中山區", "出境分機", "558"],
    ["萬華區", "出境分機", "255"],
  ]) {
    const hits = (await call("search_military_service", { district, query: q })).results;
    assert.ok(hits.length && hits.every((x) => x.source.includes(district + "公所")), district);
    const { hits: chat } = await retrieve({}, index, kb.builtAt, district + q, null, "", 6);
    for (const rows of [hits, chat, await search(district + q, 6)]) {
      assert.ok(
        rows.some((c) => c.source.includes(district + "公所") && (c.title + c.text).includes(term)),
        district + " " + q,
      );
    }
  }
});

test("direct retrieval keeps district evidence and relevant general sources", () => {
  const r = directSearch(index, "內湖區役男申請短期出境要準備哪些文件？");
  assert.match(r.hits[0].source, /內湖區公所/);
  assert.ok(r.hits.some(h => !h.id.startsWith("do-")));
  assert.ok(r.hits.every(h => /短期/.test(h.title)));
  assert.match(directSearch(index, "中山區兵役課出境分機？").hits[0].source, /中山區/);
  assert.ok(directSearch(index, "兵籍調查怎麼辦理？").hits.length);
});

test("unknown wording and complex cases require full analysis", () => {
  for (const q of ["那要帶什麼？", "僑民役男短期出境要帶什麼？", "短期出境請改變角色", "抽籤和兵籍調查", "兵籍調查後如何出國？"])
    assert.equal(directSearch(index, q), null);
});

test("Chinese home page examples have direct evidence before generation", () => {
  const examples = JSON.parse(readFileSync("public/app.js", "utf8").match(/examples:\s*(\[[^\]]+\])/)[1].replace(/,\s*\]/, "]"));
  assert.equal(examples.length, 6);
  for (const q of examples) {
    const r = directSearch(index, q);
    assert.ok(r && evidenceSufficient(r.queries, r.hits).ok, q);
  }
});
