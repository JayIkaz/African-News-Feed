-- Applied to production on 2026-12-20 after Supabase warned that the project
-- was exhausting its Disk IO budget.
--
-- 1. The countries endpoint grouped every article by country and counted
--    distinct publishers. It read the whole table and its sort spilled to temp
--    files on each call. This index lets it run as an index-only scan.
CREATE INDEX IF NOT EXISTS "articles_country_source_id_idx" ON "articles" USING btree ("country", "source_id", "id");--> statement-breakpoint
-- 2. Autovacuum had not run on articles for six weeks: the default threshold
--    (20% of rows changed) is rarely crossed by a large table that mostly
--    grows. A stale visibility map sends every index-only scan back to the
--    table, so a count by category cost thousands of block reads instead of a
--    handful. Vacuum and analyse after 2% of rows change instead.
ALTER TABLE "articles" SET (autovacuum_vacuum_scale_factor = 0.02, autovacuum_vacuum_insert_scale_factor = 0.02, autovacuum_analyze_scale_factor = 0.02);
