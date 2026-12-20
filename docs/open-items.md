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

## Database load
- **Confirm the Disk IO fix held.** Supabase warned on 20 December that the
  project was exhausting its Disk IO budget. `0003_disk_io.sql` was applied to
  production by hand that day and 1.0.2 stops the import rewriting unchanged
  stories. Check the Disk IO graph in the Supabase dashboard a few days after
  1.0.2 deploys; upgrade the compute add-on only if it is still near the limit.
  The Vercel Cron move above runs the import about 20 times as often, so check
  again after that.

## Security
- **Zod 3 to Zod 4.** Zod 3 has a high-severity memory exhaustion issue when
  validating oversized collections, fixed only in Zod 4.6.6. The API
  validates with Zod 3 (the catalog in `pnpm-workspace.yaml`, the
  Orval-generated schemas and drizzle-zod). Moving means regenerating the
  schemas and checking every route. Express limits JSON bodies to 100 KB by
  default, which bounds the exposure.
- **uuid inside Resend.** Resend's webhook library (svix) uses uuid 10, which
  has a moderate buffer issue when a buffer is passed to v3, v5 or v6. The
  API does not call these. Clears when Resend updates svix.
- **Orval output.** Orval moved from 8.5 to 8.22 in 1.0.1 without
  regenerating the client and schemas. The next `codegen` run will change
  them, and should be its own pull request.

## Release standard
- **Version endpoint.** `docs/release-standard.md` asks each app to report the
  version and commit it is running (for example `/api/version`) and to include
  both in error logs. Not built yet.

## Tidy-up
- **Replit leftovers.** `.replit`, `.replitignore`, `.agents/` and
  `attached_assets/`.
- **`db push` in the README.** Running it locally tells people to push the
  schema. Migrations in `lib/db/drizzle/` include hand-written RLS policies
  (`0001_rls_policies.sql`), which a push against a real database can remove.
