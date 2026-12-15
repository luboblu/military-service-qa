import kb from "./kb.json";
import { Index, type Hit } from "./search";
import offices from "../../sources/districts.json";

// Keep contact rows out of general procedural answers and embedding calls.
export const districts = offices.map((o) => o.district);
export const dutyIndex = new Index(
  offices.flatMap((o) =>
    o.duties.map(([ext, duties]) => ({
      id: "office-" + new URL(o.url).hostname.split(".")[0] + "-" + ext,
      source: "臺北市" + o.district + "公所兵役課",
      kind: "官方網站",
      title: "業務職掌與分機 " + ext,
      url: o.url,
      crawled: o.crawled,
      text: "臺北市" + o.district + "公所兵役課 電話 " + o.phone + " 分機 " + ext + "｜" + duties,
    })),
  ),
);

export function districtFor(value: string) {
  const name = value
    .trim()
    .replace(/^[臺台]北市/, "")
    .replace(/公所(兵役課)?$/, "")
    .replace(/區$/, "");
  return districts.find((d) => d === name + "區");
}

export function localDuties(district: string, query: string) {
  const source = "臺北市" + district + "公所兵役課";
  const topic = query
    .replace(/([臺台]北市|區公所|公所|兵役課|電話|分機|聯絡|承辦|地址)/g, "")
    .replace(district, "")
    .replace(district.slice(0, -1), "")
    .trim();
  if (!topic) return dutyIndex.chunks.filter((c) => c.source === source).map((c) => ({ ...c, score: 0 }));
  return dutyIndex.search(topic, dutyIndex.chunks.length).filter((c) => c.source === source);
}

type OfficeDoc = Omit<import("./search").Chunk, "text"> & { body: string; district: string };
const { documents, sections } = kb.districtData as { documents: OfficeDoc[]; sections: Record<string, string[]> };
export const officeChunks = documents.flatMap(({ body, district, ...doc }) =>
  sections[body].map((text, i, parts) => ({
    ...doc,
    id: doc.id + "-" + i,
    title: doc.title + (parts.length > 1 ? "（" + (i + 1) + "/" + parts.length + "）" : ""),
    text,
  })),
);

export const mainContacts = offices.map((o) => ({
  id: "office-main-" + o.district,
  source: "臺北市" + o.district + "公所",
  title: "公所總機與地址",
  text: "臺北市" + o.district + "公所兵役課 " + o.phone + " " + o.address,
  kind: "官方網站",
  url: o.directory,
  crawled: o.crawled,
  score: 0,
}));
// Keep a bounded number of BM25 indexes on the Worker. Global searches use
// district articles, adding full attachment text for file-specific queries.
const indexes = new Map<string, Index>();
function officeIndex(scope: string, files: boolean) {
  const key = scope || (files ? "attachments" : "articles");
  let idx = indexes.get(key);
  if (idx) {
    indexes.delete(key);
  } else {
    if (indexes.size >= 2) indexes.delete(indexes.keys().next().value!);
    const seen = new Set<string>();
    const docs = officeChunks.filter((c) => {
      if (scope ? !c.source.startsWith("臺北市" + scope + "公所") : (c.kind === "手冊與附件") !== files)
        return false;
      const signature = c.kind + c.text;
      if (seen.has(signature)) return false;
      seen.add(signature);
      return true;
    });
    idx = new Index(docs);
  }
  indexes.set(key, idx);
  return idx;
}

function currentNotice(title: string, query: string) {
  const year = new Date().getFullYear() - 1911;
  if (!/公告|活動|申請服|日程|梯次|消息|新聞稿|甄選|限齡|新訊|停止上班/.test(title)) return true;
  const y = title.match(/(?<!\d)(\d{2,3})\s*年(?!次)/)?.[1] || title.match(/原站更新 (\d+)-/)?.[1];
  return !y || +y >= year || query.includes(y) || query.includes(String(+y + 1911));
}

export function mentionedDistrict(q: string) {
  if (/新北市|基隆市|高雄市|臺南市|台南市|臺中市|台中市/.test(q)) return undefined;
  return districts.find((d) => q.includes(d)) || districts.find((d) => q.includes(d.slice(0, -1)));
}
export const wantsContact = (q: string) => /電話|分機|聯絡|聯繫|承辦|洽詢|窗口|找誰|地址|怎麼打/.test(q);

export function officeSearch(q: string, k: number, district?: string, kind?: string): Hit[] {
  if (kind && kind !== "官方網站" && kind !== "手冊與附件") return [];
  const scope = district || "";
  const topic = q
    .replace(/臺北市|台北市|公所|兵役課|分機|電話|地址|聯絡|請問/g, "")
    .replace(scope, "")
    .replace(scope.slice(0, -1), "")
    .trim();
  const contacts =
    district && kind !== "手冊與附件" && (wantsContact(q) || !topic || topic === "出境")
      ? localDuties(district, q)
      : [];
  if (district && kind !== "手冊與附件" && wantsContact(q)) {
    const summary = mainContacts.find((c) => c.id === "office-main-" + district)!;
    if (/地址|在哪|總機/.test(q) || !contacts.length) contacts.unshift(summary);
    else contacts.splice(1, 0, summary);
  }
  const files = kind === "手冊與附件" || (!kind && /附件|表單|申請書|下載|簡章|申報表|PDF/i.test(q));
  const idx = officeIndex(scope, files);
  const candidates = idx.search(topic, Math.max(50, k), kind).filter((h) => currentNotice(h.title, q));
  if (!files) {
    candidates.sort((a, b) => Number(a.title.startsWith("【掃描")) - Number(b.title.startsWith("【掃描")));
  }
  const hits: Hit[] = [];
  const used = new Set<string>();
  for (const h of [...contacts.slice(0, 2), ...candidates, ...contacts.slice(2)]) {
    if (used.has(h.url) && !h.id.startsWith("office-")) continue;
    used.add(h.url);
    hits.push(h);
    if (hits.length === k) break;
  }
  return hits;
}
