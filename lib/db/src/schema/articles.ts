import { pgTable, text, serial, timestamp, integer, index, type AnyPgColumn } from "drizzle-orm/pg-core";
import { sql, type SQL } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { sourcesTable } from "./sources";

// The words search looks through, in lower case. The search index is built on this
// exact expression, so a change here needs a new index in the same release.
export function searchDocument(t: Record<"title" | "summary" | "country" | "category", AnyPgColumn>): SQL {
  return sql`to_tsvector('simple', ${t.title} || ' ' || ${t.summary} || ' ' || ${t.country} || ' ' || ${t.category})`;
}

export const articlesTable = pgTable("articles", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  summary: text("summary").notNull(),
  author: text("author"),
  sourceId: integer("source_id").notNull().references(() => sourcesTable.id),
  country: text("country").notNull(),
  category: text("category").notNull().default("General"),
  publishedDate: timestamp("published_date").notNull(),
  url: text("url").notNull().unique(),
  imageUrl: text("image_url"),
  aiSummary: text("ai_summary"),
  // ISO 639-1 code detected at ingestion ("en", "fr", "pt", "ar"); "en" means
  // no translation offered.
  language: text("language").notNull().default("en"),
  // Cached English translation, filled on first translate request.
  titleEn: text("title_en"),
  summaryEn: text("summary_en"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => ({
  countryIdx: index("articles_country_idx").on(table.country),
  categoryIdx: index("articles_category_idx").on(table.category),
  sourceIdx: index("articles_source_idx").on(table.sourceId),
  publishedIdx: index("articles_published_idx").on(table.publishedDate),
  // Lets the countries endpoint (stories and distinct publishers per country)
  // run as an index-only scan. Without it the query read the whole table and
  // sorted to disk on every call. See drizzle/0003_disk_io.sql.
  countrySourceIdx: index("articles_country_source_id_idx").on(table.country, table.sourceId, table.id),
  // See drizzle/0004_search_index.sql.
  searchIdx: index("articles_search_idx").using("gin", searchDocument(table)),
}));

export const insertArticleSchema = createInsertSchema(articlesTable).omit({ id: true, createdAt: true });
export type InsertArticle = z.infer<typeof insertArticleSchema>;
export type Article = typeof articlesTable.$inferSelect;
