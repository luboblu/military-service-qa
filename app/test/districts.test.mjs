import { test } from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
import { readFileSync } from "node:fs";

const offices = JSON.parse(readFileSync("../sources/districts.json", "utf8"));
const { outputFiles } = await build({
  stdin: { contents: 'export {handleMcp} from "./src/mcp"; export {Index} from "./src/search"', resolveDir: process.cwd() },
  bundle: true, write: false, format: "esm", platform: "node"
});
const { handleMcp, Index } = await import("data:text/javascript;base64," + Buffer.from(outputFiles[0].contents).toString("base64"));
const index = new Index(JSON.parse(readFileSync("src/kb.json", "utf8")).chunks);
async function call(name, args = {}) {
  const req = new Request("http://localhost/mcp", { method: "POST", body: JSON.stringify({
    jsonrpc:"2.0", id:1, method:"tools/call", params:{name, arguments:args}
  })});
  const response = await handleMcp(req, index, "test", async (...args) => index.search(...args));
  const {result} = await response.json();
  return result.isError ? result : JSON.parse(result.content[0].text);
}

test("district MCP contacts, search, retrieval and provenance", async () => {
  assert.equal(new Set(offices.map(o => o.district)).size, 12);
  const {sources} = await call("list_sources");
  for (const o of offices) {
    const name = "臺北市" + o.district + "公所兵役課";
    assert.equal(sources.find(s => s.source === name).chunks, o.duties.length);
    const [main, ...rows] = await call("get_contacts", {keyword:o.district});
    assert.ok(main.text.includes(o.address) && main.text.includes(o.phone));
    assert.equal(rows.length, o.duties.length);
    for (const row of rows) {
      assert.equal(row.source, name);
      assert.equal(row.url, o.url);
      assert.equal((await call("get_document", {id:row.id})).text, row.text);
    }
    const {results} = await call("search_military_service", {district:o.district, query:"出境", top_k:1});
    assert.equal(results[0].source, name);
    assert.match(results[0].text, /出境/);
  }
  assert.equal((await call("search_military_service", {district:"板橋區", query:"出境"})).isError, true);
  const prior = await call("search_military_service", {kind:"承辦人說明", query:"出境就學"});
  assert.match(prior.results[0].source, /信義區/);
});
