import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PgDialect } from "drizzle-orm/pg-core";
import { matchesSearch, MAX_COUNTED, newestFirst } from "./searchQuery";

const { sql, params } = new PgDialect().sqlToQuery(matchesSearch("O'Neil & \"nigeria\":*"));

describe("matchesSearch", () => {
  // Postgres uses the index only for the same expression. If the two drift apart
  // search still works but reads every story, which nothing else would catch.
  it("searches the expression the index is built on", () => {
    const migration = readFileSync(new URL("../../../../lib/db/drizzle/0004_search_index.sql", import.meta.url), "utf8");
    const indexed = migration.match(/USING gin \((.*)\);/)?.[1];
    assert.ok(indexed);
    assert.equal(sql.split(" @@ ")[0].replaceAll('"articles".', ""), indexed);
  });

  it("sends the typed text as a value, never as part of the query", () => {
    assert.deepEqual(params, ["O'Neil & \"nigeria\":*"]);
    assert.ok(!sql.includes("Neil"));
  });
});

describe("newestFirst", () => {
  const order = (total: number, offset: number) => new PgDialect().sqlToQuery(newestFirst(total, offset)).sql;

  it("walks from the newest only for a common word near the top of the list", () => {
    assert.ok(!order(MAX_COUNTED, 0).includes("interval"));
    assert.ok(order(MAX_COUNTED - 1, 0).includes("interval"));
    assert.ok(order(MAX_COUNTED, 1000).includes("interval"));
  });
});
