// Refresh only official duty tables. Never index the staff-name column.
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { load } from "cheerio";

const read = path => JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
const offices = read("./offices.json");
const output = new URL("../../sources/districts.json", import.meta.url);
const date = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);

async function download(url, retries = 2) {
  try { return await fetchPage(url); }
  catch (error) {
    if (!retries) throw error;
    await new Promise(resolve => setTimeout(resolve, 2000));
    return download(url, retries - 1);
  }
}

async function fetchPage(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(25000), headers: {
    "user-agent": "military-service-qa-updater/1.0 (+https://github.com/luboblu/military-service-qa)"
  } });
  if (!res.ok || !new URL(res.url).hostname.endsWith(".gov.taipei")) throw Error(url);
  return Buffer.from(await res.arrayBuffer());
}

async function extract({district, url, phone}) {
  const $ = load(await download(url));
  if (!$("title").text().includes(district + "公所")) throw Error("機關不符");
  if (district === "大同區") {
    const pdf = $('a[href*="Download"]').filter((_, a) => $(a).text().includes("兵役課")).first().attr("href");
    if (!pdf || new URL(pdf).origin !== "https://www-ws.gov.taipei") throw Error("找不到職掌表");
    const hash = createHash("sha256").update(await download(pdf)).digest("hex");
    if (hash !== "80fd39db2bc990c28d9ca849b21465d02ed51e7c4857312b1fa351fbb40b2989")
      throw Error("大同區 PDF 已改版，請人工複核分機及業務後更新摘要與雜湊");
    // Manually checked against both pages of the 115.10.01 duty table.
    return [
      ["501", "綜理役政業務"],
      ["507", "兵籍調查、抽籤、役男異動、出境就學、短期出境及逾期管理"],
      ["503", "替代役申請與管理、替代役備役證書補換發、役男入營前座談會"],
      ["502", "徵兵體檢、改判體位、複檢、家庭因素補充兵、常備兵提前退伍"],
      ["511", "徵集、延期徵集入營、驗退、暫不徵集、緩徵登註清查"],
      ["506", "僑民及港澳大陸來臺役男管理、僑民暫緩徵兵、後備軍人、在營服役證明書核發"]
    ];
  }
  if (!$("title").text().includes("兵役課")) throw Error("非兵役課頁面");
  const rows = $("#CCMS_Content tr").toArray();
  if (!/工作項目|承辦業務項目/.test($(rows.shift()).text().replace(/\s/g, ""))) throw Error("表格已改版");
  return rows.map(row => {
    const cells = $(row).children("td,th");
    const tel = cells.last().text().normalize("NFKC").replace(/[\s-]/g, "");
    const match = tel.match(/^(?:(?:02)?(\d{8}))?(?:轉|分機:?|#)?(\d{3,4})$/);
    const duties = cells.eq(1);
    duties.find("br,li,p").before(" ");
    const body = duties.text().replace(/\s+/g, " ").trim();
    if (cells.length !== 3 || !match || (match[1] && !phone.replaceAll("-", "").endsWith(match[1])) || !body)
      throw Error("無法核對欄位或電話 " + tel);
    return [match[2], body];
  });
}

const directory = "https://ca.gov.taipei/News_Content.aspx?n=F7C41990071743BC&s=427BB544162F94D8&sms=865FB21C5D480703";
const $ = load(await download(directory));
const result = [];
for (const office of offices) {
  try {
    const duties = await extract(office);
    if (duties.length < 5) throw Error("職掌表過短");
    const row = $("#CCMS_Content tr").filter((_, tr) => $(tr).text().includes(office.district + "公所"));
    const address = row.children().last().text().trim();
    if (row.length !== 1 || !address.includes("臺北市") ||
        !row.text().replace(/\D/g, "").includes(office.phone.replaceAll("-", "")))
      throw Error("民政局名錄與本地總機或行政區不符");
    result.push({...office, address, directory, duties});
    console.log(office.district, duties.length);
  } catch (err) { console.error(office.district, err.message); }
}
if (result.length !== 12) throw Error("未取得完整 12 區，保留原資料");
const previous = read("../../sources/districts.json");
const updated = result.map(item => {
  const old = previous.find(x => x.district === item.district);
  if (old && item.duties.length < old.duties.length * 0.7) throw Error(item.district + " 資料異常縮減");
  return JSON.stringify({...item, crawled: old?.crawled}) === JSON.stringify(old) ? old : {...item, crawled: date};
});
if (!process.argv.includes("--dry")) writeFileSync(output, JSON.stringify(updated, null, 2) + "\n");
