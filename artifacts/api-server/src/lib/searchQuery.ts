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

// Counting stops here. An exact count has to visit every matching story, and for
// a word such as "nigeria" (79,000 stories) that took 20 seconds. The website
// shows a total this high as "5,000+", so change src/pages/Search.tsx with it.
export const MAX_COUNTED = 5000;

// Two ways to find the newest matches, each slow where the other is quick.
//
// A common word is soon met by walking the stories from the newest. A rare one is
// not: the walk reads every story. So for a rare word, or a page far down the
// list, the matches are taken from the search index and sorted. Adding nothing to
// the date keeps the order and stops Postgres choosing the walk.
export function newestFirst(total: number, offset: number) {
  const walk = total >= MAX_COUNTED && offset < 200;
  return walk
    ? sql`${articlesTable.publishedDate} desc`
    : sql`${articlesTable.publishedDate} + interval '0' desc`;
}
