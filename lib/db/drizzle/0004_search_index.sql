-- Applied to production by the owner before 1.1.1 is merged. Safe to run twice.
--
-- Search reads this index instead of every story. It holds whole words in lower
-- case from the headline, summary, country and section, so capitals no longer
-- matter. The expression must stay the same as `searchDocument` in
-- src/schema/articles.ts, or Postgres will not use the index.
--
-- A trigram index, which would also match the middle of a word, was measured at
-- about three times the size. The free Supabase plan has no room for it.
CREATE INDEX IF NOT EXISTS "articles_search_idx" ON "articles" USING gin (to_tsvector('simple', "title" || ' ' || "summary" || ' ' || "country" || ' ' || "category"));--> statement-breakpoint
ANALYZE "articles";
