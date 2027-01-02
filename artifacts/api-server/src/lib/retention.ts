// How long stories stay on the site, shared by the collector, the archive job
// and the health report. See docs/story-archive.md.

// Whether the archive job removes stories from the live database once their
// files are stored and checked. The owner approved this on 2 January 2027, after
// opening an archived file.
export const REMOVE_ARCHIVED_STORIES = true;

// SHA-256 of the ARCHIVE_PUBLIC_KEY whose files the owner has opened. The job
// will not remove stories locked with any other key, because nobody has shown
// that those files can be opened. To change keys, see docs/story-archive.md.
export const PROVEN_KEY_SHA256 = "5a61e90769f78bc57d151fd10764e6da6e560e0bc79beb6c1554e4e713b1e32d";

const KEEP_MONTHS = 6;

// Stories published before this moment are past their time on the site. From
// 31 August, six months back is 31 February, so a day that does not exist
// becomes the last day of the month.
export function archiveCutoff(now: Date): Date {
  const cutoff = new Date(now);
  cutoff.setUTCDate(1);
  cutoff.setUTCMonth(cutoff.getUTCMonth() - KEEP_MONTHS);
  const lastDay = new Date(Date.UTC(cutoff.getUTCFullYear(), cutoff.getUTCMonth() + 1, 0)).getUTCDate();
  cutoff.setUTCDate(Math.min(now.getUTCDate(), lastDay));
  return cutoff;
}
