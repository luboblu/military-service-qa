// BM25 over CJK character bigrams + ASCII words. No external tokenizer needed for Chinese.
export interface Chunk {
  id: string;
  source: string;
  kind: string;
  title: string;
  url: string;
  crawled: string;
  text: string;
}

export interface Hit extends Chunk {
  score: number;
}

// Common colloquial terms → official terms used in the sources.
const SYNONYMS: Record<string, string> = {
  當兵: "服役 入營 徵集",
  出國: "出境",
  留學: "出境就學 國外就學",
  大陸: "大陸地區",
  對岸: "大陸地區",
  中國: "大陸地區",
  內地: "大陸地區",
  再出去: "再出境",
  回台: "返國",
  回來: "返國",
  體檢: "徵兵檢查 體檢",
  延後: "延緩 緩徵",
  晚點當兵: "延緩入營",
  早點當兵: "優先入營",
  公所: "區公所 兵役課",
  雙重國籍: "雙重國籍 僑民 僑居身分加簽",
  華僑: "僑民 僑居身分加簽",
  簽證: "在學證明 入學許可",
  驗證: "駐外館處 驗證",
};

export function expandQuery(q: string): string {
  let extra = "";
  for (const [k, v] of Object.entries(SYNONYMS)) if (q.includes(k)) extra += " " + v;
  return q + extra;
}

export function tokenize(s: string): string[] {
  const out: string[] = [];
  const norm = s.toLowerCase().replace(/[臺]/g, "台");
  for (const m of norm.matchAll(/[a-z0-9]+|[㐀-鿿]+/g)) {
    const t = m[0];
    if (/^[a-z0-9]/.test(t)) {
      out.push(t);
    } else if (t.length === 1) {
      out.push(t);
    } else {
      for (let i = 0; i < t.length - 1; i++) out.push(t.slice(i, i + 2));
    }
  }
  return out;
}

export class Index {
  private df = new Map<string, number>();
  private tf: Map<string, number>[] = [];
  private len: number[] = [];
  private avg = 0;
  constructor(public chunks: Chunk[]) {
    for (const c of chunks) {
      // title counts double: headings carry the question being answered
      const toks = tokenize(`${c.title} ${c.title} ${c.source} ${c.text}`);
      const m = new Map<string, number>();
      for (const t of toks) m.set(t, (m.get(t) || 0) + 1);
      for (const t of m.keys()) this.df.set(t, (this.df.get(t) || 0) + 1);
      this.tf.push(m);
      this.len.push(toks.length);
    }
    this.avg = this.len.reduce((a, b) => a + b, 0) / Math.max(1, this.len.length);
  }

  /** Inverted index (token → [doc, tf] pairs), built lazily: a query only touches documents containing its tokens. */
  private postings: Map<string, [number, number][]> | null = null;
  private post(): Map<string, [number, number][]> {
    if (this.postings) return this.postings;
    const p = new Map<string, [number, number][]>();
    this.tf.forEach((m, i) => m.forEach((f, t) => { let l = p.get(t); if (!l) p.set(t, (l = [])); l.push([i, f]); }));
    return (this.postings = p);
  }

  /** Scores as [docIndex, score], best first (no copying of chunk objects). */
  rank(query: string, k = 6, kind?: string): [number, number][] {
    const q = [...new Set(tokenize(expandQuery(query)))];
    const N = this.chunks.length;
    const k1 = 1.2;
    const b = 0.75;
    const acc = new Map<number, number>();
    const post = this.post();
    for (const t of q) {
      const list = post.get(t);
      if (!list) continue;
      const idf = Math.log(1 + (N - list.length + 0.5) / (list.length + 0.5));
      for (const [i, f] of list) {
        if (kind && this.chunks[i].kind !== kind) continue;
        acc.set(i, (acc.get(i) || 0) + (idf * f * (k1 + 1)) / (f + k1 * (1 - b + (b * this.len[i]) / this.avg)));
      }
    }
    const scores: [number, number][] = [];
    // First-hand guidance from the district office is the most specific source
    for (const [i, s] of acc) scores.push([i, this.chunks[i].kind === "承辦人說明" ? s * 1.15 : s]);
    scores.sort((a, b) => b[1] - a[1]);
    return scores.slice(0, k);
  }

  search(query: string, k = 6, kind?: string): Hit[] {
    return this.rank(query, k, kind).map(([i, score]) => ({ ...this.chunks[i], score: Math.round(score * 100) / 100 }));
  }

  get(id: string): Chunk | undefined {
    return this.chunks.find((c) => c.id === id);
  }
}
