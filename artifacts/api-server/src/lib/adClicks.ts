import { sql } from "drizzle-orm";
import type { IncomingHttpHeaders } from "node:http";
import type { AdId } from "@workspace/ads";
import { db } from "@workspace/db";
import { adClicksTable } from "@workspace/db/schema";

// Cubot is a make of phone.
const BOT = /(?<!cu)bot|crawl|spider|slurp|preview|scrap|headless|facebookexternalhit|whatsapp|curl|wget|python|axios|node-fetch|go-http|java\//i;

// Crawlers follow advert links, and some browsers fetch a link before it is
// pressed. Neither is a click. This looks only at what every request carries and
// keeps none of it. A program posing as a browser is still counted.
export function looksLikeReader(headers: IncomingHttpHeaders): boolean {
  const agent = headers["user-agent"];
  if (!agent || BOT.test(agent)) return false;
  return !/prefetch|preview/i.test(`${headers["sec-purpose"] ?? ""} ${headers.purpose ?? ""}`);
}

export async function addAdClick(adId: AdId): Promise<void> {
  await db
    .insert(adClicksTable)
    .values({ day: sql`(now() at time zone 'utc')::date`, adId, clicks: 1 })
    .onConflictDoUpdate({
      target: [adClicksTable.day, adClicksTable.adId],
      set: { clicks: sql`${adClicksTable.clicks} + 1` },
    });
}
