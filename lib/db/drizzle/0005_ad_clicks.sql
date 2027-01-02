-- Applied to production by the owner before 1.3.0 was merged. Safe to run twice.
--
-- Advert clicks as daily totals: one small row per advert per day (UTC).
-- Row Level Security with no policies keeps the table closed to everyone
-- except the API and the owner, as for subscribers (see 0001_rls_policies.sql).
CREATE TABLE IF NOT EXISTS "ad_clicks" (
  "day" date NOT NULL,
  "ad_id" text NOT NULL,
  "clicks" integer NOT NULL,
  PRIMARY KEY ("day", "ad_id")
);--> statement-breakpoint
ALTER TABLE "ad_clicks" ENABLE ROW LEVEL SECURITY;
