import { Router, type IRouter } from "express";
import { HealthCheckResponse } from "@workspace/api-zod";
import { healthReport, type Check } from "../lib/health";

const router: IRouter = Router();

// Says only that the API is running. /health checks what it depends on.
router.get("/healthz", (_req, res) => {
  const data = HealthCheckResponse.parse({ status: "ok" });
  res.json(data);
});

// Anyone can call this, so one instance runs the checks at most once a minute.
let last: { at: number; checks: Promise<Check[]> } | undefined;

// GET /health: 503 when something is wrong. Read by the monitor.
router.get("/health", async (_req, res) => {
  if (!last || Date.now() - last.at > 60_000) last = { at: Date.now(), checks: healthReport() };
  const checks = await last.checks;
  const ok = checks.every((c) => c.ok);
  res.setHeader("Cache-Control", "no-store");
  res.status(ok ? 200 : 503).json({ status: ok ? "ok" : "failing", checks });
});

export default router;
