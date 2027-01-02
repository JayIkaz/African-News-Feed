# Story archive

Every Sunday, stories more than six months old are moved into encrypted files in
a private Supabase storage bucket, `news-archive`, in a folder per publisher.
This keeps the database inside the free 500 MB it shares with AI-Watch.

**Archived stories are removed from the site.** The owner approved this on
2 January 2027, after opening an archived file. To go back to making copies only,
set `REMOVE_ARCHIVED_STORIES` in `artifacts/api-server/src/lib/retention.ts` to
`false`.

## Folders

```
african-news-feed/daily-nation/2026/2026-week-11-3fa9c1d2.jsonl.gz.age
african-news-feed/index/2026-week-11-90b1e77a.csv.gz.age
```

- One file holds one publisher's stories for one week, one story per line, with
  every database field.
- The index for a week is a spreadsheet of every story: number, headline,
  publisher and file.
- The last eight characters are a fingerprint of the contents, so a file is never
  replaced by a different one. A copy run can leave two files for one week if a
  story changed in between. The later one is the current copy.

## Setting it up (owner, once)

1. **Make the key pair on your own computer.** Install age: `brew install age` on
   a Mac (Terminal), `winget install --id FiloSottile.age` on Windows
   (PowerShell). On Windows, close PowerShell and open it again. Then run:

   ```
   age-keygen -o news-archive-key.txt
   ```

   It prints a public key that starts with `age1`, about 2,000 characters long.
   The file is saved in the folder the window shows, usually your user folder.
2. **Keep the key file safe.** Put the contents of `news-archive-key.txt` in your
   password manager, and a second copy somewhere offline. **If both are lost, no
   one can open the archive.** Never put this file in GitHub, Supabase or a chat.
3. **Give GitHub the public key.** In the repository: Settings > Secrets and
   variables > Actions > Variables > New repository variable, named
   `ARCHIVE_PUBLIC_KEY`. The value is the line that starts with `age1`.
4. **Let the job save files.** In Supabase, open the african-news-feed project:
   Settings > API Keys, and create a secret key named `news_archive`. In GitHub,
   on the Secrets tab of the same page, save it as `ARCHIVE_STORAGE_KEY`. Use
   Supabase's copy button, and check that what you paste is one line, starts with
   `sb_secret_` and has nothing before or after it.
5. **Run it.** GitHub > Actions > Archive > Run workflow. A green tick means it
   worked. If it fails, the log of "Archive old stories" says what to fix.

Until steps 3 and 4 are done, the job does nothing and says so in its log.

## Opening a file

Download it in Supabase (Storage > news-archive) into the folder that holds your
key file, open Terminal or PowerShell in that folder, then:

```
age --decrypt -i news-archive-key.txt -o stories.jsonl.gz DOWNLOADED-FILE
```

Unzip `stories.jsonl.gz` (double-click on a Mac, 7-Zip on Windows) and open it in
a text editor. An index file works the same way; name the output `index.csv.gz`
and open it in a spreadsheet.

## Changing the key

The job removes stories only when `ARCHIVE_PUBLIC_KEY` is a key whose files the
owner has opened. Its fingerprint is `PROVEN_KEY_SHA256` in `retention.ts`. With
any other key the job stops before doing anything.

1. Make a new pair and save it as in the setup steps. Keep the old key file too:
   it is the only way to open the files already stored.
2. Set `REMOVE_ARCHIVED_STORIES` to `false`, replace `ARCHIVE_PUBLIC_KEY` in
   GitHub, and run the job once there are new stories to archive.
3. Open one of the new files.
4. Set `PROVEN_KEY_SHA256` to the SHA-256 of the new public key, with no line
   break at the end, and `REMOVE_ARCHIVED_STORIES` back to `true`.

## Putting stories back

Decrypt and unzip the files, then, with `psql` connected to the database:

```sql
create temp table incoming (line text);
\copy incoming from 'stories.jsonl' with (format csv, delimiter E'\x01', quote E'\x02')
insert into articles
select (jsonb_populate_record(null::articles, line::jsonb)).* from incoming
on conflict do nothing;
```

The stories keep their old addresses. The next Sunday run archives and
removes them again, so switch removal off first if they should stay.

## What the job guarantees

- It takes only whole weeks that have passed the cut-off.
- It downloads each file after uploading it and compares every byte.
- It removes a week's stories only after all that week's files, index included,
  have been stored and checked in the same run. Any failure stops the run and the
  rest stays on the site.
- The collector skips feed items more than six months old, so a slow feed cannot
  put an archived story back. An item with no date counts as new and can return.
- It removes nothing unless the key is one whose files the owner has opened.
- `/api/health` reports stories that are three weeks overdue, and the monitor
  emails the owner.

Removing stories does not shrink the database at once. It frees room inside it,
which new stories then use.
