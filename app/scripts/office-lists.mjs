import { page, links, root } from "./office-fetch.mjs";
import { readFileSync } from "node:fs";
const extra = JSON.parse(readFileSync(new URL("./office-extra.json", import.meta.url)));
export const theme =
  /兵役|役政|役男|入營|徵兵|兵籍|替代役|補充兵|徵集入|徵集令|服役|緩徵|後備軍人|軍人家屬|常備兵|役齡|徵屬|軍事訓練|義務役|免役|役期|體位區分|役畢|役別|役務|役法|僑民役|志願役|役軍人|兵調|徵檢|徵處(?!中正分處|.{0,8}分處)|軍眷|出境就學/;
const mixed =
  /常見問|最新消息|下載專區|檔案下載|文件下載區|表單下載|^公告$|活動訊息$|新聞稿|電子公告欄|宣導事項|政令宣導|便民服務|業務服務|^更多 宣導專區$|兵役.*專區/;
export async function collect(o, fail) {
  const base = root(o),
    home = await page(base),
    nav = links(home, base);
  const map = nav.find(([u]) => /sitemap/i.test(u))?.[0] || base + "SiteMap.aspx";
  const menu = new Map([...nav, ...links(await page(map), base)]);
  const queue = new Map(
    [...menu].filter(
      ([u, t]) => !u.includes("News_Content") && (theme.test(t) || mixed.test(t)) && !/防災|宗教|地震/.test(t),
    ),
  );
  for (const [n, sms] of Object.entries(extra[new URL(base).hostname.slice(0, 2)] || {})) {
    if (![...queue.keys()].some((u) => u.includes(n)))
      queue.set(
        base + "News.aspx?n=" + n + (sms ? "&sms=" + sms : ""),
        n.startsWith("8305FF") ? "兵役課" : "公告",
      );
  }
  const referrals = [],
    pages = new Map(),
    docs = new Map(),
    files = new Map();
  function add(u, t, category) {
    const id = new URL(u).searchParams.get("s") || u;
    if (!docs.has(id) || theme.test(category)) docs.set(id, { url: u, title: t, category });
  }
  for (const [url, name] of queue) {
    const focus = theme.test(name),
      category = name.replace(/^[.\d -]+|^更多 /g, "");
    if (/\/cp\.aspx/i.test(url)) {
      if (focus) add(url, name, category);
      continue;
    }
    if (/\/News_Content/i.test(url)) {
      add(url, name, category);
      continue;
    }
    for (let i = 1; i <= 500; i++) {
      const u = new URL(url);
      if (/\/News\.aspx/i.test(url)) {
        u.searchParams.set("page", String(i));
        u.searchParams.set("PageSize", "200");
      }
      let $;
      try {
        $ = await page(u.href);
      } catch (e) {
        fail(u.href, e.message);
        break;
      }
      const content = $("#CCMS_Content");
      if (!content.length) {
        fail(u.href, "empty list");
        break;
      }
      const items = links($, base, "#CCMS_Content a[href]");
      const rows = content.find("tr");
      const total = Math.max(
        1,
        ...content
          .find('a[href*="page="]')
          .toArray()
          .map((a) => Number(new URL($(a).attr("href"), base).searchParams.get("page")) || 1),
      );
      pages.set(u.href, [name, rows.length, total]);
      for (const [link, t] of items) {
        if (!(focus || theme.test(t)) || /稅捐稽徵處|公示送達|實彈|射擊/.test(t)) continue;
        if (/\/(News_Content|cp)\.aspx/i.test(link)) add(link, t, category);
        else if (!/page=/i.test(link) && !link.includes("Content_List") && theme.test(t)) queue.set(link, t);
      }
      if (focus)
        content.find("a[href^=http]").each((_, a) => {
          const dest = new URL($(a).attr("href"));
          if (dest.origin === new URL(base).origin || dest.pathname.includes("Download.ashx")) return;
          const title = $(a).text().trim();
          if (title && /\.gov\.(tw|taipei)$|youtube\.com$|youtu\.be$/.test(dest.hostname))
            referrals.push({
              title,
              url,
              category,
              text: "區公所列出的外部連結：" + title + " " + dest.href,
              format: "外部連結",
            });
        });
      content.find('a[href*="Download.ashx"]').each((_, e) => {
        const title = $(e).text().trim() || $(e).attr("title") || "";
        if ((focus || theme.test(title)) && !/射擊|實彈/.test(title))
          files.set(new URL($(e).attr("href"), base).href, { title, category, parent: url });
      });
      if (i >= total) break;
    }
  }
  return { referrals, pages: [...pages], docs: [...docs.values()], files: [...files] };
}
