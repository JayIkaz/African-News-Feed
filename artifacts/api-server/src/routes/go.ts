import { Router } from "express";
import { AD_LINKS, isAdId, type AdId } from "@workspace/ads";
import { looksLikeReader } from "../lib/adClicks";
import { SITE_ORIGIN } from "../lib/newsletter";

const COUNT_TIMEOUT_MS = 1500;

// GET /go/:id counts an advert click and sends the reader to the advertiser.
// The reader always gets there: a count that fails or is slow is logged and
// left behind. It is awaited because a serverless function is frozen once the
// response is sent.
export function createGoRouter(addClick: (id: AdId) => Promise<void>, timeoutMs = COUNT_TIMEOUT_MS): Router {
  const router = Router();
  router.get("/:id", async (req, res) => {
    const { id } = req.params;
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Robots-Tag", "noindex, nofollow");
    if (!isAdId(id)) {
      res.redirect(302, SITE_ORIGIN);
      return;
    }
    if (req.method === "GET" && looksLikeReader(req.headers)) {
      let timer: NodeJS.Timeout | undefined;
      try {
        await Promise.race([
          addClick(id),
          new Promise<never>((_, reject) => {
            timer = setTimeout(() => reject(new Error("timed out")), timeoutMs);
          }),
        ]);
      } catch (err) {
        console.error(`[go] click on ${id} not counted:`, err);
      } finally {
        clearTimeout(timer);
      }
    }
    res.redirect(302, AD_LINKS[id]);
  });
  return router;
}
