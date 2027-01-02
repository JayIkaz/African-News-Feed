import { createHash } from "node:crypto";
import { gzipSync } from "node:zlib";
import { Encrypter } from "age-encryption";
import { slugify } from "./slugs";

// Names, contents and encryption of the archive's files. No database or network
// here, so all of it can be tested.

export interface ArchiveRow {
  id: number;
  sourceId: number;
  title: string;
  // The whole database row as one line of JSON, written by Postgres, so a field
  // added later is archived without a change here.
  line: string;
}

export interface ArchiveFile {
  path: string;
  text: string;
  stories: number;
}

const APP_FOLDER = "african-news-feed";

// A folder per publisher. If two publishers' names give the same folder, the one
// added later gets its id on the end, so an existing folder never changes.
export function publisherFolders(sources: { id: number; name: string }[]): Map<number, string> {
  const folders = new Map<number, string>();
  const used = new Set(["index"]);
  for (const { id, name } of [...sources].sort((a, b) => a.id - b.id)) {
    const slug = slugify(name);
    const folder = !slug || used.has(slug) ? `${slug || "publisher"}-${id}` : slug;
    used.add(folder);
    folders.set(id, folder);
  }
  return folders;
}

// The name ends with a fingerprint of the contents. Stories found later for a
// week already archived therefore make a new file and never replace the old one.
function fileName(week: string, text: string, extension: string): string {
  const fingerprint = createHash("sha256").update(text).digest("hex").slice(0, 8);
  return `${week.replace("-", "-week-")}-${fingerprint}.${extension}`;
}

// Quotes every value. A headline starting with = + - or @ would run as a formula
// when the index is opened in a spreadsheet, so those get a leading apostrophe.
function csvCell(value: string | number): string {
  const text = String(value).replace(/^(?=[=+\-@\t\r])/, "'");
  return `"${text.replace(/"/g, '""')}"`;
}

// One week's files: one for each publisher, then the index that lists every
// story in them. `week` is an ISO year and week, such as "2026-11".
export function weekFiles(week: string, rows: ArchiveRow[], folders: Map<number, string>): ArchiveFile[] {
  const year = week.slice(0, 4);
  const bySource = new Map<number, ArchiveRow[]>();
  for (const row of rows) {
    const list = bySource.get(row.sourceId);
    if (list) list.push(row);
    else bySource.set(row.sourceId, [row]);
  }

  const files: ArchiveFile[] = [];
  const index = ["story,headline,publisher,file"];
  for (const [sourceId, stories] of bySource) {
    const folder = folders.get(sourceId);
    if (!folder) throw new Error(`No folder for publisher ${sourceId}`);
    const text = stories.map((s) => `${s.line}\n`).join("");
    const path = `${APP_FOLDER}/${folder}/${year}/${fileName(week, text, "jsonl.gz.age")}`;
    files.push({ path, text, stories: stories.length });
    for (const s of stories) index.push([s.id, s.title, folder, path].map(csvCell).join(","));
  }
  const indexText = `${index.join("\n")}\n`;
  files.push({ path: `${APP_FOLDER}/index/${fileName(week, indexText, "csv.gz.age")}`, text: indexText, stories: 0 });
  return files;
}

// Compresses, then encrypts to the owner's public key. Only the matching secret
// key, which the owner alone holds, can open the result.
export async function lock(text: string, publicKey: string): Promise<Uint8Array> {
  const encrypter = new Encrypter();
  encrypter.addRecipient(publicKey);
  return encrypter.encrypt(gzipSync(text));
}

// Returns what is wrong with the key, without repeating it: the log is public.
export function publicKeyProblem(key: string): string | undefined {
  if (/AGE-SECRET-KEY/i.test(key)) {
    return "ARCHIVE_PUBLIC_KEY holds the secret key. Delete it from GitHub now, make a new pair, and use the line that starts with age1";
  }
  try {
    new Encrypter().addRecipient(key);
    return undefined;
  } catch {
    return "ARCHIVE_PUBLIC_KEY is not a valid age public key. It should start with age1";
  }
}

// Why stories locked with this key must not be removed, or undefined when the
// owner has shown that they can open its files.
export function unprovenKeyProblem(key: string, provenSha256: string): string | undefined {
  if (createHash("sha256").update(key).digest("hex") === provenSha256) return undefined;
  return "ARCHIVE_PUBLIC_KEY is not the key whose files the owner has opened, so nothing was copied or removed. See \"Changing the key\" in docs/story-archive.md";
}
