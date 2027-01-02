import { db } from "@workspace/db";
import { sql } from "drizzle-orm";
import { Resend, type Domain } from "resend";
import { inboundConfig } from "./inboundForward";
import { emailConfig } from "./newsletter";
import { archiveCutoff, REMOVE_ARCHIVED_STORIES } from "./retention";

// Read by the monitor in the AI-Watch repository, which emails the owner when a
// check fails (docs/monitoring.md there). This is public, so a problem says what
// has stopped working and nothing about why. Keep times and counts out of
// problem texts: a text that changes sends another email. Notes go in the
// weekly summary only.
export interface Check { name: string; ok: boolean; problem?: string; note?: string }
type Result = { problem?: string; note?: string } | undefined;

const HOUR = 60 * 60 * 1000;
// Supabase's free plan allows 500 MB for this database and AI-Watch's together,
// and can refuse requests to both above that.
const DATABASE_LIMIT_MB = 420;
// The Resend account allows 100 emails a day for all the owner's sites.
const DAILY_EMAIL_WARNING = 80;

const first = async (query: ReturnType<typeof sql>) => ((await db.execute(query)).rows[0] ?? {}) as Record<string, unknown>;

// GitHub starts the job every three to ten hours, and the longest gap seen is
// under eleven.
async function collection(): Promise<Result> {
  const row = await first(sql`select count(*)::int as n from sources where last_fetched > now() - interval '14 hours'`);
  if (!row.n) return { problem: "No publisher has been read for 14 hours, so there are no new stories." };
  const stories = await first(sql`select max(id) as id from articles`);
  const newest = await first(sql`select created_at > now() - interval '24 hours' as fresh from articles where id = ${stories.id ?? 0}`);
  return newest.fresh ? undefined : { problem: "Publishers are being read, but no new story has been saved for 24 hours." };
}

async function publishers(): Promise<Result> {
  const row = await first(sql`select count(*)::int as total,
      count(*) filter (where last_fetched is null or last_fetched < now() - interval '48 hours')::int as quiet,
      string_agg(name, ', ' order by name) filter (where last_fetched is null or last_fetched < now() - interval '48 hours') as names
    from sources where is_active`);
  const quiet = Number(row.quiet);
  if (quiet * 4 >= Number(row.total)) return { problem: "At least a quarter of the publishers have not been read for 48 hours." };
  return quiet ? { note: `Not read for 48 hours: ${String(row.names)}.` } : undefined;
}

async function storage(): Promise<Result> {
  const row = await first(sql`select pg_database_size(current_database()) / 1048576 as mb`);
  return Number(row.mb) >= DATABASE_LIMIT_MB
    ? { problem: "The database is close to Supabase's free limit, which it shares with AI-Watch. Above the limit, both sites can stop." }
    : undefined;
}

// A story can stay a week past the cut-off while its week completes, and another
// until the next Sunday run. Three weeks means at least one run was missed.
async function archive(): Promise<Result> {
  if (!REMOVE_ARCHIVED_STORIES) return undefined;
  const overdue = new Date(archiveCutoff(new Date()).getTime() - 21 * 24 * HOUR).toISOString();
  const row = await first(sql`select exists(select 1 from articles where published_date < ${overdue}::timestamp) as late`);
  return row.late ? { problem: "Old stories are not being archived. Check the Archive workflow in GitHub Actions." } : undefined;
}

export interface EmailAccount {
  domains: Pick<Domain, "name" | "status">[];
  webhooks: { status: string; events: string[] | null }[];
  emails: { created_at: string; last_event: string }[];
}

// The Resend account is shared, so this also covers sign-in codes and mail for
// AI-Watch and PRD-Tool.
export function emailResult({ domains, webhooks, emails }: EmailAccount, now = Date.now()): Result {
  const broken = domains.filter((d) => d.status !== "verified").map((d) => d.name).sort();
  if (broken.length > 0) return { problem: `Resend no longer accepts email from ${broken.join(", ")}. Check its DNS records.` };
  if (!webhooks.some((w) => w.status === "enabled" && w.events?.includes("email.received"))) {
    return { problem: "Mail sent to the African News Feed and Aukizan addresses is not being forwarded: the Resend webhook is off." };
  }
  const recent = emails.filter((e) => now - Date.parse(e.created_at) < 24 * HOUR);
  const count = (event: string) => recent.filter((e) => e.last_event === event).length;
  if (count("failed") > 0) return { problem: "Resend could not send at least one email in the past 24 hours. Check the Resend log." };
  if (count("bounced") >= 3) return { problem: "Several emails bounced in the past 24 hours. Check the Resend log." };
  if (recent.length >= DAILY_EMAIL_WARNING) {
    return { problem: "The daily email allowance shared by all the sites is nearly used up. Sign-in codes stop when it is." };
  }
  return undefined;
}

async function email(): Promise<Result> {
  if (!emailConfig()) return { problem: "Welcome emails are off: a setting is missing." };
  const inbound = inboundConfig();
  if (!inbound.ok) return { problem: "Incoming mail is not being forwarded: a setting is missing or wrong." };
  const resend = new Resend(inbound.config.apiKey);
  // One at a time: Resend limits requests per second.
  const domains = await resend.domains.list();
  const webhooks = await resend.webhooks.list();
  const emails = await resend.emails.list({ limit: 100 });
  const failure = domains.error ?? webhooks.error ?? emails.error;
  if (failure || !domains.data || !webhooks.data || !emails.data) {
    console.error("[health] Resend did not answer the health check:", failure);
    return { problem: "Resend is not answering or has refused the key, so email may be off for all the sites." };
  }
  return emailResult({ domains: domains.data.data, webhooks: webhooks.data.data, emails: emails.data.data });
}

async function translation(): Promise<Result> {
  const apiKey = process.env.DEEPL_API_KEY;
  if (!apiKey) return { problem: "Translation is off: a setting is missing." };
  const host = apiKey.endsWith(":fx") ? "api-free.deepl.com" : "api.deepl.com";
  const response = await fetch(`https://${host}/v2/usage`, {
    headers: { Authorization: `DeepL-Auth-Key ${apiKey}` },
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) return { problem: "DeepL is not answering or has refused the key, so stories cannot be translated." };
  const usage = (await response.json()) as { character_count: number; character_limit: number };
  return usage.character_count >= usage.character_limit
    ? { problem: "The monthly translation allowance is used up, so stories cannot be translated." }
    : undefined;
}

async function run(name: string, check: () => Promise<Result>): Promise<Check> {
  try {
    const result = await check();
    return { name, ok: !result?.problem, ...result };
  } catch (err) {
    console.error(`[health] ${name}:`, err);
    return { name, ok: false, problem: `The ${name} check could not run.` };
  }
}

export async function healthReport(): Promise<Check[]> {
  const services = Promise.all([run("email", email), run("translation", translation)]);
  const database = await run("database", async () => {
    try {
      await first(sql`select 1`);
      return undefined;
    } catch (err) {
      console.error("[health] database:", err);
      return { problem: "The database is not answering." };
    }
  });
  // Without the database the other checks would only repeat the same fault.
  const rest = database.ok
    ? [await run("collection", collection), await run("publishers", publishers), await run("storage", storage), await run("archive", archive)]
    : [];
  return [database, ...rest, ...(await services)];
}
