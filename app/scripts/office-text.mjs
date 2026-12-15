import { load } from "cheerio";
import { execFileSync } from "node:child_process";
import { readFileSync, existsSync, mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { page, digest, get } from "./office-fetch.mjs";

export function clean(text) {
  return text
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u200b\ufeff]/g, " ")
    .replace(/[ \t\u00a0　]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{2,}/g, "\n")
    .replace(/(?<![A-Za-z0-9])[A-Za-z][1289]\d{8}(?![A-Za-z0-9])/g, "[證號已遮蔽]")
    .replace(/(?<!\d)09\d\d[- ]?\d{3}[- ]?\d{3}(?!\d)/g, "[手機已遮蔽]")
    .replace(/[\w.+-]+@(?:gmail\.com|msa\.net\.tw)\b/gi, "[非機關信箱已遮蔽]")
    .trim();
}
export async function article(doc, files) {
  const $ = await page(doc.url);
  const box = $("#CCMS_Content");
  if (!box.length || !$("title").text().includes("區公所")) throw Error("unexpected article");
  const updated =
    $("li")
      .toArray()
      .map((e) => $(e).text().trim())
      .find((t) => /^資料更新[：:]/.test(t))
      ?.match(/\d+-\d+-\d+/)?.[0] || "";
  const downloads = [];
  $('.page-footer a[href*="Download.ashx"],#CCMS_Content a[href*="Download.ashx"]').each((_, a) => {
    const url = new URL($(a).attr("href"), doc.url).href;
    if (!url.startsWith("https://www-ws.gov.taipei/")) return;
    const name = clean($(a).text() || $(a).attr("title") || "附件").replace(/\s*\([\d.,]+\s*[KM]B\)$/i, "");
    files.set(url, { title: name, category: doc.category, parent: doc.url, updated, subject: doc.title });
    downloads.push(name);
  });
  const section = box.find(".essay").length ? box.find(".essay") : box;
  section.find("script,style,noscript,h3,button").remove();
  section.find("br,li,tr,p,div,h4").before("\n");
  section.find("td,th").before(" ");
  section.find("a[href]").each((_, a) => {
    try {
      const u = new URL($(a).attr("href"), doc.url);
      if (/^https?:$/.test(u.protocol) && !u.pathname.includes("Download.ashx") && !$(a).text().includes(u.href))
        $(a).append(" (" + u.href + ")");
    } catch {}
  });
  const related = [];
  $(".page-footer a[href]").each((_, a) => {
    const href = $(a).attr("href");
    if (/^https?:\/\//.test(href) && !href.includes("Download.ashx"))
      related.push(clean($(a).text()) + " " + href);
  });
  const text = clean(
    section.text() +
      "\n" +
      [...new Set(related)].join("\n") +
      "\n" +
      (downloads.length ? "附件：" + [...new Set(downloads)].join("、") : ""),
  );
  return { ...doc, updated, text: text || "請查閱官方原頁（圖文或連結）。" };
}
function openDocument(bytes) {
  const dir = mkdtempSync(join(tmpdir(), "miliverse-"));
  try {
    const path = join(dir, "document.zip");
    writeFileSync(path, bytes);
    const xml = execFileSync("unzip", ["-p", path, "content.xml"], {
      encoding: "utf8",
      timeout: 10000,
      maxBuffer: 12000000,
    });
    const $ = load(xml, { xml: true });
    return $("text\\:p")
      .toArray()
      .map((e) => $(e).text())
      .join("\n");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
export async function attachment(url, meta, previous) {
  const b = await get(url),
    hash = digest(b);
  let text = "",
    format = "";
  if (b.subarray(0, 4).toString() === "%PDF") {
    format = "PDF";
    text = execFileSync("pdftotext", ["-layout", "-", "-"], {
      input: b,
      timeout: 30000,
      maxBuffer: 8000000,
      encoding: "utf8",
      stdio: ["pipe", "pipe", "ignore"],
    });
    if ((text.match(/[\u4e00-\u9fff]/g) || []).length < 20) {
      const path = process.env.OFFICE_OCR + "/" + hash + ".pdf.txt";
      text =
        process.env.OFFICE_OCR && existsSync(path)
          ? readFileSync(path, "utf8")
          : previous?.hash === hash && previous.format === "OCR"
            ? previous.text
            : "";
      format = text ? "OCR" : "圖片附件";
    }
  } else if (b[0] === 80 && b[1] === 75) {
    text = openDocument(b);
    format = "OpenDocument";
  } else if (b[0] === 255 || b[0] === 137) {
    format = "圖片附件";
  } else throw Error("unrecognized attachment");
  return { url, ...meta, hash, format, text: clean(text) };
}
