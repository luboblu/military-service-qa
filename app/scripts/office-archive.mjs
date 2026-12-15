// The same citywide news feed is mirrored on district sites. Read it once,
// assigning only notices whose publisher is a district office to that district.
import { page, offices } from "./office-fetch.mjs";
import { theme } from "./office-lists.mjs";
export async function archive() {
  const base = "https://nhdo.gov.taipei/News.aspx?n=E604685ABB2F0678&sms=78D644F2755ACCAA";
  const result = new Map(),
    jobs = [1];
  async function scan(i) {
    const $ = await page(base + "&page=" + i + "&PageSize=200");
    const box = $("#CCMS_Content");
    if (!box.find("tr").length) throw Error("臺北新訊 " + i);
    if (i === 1) {
      const last = Math.max(
        1,
        ...box
          .find('a[href*="page="]')
          .toArray()
          .map((a) => Number(new URL($(a).attr("href"), base).searchParams.get("page")) || 1),
      );
      for (let j = 2; j <= last; j++) jobs.push(j);
    }
    const docs = [];
    box.find("tr").each((_, row) => {
      const a = $(row).find('a[href*="News_Content.aspx"]').first();
      const title = a.text().trim(),
        publisher = $(row).children().last().text().trim();
      const district = offices.find((o) => publisher === "臺北市" + o.district + "公所")?.district;
      if (!district || !theme.test(title) || /公示送達|實彈|射擊|稅捐稽徵處/.test(title)) return;
      docs.push({ district, title, url: new URL(a.attr("href"), base).href, category: "臺北新訊" });
    });
    result.set(i, docs);
  }
  await scan(jobs.shift());
  await Promise.all(
    Array.from({ length: 3 }, async () => {
      while (jobs.length) await scan(jobs.shift());
    }),
  );
  return [...result].sort(([a], [b]) => a - b).flatMap(([, v]) => v);
}
