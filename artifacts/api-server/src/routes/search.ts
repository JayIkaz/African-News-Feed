import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { articlesTable, sourcesTable } from "@workspace/db/schema";
import { eq, count } from "drizzle-orm";
import { articleSelection, buildArticleResponse } from "../lib/articleSelect";
import { matchesSearch, MAX_COUNTED, newestFirst } from "../lib/searchQuery";

const router: IRouter = Router();

router.get("/", async (req, res) => {
  try {
    const { q, page = "1", limit = "20" } = req.query as Record<string, string>;
    if (!q || q.trim().length === 0) {
      res.status(400).json({ error: "bad_request", message: "Search query 'q' is required" });
      return;
    }

    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(100, parseInt(limit) || 20);
    const offset = (pageNum - 1) * limitNum;

    const searchCondition = matchesSearch(q);

    const counted = db
      .select({ id: articlesTable.id })
      .from(articlesTable)
      .where(searchCondition)
      .limit(MAX_COUNTED)
      .as("counted");
    const [{ total }] = await db.select({ total: count() }).from(counted);

    const rows = await db
      .select(articleSelection)
      .from(articlesTable)
      .leftJoin(sourcesTable, eq(articlesTable.sourceId, sourcesTable.id))
      .where(searchCondition)
      .orderBy(newestFirst(total, offset))
      .limit(limitNum)
      .offset(offset);

    res.json({
      articles: rows.map(buildArticleResponse),
      total,
      page: pageNum,
      limit: limitNum,
      hasMore: offset + limitNum < total,
    });
  } catch (err) {
    console.error("Search error:", err);
    res.status(500).json({ error: "internal_error", message: "Search failed" });
  }
});

export default router;
