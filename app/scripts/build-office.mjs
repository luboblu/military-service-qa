import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

// Keep text once, but retain every district's own link and citation.
export function buildOffice(chunkText) {
  const { records, bodies } = JSON.parse(
    readFileSync(new URL("../../sources/office-pages.json", import.meta.url)),
  );
  const sections = {},
    documents = [];
  const ids = new Set();
  for (const r of records) {
    const category = r.hash ? "附件" : r.format || r.category;
    const title = [category, r.subject, r.title, r.updated && "原站更新 " + r.updated].filter(Boolean).join("｜");
    const id =
      "do-" +
      createHash("sha256")
        .update(r.district + r.url + r.title)
        .digest("hex")
        .slice(0, 16);
    if (ids.has(id)) continue;
    ids.add(id);
    const text = bodies[r.body] || "此附件未取得可辨識文字，請直接開啟官方原檔核對。";
    sections[r.body] ??= chunkText(text.replace(/\n(?=問[：:]|[一二三四五六七八九十]+、|第.{1,4}條)/g, "\n\n"));
    documents.push({
      id,
      district: r.district,
      source: "臺北市" + r.district + "公所｜" + (r.hash ? "兵役附件" : "兵役資訊"),
      title: (r.format === "OCR" ? "【掃描辨識，請核對原檔】" : "") + title,
      kind: r.hash ? "手冊與附件" : "官方網站",
      url: r.url,
      crawled: r.crawled,
      body: r.body,
    });
  }
  return { documents, sections };
}
