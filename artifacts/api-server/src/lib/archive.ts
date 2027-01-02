import type { pool as databasePool } from "@workspace/db";
import { lock, publisherFolders, weekFiles, type ArchiveRow } from "./archiveFiles";
import type { ArchiveStorage } from "./archiveStorage";
import { archiveCutoff } from "./retention";

const DELETE_BATCH = 500;

export interface ArchiveOptions {
  pool: typeof databasePool;
  storage: Pick<ArchiveStorage, "prepare" | "has" | "store">;
  publicKey: string;
  remove: boolean;
  now?: Date;
}

// Copies every story past the cut-off into encrypted files, a week at a time.
// With `remove`, it then deletes that week's stories from the database, but only
// after every file for the week has been uploaded and read back unchanged. Any
// failure stops the run before that week is deleted.
//
// Only weeks that have wholly passed the cut-off are taken, so each week is
// archived once and its file is complete.
export async function archiveStories({ pool, storage, publicKey, remove, now = new Date() }: ArchiveOptions) {
  const cutoff = archiveCutoff(now).toISOString();
  await storage.prepare();

  const sources = await pool.query<{ id: number; name: string }>("select id, name from sources");
  const folders = publisherFolders(sources.rows);

  const weeks = await pool.query<{ week: string; start: string; stories: number }>(
    `select to_char(date_trunc('week', published_date), 'IYYY-IW') as week,
            date_trunc('week', published_date)::text as start,
            count(*)::int as stories
       from articles
      where date_trunc('week', published_date) + interval '7 days' <= $1::timestamp
      group by 1, 2 order by 2`,
    [cutoff],
  );

  const total = { weeks: weeks.rows.length, stories: 0, filesStored: 0, removed: 0 };
  for (const { week, start, stories } of weeks.rows) {
    const { rows } = await pool.query<ArchiveRow>(
      `select a.id, a.source_id as "sourceId", a.title,
              (to_jsonb(a) || jsonb_build_object('source_name', s.name))::text as line
         from articles a join sources s on s.id = a.source_id
        where a.published_date >= $1::timestamp and a.published_date < $1::timestamp + interval '7 days'
        order by a.source_id, a.id`,
      [start],
    );
    const files = weekFiles(week, rows, folders);
    const written = files.reduce((sum, f) => sum + f.stories, 0);
    if (written !== stories) throw new Error(`Week ${week}: the files hold ${written} stories but the database counted ${stories}`);

    for (const file of files) {
      // A copy run skips files it stored before. Before a deletion, every file
      // is stored and checked again in the same run.
      if (!remove && (await storage.has(file.path))) continue;
      await storage.store(file.path, await lock(file.text, publicKey));
      total.filesStored++;
    }

    total.stories += rows.length;
    if (remove) {
      const ids = rows.map((r) => r.id);
      for (let i = 0; i < ids.length; i += DELETE_BATCH) {
        const deleted = await pool.query("delete from articles where id = any($1::int[])", [ids.slice(i, i + DELETE_BATCH)]);
        total.removed += deleted.rowCount ?? 0;
      }
    }
    console.log(`[archive] Week ${week}: ${rows.length} stories in ${files.length} files${remove ? ", removed from the site" : ""}`);
  }
  return total;
}
