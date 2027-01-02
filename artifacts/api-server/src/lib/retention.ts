// How long stories stay on the site, shared by the collector, the archive job
// and the health report. See docs/story-archive.md.

// Whether the archive job removes stories from the live database once their
// files are stored and checked. The owner approves turning this on, by merging
// the change.
export const REMOVE_ARCHIVED_STORIES = false;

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
