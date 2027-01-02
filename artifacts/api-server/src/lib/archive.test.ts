import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { describe, it } from "node:test";
import { gunzipSync } from "node:zlib";
import { Decrypter, generateIdentity, identityToRecipient } from "age-encryption";
import { archiveStories, type ArchiveOptions } from "./archive";
import { lock, publicKeyProblem, publisherFolders, unprovenKeyProblem, weekFiles, type ArchiveRow } from "./archiveFiles";
import { ArchiveStorage, storageKeyProblem } from "./archiveStorage";
import { archiveCutoff } from "./retention";

const row = (id: number, sourceId: number, title = `Story ${id}`): ArchiveRow => ({
  id, sourceId, title, line: JSON.stringify({ id, title }),
});
const sources = [{ id: 1, name: "Daily Nation" }, { id: 2, name: "Punch" }];

describe("archiveCutoff", () => {
  it("is six months back, and the last day of the month when that day does not exist", () => {
    assert.equal(archiveCutoff(new Date("2027-01-02T04:41:00Z")).toISOString(), "2026-07-02T04:41:00.000Z");
    assert.equal(archiveCutoff(new Date("2027-08-31T00:00:00Z")).toISOString(), "2027-02-28T00:00:00.000Z");
  });
});

describe("publisherFolders", () => {
  it("names folders after publishers and keeps clashes apart", () => {
    const folders = publisherFolders([{ id: 9, name: "The Nation" }, { id: 3, name: "The Nation!" }, { id: 4, name: "AIP Côte d'Ivoire" }, { id: 5, name: "Index" }]);
    assert.deepEqual([3, 9, 4, 5].map((id) => folders.get(id)), ["the-nation", "the-nation-9", "aip-cote-d-ivoire", "index-5"]);
  });
});

describe("unprovenKeyProblem", () => {
  it("accepts only the key whose files the owner has opened", () => {
    const proven = createHash("sha256").update("age1proven").digest("hex");
    assert.equal(unprovenKeyProblem("age1proven", proven), undefined);
    assert.match(unprovenKeyProblem("age1other", proven) ?? "", /nothing was copied or removed/);
  });
});

describe("weekFiles", () => {
  const folders = publisherFolders(sources);
  it("makes a file per publisher and an index of every story", () => {
    const files = weekFiles("2026-11", [row(1, 1), row(2, 1), row(3, 2, '=HYPERLINK("x")')], folders);
    assert.equal(files.length, 3);
    assert.match(files[0].path, /^african-news-feed\/daily-nation\/2026\/2026-week-11-[0-9a-f]{8}\.jsonl\.gz\.age$/);
    assert.equal(files[0].stories, 2);
    assert.match(files[2].path, /^african-news-feed\/index\/2026-week-11-/);
    assert.equal(files[2].text.trim().split("\n").length, 4);
    assert.ok(files[2].text.includes(`"'=HYPERLINK(""x"")"`));
  });
  it("gives the same contents the same name and new contents a new one", () => {
    const path = (rows: ArchiveRow[]) => weekFiles("2026-11", rows, folders)[0].path;
    assert.equal(path([row(1, 1)]), path([row(1, 1)]));
    assert.notEqual(path([row(1, 1)]), path([row(1, 1), row(2, 1)]));
  });
});

describe("encryption", () => {
  it("opens with the secret key only", async () => {
    const identity = await generateIdentity();
    const locked = await lock("Élection\n", await identityToRecipient(identity));
    const decrypter = new Decrypter();
    decrypter.addIdentity(identity);
    assert.equal(gunzipSync(await decrypter.decrypt(locked)).toString(), "Élection\n");
    const other = new Decrypter();
    other.addIdentity(await generateIdentity());
    await assert.rejects(other.decrypt(locked));
  });
  it("refuses a secret key or nonsense without repeating it", async () => {
    const identity = await generateIdentity();
    const problem = publicKeyProblem(identity) ?? "";
    assert.match(problem, /secret key/);
    assert.ok(!problem.includes(identity));
    assert.match(publicKeyProblem("age1nonsense") ?? "", /not a valid/);
    assert.equal(publicKeyProblem(await identityToRecipient(identity)), undefined);
  });
});

describe("archiveStories", () => {
  // Answers the job's queries from one week of two publishers' stories.
  async function run(opts: { remove: boolean; failOn?: string; counted?: number; stored?: boolean }) {
    const rows = [row(1, 1), row(2, 2)];
    const deleted: number[] = [];
    const stored: string[] = [];
    const pool = {
      query: async (text: string, values: unknown[] = []) => {
        if (text.startsWith("select id, name")) return { rows: sources };
        if (text.startsWith("select to_char")) return { rows: [{ week: "2026-11", start: "2026-03-09", stories: opts.counted ?? 2 }] };
        if (text.startsWith("select a.id")) return { rows };
        deleted.push(...(values[0] as number[]));
        return { rowCount: (values[0] as number[]).length };
      },
    } as unknown as ArchiveOptions["pool"];
    const storage = {
      prepare: async () => {},
      has: async () => opts.stored ?? false,
      store: async (path: string) => {
        if (opts.failOn && path.includes(opts.failOn)) throw new Error("came back different");
        stored.push(path);
      },
    };
    const publicKey = await identityToRecipient(await generateIdentity());
    const error = await archiveStories({ pool, storage, publicKey, remove: opts.remove }).then(() => undefined, (e: Error) => e);
    return { deleted, stored, error };
  }

  it("only copies while removal is off, and skips files already stored", async () => {
    const copied = await run({ remove: false });
    assert.equal(copied.stored.length, 3);
    assert.deepEqual(copied.deleted, []);
    assert.equal((await run({ remove: false, stored: true })).stored.length, 0);
  });
  it("removes stories once every file is stored, storing them again first", async () => {
    const result = await run({ remove: true, stored: true });
    assert.equal(result.stored.length, 3);
    assert.deepEqual(result.deleted, [1, 2]);
  });
  it("removes nothing if any file fails, the index included, or the count is wrong", async () => {
    for (const opts of [{ failOn: "punch" }, { failOn: "index" }, { counted: 3 }]) {
      const result = await run({ remove: true, ...opts });
      assert.ok(result.error);
      assert.deepEqual(result.deleted, []);
    }
  });
});

describe("ArchiveStorage", () => {
  async function withFetch<T>(answer: (method: string) => Response, work: (calls: string[]) => Promise<T>): Promise<T> {
    const original = globalThis.fetch;
    const calls: string[] = [];
    globalThis.fetch = async (_url, init) => {
      calls.push(init?.method ?? "GET");
      return answer(init?.method ?? "GET");
    };
    try {
      return await work(calls);
    } finally {
      globalThis.fetch = original;
    }
  }
  const storage = new ArchiveStorage("https://example.test", "key");

  it("rejects and clears a file that reads back different", () =>
    withFetch((m) => new Response(m === "GET" ? "changed" : "{}"), async (calls) => {
      await assert.rejects(storage.store("a", new TextEncoder().encode("sent")), /different/);
      assert.deepEqual(calls, ["POST", "GET", "DELETE"]);
    }));
  it("sends newer keys in the apikey header only", async () => {
    const original = globalThis.fetch;
    const sent: Headers[] = [];
    globalThis.fetch = async (_url, init) => {
      sent.push(new Headers(init?.headers));
      return Response.json({ public: false });
    };
    try {
      await new ArchiveStorage("https://example.test", "sb_secret_abc").prepare();
      await new ArchiveStorage("https://example.test", "eyJabc.def.ghi").prepare();
    } finally {
      globalThis.fetch = original;
    }
    assert.deepEqual(sent.map((h) => [h.get("apikey"), h.get("authorization")]), [
      ["sb_secret_abc", null],
      ["eyJabc.def.ghi", "Bearer eyJabc.def.ghi"],
    ]);
  });
  it("explains a badly pasted key without repeating it", () => {
    for (const [key, reason] of [
      ["sb_secret_ab\ncd", /line break/], ["news_archive\r\nsb_secret_abcd", /line break/],
      ["sb_secret_ab••••", /hidden/], ["sb_publishable_ab", /publishable/], ["AGE-SECRET-KEY-PQ-1AB", /new age key pair/],
    ] as const) {
      const problem = storageKeyProblem(key) ?? "";
      assert.match(problem, reason);
      assert.ok(!problem.includes(key));
    }
    assert.equal(storageKeyProblem("sb_secret_aB3_x-9"), undefined);
  });
  it("refuses a public bucket", () =>
    withFetch(() => Response.json({ public: true }), () => assert.rejects(storage.prepare(), /not private/)));
  it("creates the bucket when there is none", () =>
    withFetch((m) => (m === "GET" ? Response.json({ error: "Bucket not found" }, { status: 400 }) : Response.json({})), async (calls) => {
      await storage.prepare();
      assert.deepEqual(calls, ["GET", "POST"]);
    }));
});
