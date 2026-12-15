// Minimal stateless MCP server over Streamable HTTP (JSON responses). Read-only tools over the knowledge base.
import { Index, type Hit } from "./search";
import offices from "../../sources/districts.json";

// Keep contact rows out of general procedural answers and embedding calls.
const districts = offices.map(o => o.district);
const dutyIndex = new Index(offices.flatMap(o => o.duties.map(([ext, duties]) => ({
  id: "office-" + new URL(o.url).hostname.split(".")[0] + "-" + ext,
  source: "臺北市" + o.district + "公所兵役課",
  kind: "官方網站", title: "業務職掌與分機 " + ext, url: o.url, crawled: o.crawled,
  text: "臺北市" + o.district + "公所兵役課 電話 " + o.phone + " 分機 " + ext + "｜" + duties
}))));

function districtFor(value: string) {
  const name = value.trim().replace(/^[臺台]北市/, "").replace(/公所(兵役課)?$/, "").replace(/區$/, "");
  return districts.find(d => d === name + "區");
}

function localDuties(district: string, query: string) {
  const source = "臺北市" + district + "公所兵役課";
  const topic = query.replace(/([臺台]北市|區公所|公所|兵役課|電話|分機|聯絡|承辦|地址)/g, "")
    .replace(district, "").replace(district.slice(0, -1), "").trim();
  if (!topic) return dutyIndex.chunks.filter(c => c.source === source).map(c => ({...c, score: 0}));
  return dutyIndex.search(topic, dutyIndex.chunks.length).filter(c => c.source === source);
}

const PROTOCOL_VERSIONS = ["2025-06-18", "2025-03-26", "2024-11-05"];

const TOOLS = [
  {
    name: "search_military_service",
    description:
      "搜尋臺灣兵役知識庫（臺北市政府兵役局、內政部役政署、區公所兵役課承辦說明、役男出境手冊）。適用：役男出境、出境就學、緩徵、體檢、抽籤、入營、替代役、僑民役男等問題。回傳最相關的段落與出處網址。",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "問題或關鍵字，例如「國外就學返國再出境要帶什麼」" },
        district: { type: "string", enum: districts, description: "只查指定區公所兵役課的業務分工與分機。一般申辦程序請省略此欄。" },
        top_k: { type: "integer", minimum: 1, maximum: 15, default: 6 },
        kind: { type: "string", enum: ["官方網站", "承辦人說明", "手冊與附件"], description: "只搜尋某類來源（可省略）" },
      },
      required: ["query"],
    },
    annotations: { readOnlyHint: true },
  },
  {
    name: "get_document",
    description: "以 search_military_service 回傳的 id 取得該段落全文。",
    inputSchema: { type: "object", properties: { id: { type: "string" } }, required: ["id"] },
    annotations: { readOnlyHint: true },
  },
  {
    name: "list_sources",
    description: "列出知識庫收錄的所有來源、段落數與資料抓取日期。",
    inputSchema: { type: "object", properties: {} },
    annotations: { readOnlyHint: true },
  },
  {
    name: "get_contacts",
    description: "查詢兵役相關機關（移民署、領務局、僑委會、兵役局、臺北市各區公所兵役課）的電話與地址。",
    inputSchema: {
      type: "object",
      properties: { keyword: { type: "string", description: "機關或行政區名稱，例如「信義」「移民署」（可省略）" } },
    },
    annotations: { readOnlyHint: true },
  },
];

type Rpc = { jsonrpc: "2.0"; id?: string | number | null; method: string; params?: Record<string, unknown> };

function text(obj: unknown) {
  return { content: [{ type: "text", text: typeof obj === "string" ? obj : JSON.stringify(obj, null, 2) }] };
}

/** Search used by the tools: hybrid (BM25 + embeddings) when the Worker has an OpenAI key, otherwise BM25. */
export type SearchFn = (query: string, k: number, kind?: string) => Promise<Hit[]>;

async function callTool(index: Index, search: SearchFn, name: string, args: Record<string, unknown>, builtAt: string) {
  switch (name) {
    case "search_military_service": {
      const q = String(args.query || "").trim();
      if (!q) return { ...text("query 不可為空"), isError: true };
      const k = Math.min(15, Math.max(1, Number(args.top_k) || 6));
      const district = districtFor(String(args.district ?? ""));
      if (args.district !== undefined && !district) return { ...text("請指定臺北市行政區"), isError: true };
      if (district && args.kind && args.kind !== "官方網站") return { ...text("區公所業務分工只支援官方網站"), isError: true };
      const hits = district ? localDuties(district, q).slice(0, k)
        : await search(q, k, typeof args.kind === "string" ? args.kind : undefined);
      return text({
        query: q,
        note: "資料可能有時效性，請以官方網站最新公告為準。",
        results: hits.map((h) => ({ id: h.id, score: h.score, source: h.source, title: h.title, url: h.url, crawled: h.crawled, text: h.text })),
      });
    }
    case "get_document": {
      const id = String(args.id || "");
      const c = index.get(id) ?? dutyIndex.get(id);
      return c ? text(c) : { ...text("找不到此 id"), isError: true };
    }
    case "list_sources": {
      const m = new Map<string, { kind: string; chunks: number; crawled: string }>();
      for (const c of [...index.chunks, ...dutyIndex.chunks]) {
        const e = m.get(c.source) || { kind: c.kind, chunks: 0, crawled: c.crawled };
        e.chunks++;
        m.set(c.source, e);
      }
      return text({ builtAt, sources: [...m].map(([source, v]) => ({ source, ...v })) });
    }
    case "get_contacts": {
      const kw = String(args.keyword || "").trim();
      const district = districtFor(kw) || districts.find(d => kw.includes(d) || kw.startsWith(d.slice(0, -1)));
      if (district && !/移民署|領務局|兵役局|僑委會/.test(kw)) {
        const hits = localDuties(district, kw);
        const office = offices.find(o => o.district === district)!;
        const contact = {source: "臺北市" + district + "公所兵役課", title: "公所總機與地址", url: office.directory,
          text: office.phone + "（請轉兵役課） " + office.address, crawled: office.crawled};
        return text([contact, ...hits]);
      }
      const hits = await search(`${kw} 電話 地址 聯絡 兵役課 諮詢`, 5);
      return text(hits.map((h) => ({ source: h.source, title: h.title, url: h.url, text: h.text })));
    }
    default:
      return { ...text(`未知的工具：${name}`), isError: true };
  }
}

export async function handleMcp(req: Request, index: Index, builtAt: string, search: SearchFn): Promise<Response> {
  if (req.method === "GET") return new Response("This MCP server uses stateless JSON responses; SSE stream not offered.", { status: 405, headers: { allow: "POST" } });
  if (req.method !== "POST") return new Response(null, { status: 405, headers: { allow: "POST" } });
  let body: Rpc | Rpc[];
  try {
    body = await req.json();
  } catch {
    return Response.json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }, { status: 400 });
  }
  const msgs = Array.isArray(body) ? body : [body];
  const replies = (await Promise.all(msgs.map((m) => dispatch(m, index, builtAt, search)))).filter((r) => r !== null);
  if (!replies.length) return new Response(null, { status: 202 });
  return Response.json(Array.isArray(body) ? replies : replies[0]);
}

async function dispatch(m: Rpc, index: Index, builtAt: string, search: SearchFn) {
  const isNotification = m.id === undefined || m.id === null;
  const ok = (result: unknown) => ({ jsonrpc: "2.0", id: m.id, result });
  const err = (code: number, message: string) => ({ jsonrpc: "2.0", id: m.id ?? null, error: { code, message } });
  switch (m.method) {
    case "initialize": {
      const asked = String(m.params?.protocolVersion || "");
      return ok({
        protocolVersion: PROTOCOL_VERSIONS.includes(asked) ? asked : PROTOCOL_VERSIONS[0],
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: "military-service-qa", version: "0.1.0" },
        instructions: "臺灣兵役問答知識庫（唯讀）。先用 search_military_service 搜尋，引用時附上 source 與 url，並提醒使用者以官方公告為準。",
      });
    }
    case "ping":
      return ok({});
    case "tools/list":
      return ok({ tools: TOOLS });
    case "tools/call": {
      const name = String(m.params?.name || "");
      const args = (m.params?.arguments as Record<string, unknown>) || {};
      return ok(await callTool(index, search, name, args, builtAt));
    }
    default:
      if (isNotification) return null;
      return err(-32601, `Method not found: ${m.method}`);
  }
}
