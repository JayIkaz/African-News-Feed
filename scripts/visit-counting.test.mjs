import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { pageViewToSend } from "../artifacts/african-news/src/lib/visitCounting.ts";

test("only the page's path is sent, never its query or hash", () => {
  const event = { type: "pageview", url: "https://www.africannewsfeed.news/unsubscribe?e=ada%40example.com&t=abc#x" };
  assert.deepEqual(pageViewToSend(event, true), { type: "pageview", url: "https://www.africannewsfeed.news/unsubscribe" });
});

test("nothing is sent for a reader who asked not to be counted", () => {
  assert.equal(pageViewToSend({ url: "https://www.africannewsfeed.news/" }, false), null);
});

// Without this rule an advert opens the site's own "not found" page.
test("the website passes advert links on to the API, ahead of the catch-all", () => {
  const { rewrites } = JSON.parse(readFileSync(new URL("../artifacts/african-news/vercel.json", import.meta.url), "utf8"));
  const go = rewrites.findIndex((r) => r.source === "/go/:id");
  assert.match(rewrites[go]?.destination ?? "", /^https:\/\/.+\/api\/go\/:id$/);
  assert.ok(go < rewrites.findIndex((r) => r.destination === "/index.html"));
});
