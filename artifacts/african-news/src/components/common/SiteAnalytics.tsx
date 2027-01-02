import { Analytics } from "@vercel/analytics/react";
import { pageViewToSend } from "@/lib/visitCounting";

// Page views, counted by Vercel without cookies. What is sent is described on
// the Privacy page; change both together.
export function SiteAnalytics() {
  return <Analytics beforeSend={(event) => pageViewToSend(event)} />;
}
