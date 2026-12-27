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

- **Confirm the bandwidth fix held.** On 27 December Supabase warned that the
  organisation had passed the Free plan's 5 GB of egress, and that limits apply
  from 27 January 2027. The quota is shared with AI-Watch. The sitemap read
  5,000 whole articles every hour (about 2.6 GB a month) and now reads only
  their ids and dates. Check the Usage page in Supabase a week after this
  deploys. If it is still near the limit, look at crawler traffic next.

## Security
- **Orval output.** Orval moved from 8.5 to 8.22 in 1.0.1 without
  regenerating the client and schemas. The next `codegen` run will change
  them, and should be its own pull request.

## Release standard
- **Version endpoint.** `docs/release-standard.md` asks each app to report the
  version and commit it is running (for example `/api/version`) and to include
  both in error logs. Not built yet.