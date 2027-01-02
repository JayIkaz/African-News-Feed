import { date, integer, pgTable, primaryKey, text } from "drizzle-orm/pg-core";

// One row per advert per day it was clicked. Nothing about the reader is kept.
export const adClicksTable = pgTable("ad_clicks", {
  day: date("day").notNull(),
  adId: text("ad_id").notNull(),
  clicks: integer("clicks").notNull(),
}, (table) => [primaryKey({ columns: [table.day, table.adId] })]);
