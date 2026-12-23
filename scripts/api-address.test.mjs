import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { joinApiUrl } from "../artifacts/african-news/src/lib/apiUrl.ts";

const site = new URL("../artifacts/african-news/", import.meta.url);

test("API calls go to the API's own origin when it is set", () => {
  const url = "https://api.example.com/api/newsletter/subscribe";
  assert.equal(joinApiUrl("https://api.example.com", "/api/newsletter/subscribe"), url);
  assert.equal(joinApiUrl("https://api.example.com/", "/api/newsletter/subscribe"), url);
});

test("API calls stay relative when no origin is set", () => {
  assert.equal(joinApiUrl(undefined, "/api/newsletter/subscribe"), "/api/newsletter/subscribe");
});

// The website does not pass /api on to the API, so fetch("/api/...") is a 404 in
// production while working in development. This broke newsletter sign-up.
test("no website code fetches a relative /api address", () => {
  const offenders = readdirSync(new URL("src/", site), { recursive: true })
    .map((file) => file.replaceAll("\\", "/"))
    .filter((file) => /\.tsx?$/.test(file))
    .filter((file) => /fetch\(\s*[`"'](\$\{\w+\})?\/api\//.test(readFileSync(new URL(`src/${file}`, site), "utf8")));
  assert.deepEqual(offenders, [], "use apiUrl() from src/lib/apiUrl.ts");
});

// Mail clients POST to this address, which is in emails already sent.
test("the website passes one-click unsubscribe on to the API", () => {
  const { rewrites } = JSON.parse(readFileSync(new URL("vercel.json", site), "utf8"));
  const rule = rewrites.find((r) => r.source === "/api/newsletter/unsubscribe");
  assert.match(rule?.destination ?? "", /^https:\/\/.+\/api\/newsletter\/unsubscribe$/);
});
