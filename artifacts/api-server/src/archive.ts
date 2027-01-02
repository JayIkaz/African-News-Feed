// Weekly job that archives stories past their six months on the site, run by
// .github/workflows/archive.yml. See docs/story-archive.md.
import { pool } from "@workspace/db";
import { archiveStories } from "./lib/archive";
import { publicKeyProblem, unprovenKeyProblem } from "./lib/archiveFiles";
import { ArchiveStorage, storageKeyProblem } from "./lib/archiveStorage";
import { PROVEN_KEY_SHA256, REMOVE_ARCHIVED_STORIES } from "./lib/retention";

async function main() {
  const publicKey = process.env.ARCHIVE_PUBLIC_KEY?.trim();
  const storageKey = process.env.ARCHIVE_STORAGE_KEY?.trim();
  const projectUrl = process.env.ARCHIVE_PROJECT_URL?.trim();

  if (!publicKey && !storageKey && !REMOVE_ARCHIVED_STORIES) {
    console.log("[archive] Not set up yet, nothing done. See docs/story-archive.md.");
    return;
  }
  if (!publicKey || !storageKey || !projectUrl) {
    throw new Error("ARCHIVE_PUBLIC_KEY, ARCHIVE_STORAGE_KEY and ARCHIVE_PROJECT_URL must all be set");
  }
  const problem =
    publicKeyProblem(publicKey) ??
    storageKeyProblem(storageKey) ??
    (REMOVE_ARCHIVED_STORIES ? unprovenKeyProblem(publicKey, PROVEN_KEY_SHA256) : undefined);
  if (problem) throw new Error(problem);

  const total = await archiveStories({
    pool,
    storage: new ArchiveStorage(projectUrl, storageKey),
    publicKey,
    remove: REMOVE_ARCHIVED_STORIES,
  });
  console.log(
    `[archive] Done: ${total.stories} stories over ${total.weeks} weeks, ${total.filesStored} files stored, ` +
      `${total.removed} stories removed from the site`,
  );
}

main()
  .then(() => pool.end())
  .catch((err) => {
    console.error("[archive] Stopped:", err);
    process.exit(1);
  });
