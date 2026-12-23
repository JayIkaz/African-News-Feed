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

## Email
- **Sending domain not verified.** On 23 December Resend refused a welcome
  email because the MX record for `send.notifications.africannewsfeed.news` is
  missing from DNS. Copies of mail to enquiries@ and advertise@ are sent from
  the same domain. Add the record at Namecheap (priority 10, value
  `feedback-smtp.eu-west-1.amazonses.com`) and verify the domain in Resend.

## Security
- **Orval output.** Orval moved from 8.5 to 8.22 in 1.0.1 without
  regenerating the client and schemas. The next `codegen` run will change
  them, and should be its own pull request.

## Release standard
- **Version endpoint.** `docs/release-standard.md` asks each app to report the
  version and commit it is running (for example `/api/version`) and to include
  both in error logs. Not built yet.