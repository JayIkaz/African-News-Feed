import assert from "node:assert/strict";
import { describe, it } from "node:test";

// health.ts imports the database client, which needs an address to load. No
// connection is made here.
process.env.DATABASE_URL ??= "postgres://test:test@127.0.0.1:1/test";
const { emailResult } = await import("./health");

const now = Date.parse("2027-01-05T12:00:00Z");
const sent = (last_event: string, hoursAgo = 1) => ({ created_at: new Date(now - hoursAgo * 3_600_000).toISOString(), last_event });
const good = {
  domains: [{ name: "africannewsfeed.news", status: "verified" as const }],
  webhooks: [{ status: "enabled", events: ["email.received"] }],
  emails: [sent("delivered")],
};

describe("emailResult", () => {
  it("has nothing to say when all is well", () => {
    assert.equal(emailResult(good, now), undefined);
  });
  it("reports a domain that is no longer verified", () => {
    assert.match(emailResult({ ...good, domains: [{ name: "aukizan.com", status: "failed" }] }, now)?.problem ?? "", /aukizan\.com/);
  });
  it("reports a forwarding webhook that is off or missing", () => {
    assert.match(emailResult({ ...good, webhooks: [{ status: "disabled", events: ["email.received"] }] }, now)?.problem ?? "", /forwarded/);
    assert.match(emailResult({ ...good, webhooks: [] }, now)?.problem ?? "", /forwarded/);
  });
  it("reports a failed send, but only from the past day", () => {
    assert.ok(emailResult({ ...good, emails: [sent("failed")] }, now)?.problem);
    assert.equal(emailResult({ ...good, emails: [sent("failed", 30)] }, now), undefined);
  });
  it("ignores one mistyped address, and reports several bounces", () => {
    assert.equal(emailResult({ ...good, emails: [sent("bounced")] }, now), undefined);
    assert.ok(emailResult({ ...good, emails: [sent("bounced"), sent("bounced"), sent("bounced")] }, now)?.problem);
  });
  it("warns before the daily allowance runs out", () => {
    assert.ok(emailResult({ ...good, emails: Array.from({ length: 80 }, () => sent("delivered")) }, now)?.problem);
  });
});
