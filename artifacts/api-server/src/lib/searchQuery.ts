import { articlesTable, searchDocument } from "@workspace/db/schema";
import { sql } from "drizzle-orm";

// Stories containing every word typed, whatever the capitals or the order.
//
// Postgres splits the typed text the way it split the stories, so punctuation
// and hyphens agree. Each word then gets `:*`, which matches from the start of a
// word: "elect" finds "election". Text with no words in it matches nothing.
export function matchesSearch(text: string) {
  return sql`${searchDocument(articlesTable)} @@ regexp_replace(plainto_tsquery('simple', ${text})::text, '''( |$)', ''':*\\1', 'g')::tsquery`;
}

// Sorting on the bare column lets Postgres walk every story from the newest,
// testing each one, which took eight seconds for a word that is not there. Adding
// nothing to the date keeps the order and makes it use the search index.
export const newestMatchFirst = sql`${articlesTable.publishedDate} + interval '0' desc`;
