import { after, before, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import express from "express";
import { AD_LINKS, type AdId } from "@workspace/ads";

const BROWSER = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36";

describe("advert links", () => {
  let server: Server;
  let base: string;
  let counted: AdId[];
  let addClick: (id: AdId) => Promise<void>;

  before(async () => {
    // The module opens a connection pool when loaded, though nothing here uses it.
    process.env.DATABASE_URL ??= "postgresql://unused";
    const { createGoRouter } = await import("./go");
    const app = express();
    app.use("/go", createGoRouter((id) => addClick(id), 50));
    server = app.listen(0);
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/go`;
  });
  after(() => server.close());
  beforeEach(() => {
    counted = [];
    addClick = async (id) => void counted.push(id);
  });

  const open = (id: string, headers: Record<string, string> = {}, method = "GET") =>
    fetch(`${base}/${id}`, { method, redirect: "manual", headers: { "user-agent": BROWSER, ...headers } });

  it("counts a click and sends the reader to the advertiser", async () => {
    const res = await open("horizon-logo");
    assert.equal(res.status, 302);
    assert.equal(res.headers.get("location"), AD_LINKS["horizon-logo"]);
    assert.equal(res.headers.get("cache-control"), "no-store");
    assert.deepEqual(counted, ["horizon-logo"]);
  });

  it("counts a reader on a Cubot phone", async () => {
    await open("horizon-logo", { "user-agent": "Mozilla/5.0 (Linux; Android 13; CUBOT P80) AppleWebKit/537.36 Chrome/143.0 Mobile Safari/537.36" });
    assert.deepEqual(counted, ["horizon-logo"]);
  });

  it("does not count crawlers, early fetches or HEAD requests", async () => {
    await open("horizon-logo", { "user-agent": "Mozilla/5.0 (compatible; Googlebot/2.1)" });
    await open("horizon-logo", { "sec-purpose": "prefetch;prerender" });
    await open("horizon-logo", {}, "HEAD");
    assert.deepEqual(counted, []);
  });

  it("sends an unknown id to the site and counts nothing", async () => {
    for (const id of ["nope", "constructor", encodeURIComponent("https://evil.example")]) {
      assert.equal((await open(id)).headers.get("location"), "https://www.africannewsfeed.news");
    }
    assert.deepEqual(counted, []);
  });

  it("still sends the reader on when counting fails or hangs", async () => {
    addClick = () => Promise.reject(new Error("no table"));
    assert.equal((await open("aukizan-logo")).headers.get("location"), AD_LINKS["aukizan-logo"]);
    addClick = () => new Promise(() => {});
    assert.equal((await open("aukizan-logo")).headers.get("location"), AD_LINKS["aukizan-logo"]);
  });
});
