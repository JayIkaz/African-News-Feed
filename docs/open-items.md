# Open items

Known gaps and deferred work. Remove an item when the release that closes it
ships. Last reviewed 2026-12-18.

## Ingestion schedule
- **Move ingestion from GitHub Actions to Vercel Cron.** The workflow asks for
  a run every 15 minutes, but GitHub starts one only every three to six hours:
  five runs on 17 December. Vercel Cron runs on time. Check before moving: the
  run time against the API function's 60-second limit, which may mean
  splitting the run by publisher; where `DATABASE_URL` is held; and that a
  manual run is still possible. Keep the GitHub workflow for manual runs until
  the Vercel schedule has run reliably for a week. The same move is planned
  for AI-Watch.

## Release standard
- **Version endpoint.** `docs/release-standard.md` asks each app to report the
  version and commit it is running (for example `/api/version`) and to include
  both in error logs. Not built yet.

## Tidy-up
- **Replit leftovers.** `.replit`, `.replitignore`, `.agents/` and
  `attached_assets/`, and the mobile app's `REPLIT_*` scripts.
- **`db push` in the README.** Running it locally tells people to push the
  schema. Migrations in `lib/db/drizzle/` include hand-written RLS policies
  (`0001_rls_policies.sql`), which a push against a real database can remove.
