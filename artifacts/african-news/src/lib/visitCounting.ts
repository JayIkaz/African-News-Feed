// A reader can ask not to be counted, on the Privacy page. The choice is kept
// in their browser, so it holds for that browser only.
const STORAGE_KEY = "an-no-count";

export function isCounted(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === null;
  } catch {
    return true;
  }
}

// Returns false when the browser would not store the choice.
export function setCounted(counted: boolean): boolean {
  try {
    if (counted) localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, "1");
    return true;
  } catch {
    return false;
  }
}

// What may be sent for a page view: the page's path, or nothing. The query can
// hold search words and, on the unsubscribe page, an email address.
export function pageViewToSend<T extends { url: string }>(event: T, counted = isCounted()): T | null {
  if (!counted) return null;
  const url = new URL(event.url);
  return { ...event, url: url.origin + url.pathname };
}
