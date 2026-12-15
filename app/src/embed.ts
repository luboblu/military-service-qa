// Hybrid retrieval: BM25 (exact terms) + OpenAI embeddings (meaning), merged by reciprocal rank fusion.
// Chunk vectors are computed once per knowledge-base build and cached in KV (and in memory per isolate).
import { mentionedDistrict, officeSearch } from "./office";
import type { Index, Hit } from "./search";
import type { Env } from "./llm";

const MODEL = "text-embedding-3-small";
const DIMS = 512; // smaller vectors: plenty for ~300 chunks, 0.5 MB in KV
const POOL = 40; // candidates taken from each ranking before fusion
const RRF_K = 60;

// All chunk vectors in one flat array (n × DIMS): one tight loop, no per-chunk objects.
let memo: { key: string; all: Float32Array } | null = null;
let pending: Promise<Float32Array> | null = null;

async function embed(env: Env, inputs: string[]): Promise<Float32Array[]> {
  const base = (env.OPENAI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
  const res = await fetch(`${base}/embeddings`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${env.OPENAI_API_KEY}` },
    body: JSON.stringify({ model: MODEL, input: inputs, dimensions: DIMS }),
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) throw new Error(`embeddings ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const data = (await res.json()) as { data: { index: number; embedding: number[] }[] };
  return data.data.sort((a, b) => a.index - b.index).map((d) => normalize(Float32Array.from(d.embedding)));
}

function normalize(v: Float32Array): Float32Array {
  let n = 0;
  for (const x of v) n += x * x;
  n = Math.sqrt(n) || 1;
  for (let i = 0; i < v.length; i++) v[i] /= n;
  return v;
}

async function chunkVectors(env: Env, index: Index, builtAt: string): Promise<Float32Array> {
  const key = `emb:${MODEL}:${DIMS}:${builtAt}:${index.chunks.length}`;
  if (memo?.key === key) return memo.all;
  if (pending) return pending;
  pending = (async () => {
    const n = index.chunks.length;
    const cached = env.EMB ? await env.EMB.get(key, "arrayBuffer") : null;
    let all: Float32Array;
    if (cached && cached.byteLength === n * DIMS * 4) {
      all = new Float32Array(cached);
    } else {
      const texts = index.chunks.map((c) => `${c.title}\n${c.source}\n${c.text}`.slice(0, 2000));
      const batches: Promise<Float32Array[]>[] = [];
      for (let i = 0; i < n; i += 100) batches.push(embed(env, texts.slice(i, i + 100)));
      const vecs = (await Promise.all(batches)).flat();
      all = new Float32Array(n * DIMS);
      vecs.forEach((v, i) => all.set(v, i * DIMS));
      if (env.EMB) await env.EMB.put(key, all.buffer as ArrayBuffer);
    }
    memo = { key, all };
    return all;
  })().finally(() => (pending = null));
  return pending;
}

export async function hybridSearch(env: Env, index: Index, builtAt: string, query: string, k = 6, kind?: string): Promise<Hit[]> {
  const district=mentionedDistrict(query);
  const local=officeSearch(query,k,district,kind);
  if(district && local.length)return local;
  const general=await hybridMulti(env,index,builtAt,[query],[query],k,kind);
  return [...general.slice(0,2),...local.slice(0,2),...general.slice(2)].slice(0,k);
}

/**
 * Fuse several rankings with reciprocal rank fusion: one BM25 ranking per keyword query,
 * and one embedding ranking per dense text (e.g. rewritten questions and a HyDE draft answer).
 */
export async function hybridMulti(
  env: Env, index: Index, builtAt: string, keywordQueries: string[], denseTexts: string[], k = 6, kind?: string,
): Promise<Hit[]> {
  const rankings: number[][] = keywordQueries.filter(Boolean).map((q) => index.rank(q, POOL, kind).map(([i]) => i));
  const texts = denseTexts.filter(Boolean);
  if (env.OPENAI_API_KEY && texts.length) {
    try {
      const [all, qvs] = await Promise.all([chunkVectors(env, index, builtAt), embed(env, texts.map((t) => t.slice(0, 2000)))]);
      const n = index.chunks.length;
      const m = qvs.length;
      const sims = qvs.map(() => new Float32Array(n));
      for (let i = 0; i < n; i++) {
        const o = i * DIMS;
        for (let j = 0; j < m; j++) {
          const qv = qvs[j];
          let s = 0;
          for (let d = 0; d < DIMS; d++) s += all[o + d] * qv[d];
          sims[j][i] = s;
        }
      }
      for (const sim of sims) {
        const order: number[] = [];
        for (let i = 0; i < n; i++) if (!kind || index.chunks[i].kind === kind) order.push(i);
        order.sort((a, b) => sim[b] - sim[a]);
        rankings.push(order.slice(0, POOL));
      }
    } catch (e) {
      console.error("embedding_failed", String(e));
    }
  }
  const score = new Map<number, number>();
  for (const r of rankings) r.forEach((i, rank) => score.set(i, (score.get(i) || 0) + 1 / (RRF_K + rank + 1)));
  return [...score.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, k)
    .map(([i, s]) => ({ ...index.chunks[i], score: Math.round(s * 10000) / 10000 }));
}
