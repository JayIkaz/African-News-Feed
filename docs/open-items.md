# Open items

Known gaps and deferred work. Remove an item when the release that closes it
ships. Last reviewed 2027-01-02.

## Ingestion schedule
- **Start ingestion from Vercel Cron.** The workflow asks for a run every 15
  minutes, but GitHub starts one only every three to ten hours: six runs on
  29 and 30 December. Follow AI-Watch, which since 29 December has a Vercel timer
  that asks GitHub to start the job (`docs/ingestion-schedule.md` in that
  repository). The work stays on GitHub, so the API's 60-second limit and the
  place `DATABASE_URL` is held do not matter; a run takes two to three minutes.
  Wait until AI-Watch's timer has run well for a week, to 5 January 2027. It
  needs a `CRON_SECRET` and a GitHub token that can start this repository's
  workflow. Keep the GitHub schedule as the backup.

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
  5,000 whole articles every hour (about 2.6 GB a month) and has read only their
  ids and dates since 28 December. Estimated on 30 December from the database's
  own query counts, both apps together should now use about 2 GB a month. That is
  an estimate: check the daily figures since 28 December on the Usage page in
  Supabase before 27 January. If they are still near the limit, look at crawler
  traffic next.
- **Turn on removal of archived stories.** The free 500 MB covers every project in
  the organisation added together. On 2 January 2027 this database was 343 MB and
  AI-Watch's 38 MB, growing by about 45 to 60 MB a month, so it fills around March.
  Over the limit, Supabase can refuse requests to both apps. The weekly archive job
  (`docs/story-archive.md`) copies old stories but does not remove them yet. The
  owner sets up the keys, opens one file to prove it can be read, then approves the
  change. Six months of stories fits while fewer than about 55,000 arrive a month.
  December brought 34,000. Collecting more often may raise that.

## Publisher feeds
The live `sources` table was changed by hand on 30 and 31 December 2026, after
checking the ingestion logs from 17 December. `seeds.ts` only fills an empty
database. Garowe Online now uses `/feed/en`, The Citizen Tanzania
`/tanzania/rss.xml`, Mwananchi `/mw/rss.xml` and Daily Monitor Uganda
`/uganda/rss.xml`. The job read all four on 31 December. The last three share a
publisher, whose feed addresses must name a section.
- **Four feeds are switched off.** Their stories stay on the site until they are archived. To bring
  one back, set `is_active` to true.
  - The Herald Zimbabwe and Sudan Tribune answered 403, and NewZimbabwe closed the
    connection. Their feeds are live when read from elsewhere, so they appear to
    block GitHub's servers. Ask the publishers to allow the job.
  - The Reporter Ethiopia answered 520.
- **Leave alone.** Connectionivoirienne often answers 429 (too many requests) but
  still gets through on most days. Daily Nation fails now and then.

## Previews
- **Previews use the live database, by decision.** In Vercel `DATABASE_URL` is
  one value for production and preview, so a preview can change live data. The
  owner chose on 30 December 2026 to leave it that way. Take care when testing
  anything that writes. If this changes, a third Supabase project is not possible
  on the Free plan, which allows two; a free database elsewhere or Supabase Pro
  would do it.

## Advert figures
- **Advert views are not counted.** An advertiser can be told clicks, and page
  views for the site, but not how many people saw an advert. The ICO's guidance
  on storage and access technologies says measuring whether someone viewed or
  clicked an advert needs consent when it stores or reads information on their
  device. Clicks are therefore counted on the server, from the link itself, with
  nothing stored on or read from the device. Counting views would need a script
  and a consent banner.

## Security
- **Orval output.** Orval moved from 8.5 to 8.22 in 1.0.1 without
  regenerating the client and schemas. The next `codegen` run will change
  them, and should be its own pull request.

## Release standard
- **Version endpoint.** `docs/release-standard.md` asks each app to report the
  version and commit it is running (for example `/api/version`) and to include
  both in error logs. Not built yet.