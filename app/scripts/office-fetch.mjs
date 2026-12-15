import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { setTimeout as wait } from "node:timers/promises";
import { load } from "cheerio";
export const digest = (value) => createHash("sha256").update(value).digest("hex");
const cache = process.env.OFFICE_CACHE;
if (cache) mkdirSync(cache, { recursive: true });
export const offices = JSON.parse(readFileSync(new URL("./offices.json", import.meta.url)));
export async function get(url) {
  const file = cache && cache + "/" + digest(url);
  if (file && existsSync(file)) return readFileSync(file);
  if (process.env.OFFLINE) throw Error("uncached " + url);
  for (let retry = 0; retry < 3; retry++) {
    await wait(450 + retry * 1800);
    try {
      let link = new URL(url);
      for (let hop = 0; hop < 5; hop++) {
        if (link.protocol !== "https:" || !/^([a-z]{2}do|www-ws)\.gov\.taipei$/.test(link.host))
          throw Error("external redirect");
        const res = await fetch(link, {
          signal: AbortSignal.timeout(link.hostname === "www-ws.gov.taipei" ? 420000 : 30000),
          redirect: "manual",
          headers: {
            "user-agent": "military-service-qa-updater/1.0 (+https://github.com/luboblu/military-service-qa)",
          },
        });
        if (res.status >= 300 && res.status < 400) {
          link = new URL(res.headers.get("location"), link);
          continue;
        }
        if (!res.ok) {
          if (res.status === 404 || res.status === 403) retry = 3;
          throw Error("HTTP " + res.status);
        }
        const parts = [];
        let size = 0;
        for await (const chunk of res.body) {
          size += chunk.length;
          if (size > 50000000) throw Error("oversize");
          parts.push(chunk);
        }
        const bytes = Buffer.concat(parts);
        if (file) writeFileSync(file, bytes);
        return bytes;
      }
      throw Error("redirect loop");
    } catch (e) {
      if (retry >= 2) throw e;
    }
  }
}
export const page = async (url) => load(await get(url));
export const root = (o) => new URL(o.url).origin + "/";
export function links($, base, sel = "a[href]") {
  const items = new Map();
  $(sel).each((_, e) => {
    let u;
    try {
      u = new URL($(e).attr("href"), base);
    } catch {
      return;
    }
    if (
      u.origin !== new URL(base).origin ||
      !/^\/(News(_Content|_FAQ)?|Content_List|cp|SiteMap)\.aspx$/i.test(u.pathname)
    )
      return;
    u.hash = "";
    u.searchParams.delete("ccms_cs");
    const name = ($(e).text().trim() || $(e).attr("title") || "").replace(/\s+/g, " ");
    if (name) items.set(u.href, name);
  });
  return [...items];
}
