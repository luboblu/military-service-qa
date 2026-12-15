import test from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
const { outputFiles } = await build({
  entryPoints: ["src/llm.ts"],
  platform: "node",
  bundle: true,
  format: "esm",
  write: false,
});
const { completeStream, complete } = await import(
  "data:text/javascript;base64," + Buffer.from(outputFiles[0].contents).toString("base64")
);
const env = { OPENAI_API_KEY: "fixture", OPENAI_MODEL: "gpt-6.1-terra", OPENAI_FAST_MODEL: "gpt-6-luna" };
const missing = () => Response.json({ error: { code: "model_not_found" } }, { status: 404 });
function stream(done = true) {
  const data = ["第一段", "第二段"]
    .map(
      (content) =>
        "data: " +
        JSON.stringify({ model: "served", choices: [{ delta: { content } }] }).replace('"content":', '"content": ') +
        "\n\n",
    )
    .join("");
  return new Response(data + (done ? "data: [DONE]\n\n" : ""));
}
test("404 switches models once, retaining streamed output", async (t) => {
  const calls = [],
    deltas = [];
  t.mock.method(globalThis, "fetch", async (_, options) => {
    calls.push(JSON.parse(options.body));
    return calls.length === 1 ? missing() : stream();
  });
  const r = await completeStream(env, [], 500, (x) => deltas.push(x));
  assert.deepEqual(
    calls.map((c) => c.model),
    [env.OPENAI_MODEL, env.OPENAI_FAST_MODEL],
  );
  assert.ok(calls.every((c) => c.stream && c.reasoning_effort === "none"));
  assert.equal(r.model, "served");
  assert.deepEqual(deltas, ["第一段", "第二段"]);
});
test("never append a second answer after a partial stream", async (t) => {
  const f = t.mock.method(globalThis, "fetch", async () => stream(false));
  await assert.rejects(
    completeStream(env, [], 500, () => {}),
    /partial stream/,
  );
  assert.equal(f.mock.callCount(), 1);
});
test("same configured model is not retried and Workers AI remains available", async (t) => {
  const f = t.mock.method(globalThis, "fetch", async () => missing());
  const r = await completeStream(
    { ...env, OPENAI_MODEL: env.OPENAI_FAST_MODEL, LLM_MODEL: "backup", AI: { run: async () => ({ response: "ok" }) } },
    [],
    500,
    () => {},
  );
  assert.equal(r.model, "backup");
  assert.equal(f.mock.callCount(), 1);
});
test("first-token timeout aborts the slow request and starts the next stream", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let calls = 0;
  t.mock.method(globalThis, "fetch", async (_, opts) => {
    if (++calls > 1) return stream();
    return new Promise((_, reject) => opts.signal.addEventListener("abort", () => reject(opts.signal.reason)));
  });
  const answer = completeStream(env, [], 300, () => {});
  t.mock.timers.tick(8001);
  assert.equal((await answer).model, "served");
  assert.equal(calls, 2);
});
test("helper failure bypasses slow backup models", async (t) => {
  const f = t.mock.method(globalThis, "fetch", async () => missing());
  await assert.rejects(complete(env, [], 300, "low", true), /helper unavailable/);
  assert.equal(f.mock.callCount(), 1);
});
test("non-streaming fallback returns the actual model", async (t) => {
  let i = 0;
  t.mock.method(globalThis, "fetch", async () =>
    ++i === 1 ? missing() : Response.json({ model: "served", choices: [{ message: { content: "ok" } }] }),
  );
  assert.equal((await complete(env, [], 300)).model, "served");
});

test("provider rate limit skips same-provider retry and bounds slow Workers AI calls", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const f = t.mock.method(globalThis, "fetch", async () => Response.json({ error: { code: "rate_limit" } }, { status: 429 }));
  let started;
  const ready = new Promise(resolve => { started = resolve; });
  const AI = { run: async (model) => {
    if (model === "slow") { started(); return new Promise(() => {}); }
    return { response: "ok" };
  }};
  const response = completeStream({ ...env, AI, LLM_MODEL: "slow", LLM_FALLBACK_MODEL: "backup" }, [], 300, () => {});
  await ready;
  t.mock.timers.tick(8501);
  assert.equal((await response).model, "backup");
  assert.equal(f.mock.callCount(), 1);
});
