// The private Supabase storage bucket that holds the archive, over its HTTP API.
const BUCKET = "news-archive";
const TIMEOUT_MS = 30_000;

// Returns what is wrong with the key, without repeating it: the log is public.
export function storageKeyProblem(key: string): string | undefined {
  const again = "Copy it again with the copy button in Supabase (Settings > API Keys) and save it over the old value in GitHub";
  if (/AGE-SECRET-KEY/i.test(key)) {
    return "ARCHIVE_STORAGE_KEY holds the archive's own secret key. Replace it with the Supabase secret key, make a new age key pair, and update ARCHIVE_PUBLIC_KEY";
  }
  if (/\s/.test(key)) return `ARCHIVE_STORAGE_KEY has a line break or space in it. It must be one unbroken line. ${again}`;
  if (key.startsWith("sb_publishable_")) return `ARCHIVE_STORAGE_KEY is the publishable key. It should be the secret key. ${again}`;
  if (!/^(sb_secret_|eyJ)[\w.-]+$/.test(key)) return `ARCHIVE_STORAGE_KEY should start with sb_secret_ and have no hidden or dotted-out characters. ${again}`;
  return undefined;
}

export class ArchiveStorage {
  private readonly base: string;
  private readonly key: string;

  constructor(projectUrl: string, key: string) {
    this.base = `${projectUrl.replace(/\/+$/, "")}/storage/v1`;
    this.key = key;
  }

  // Supabase reads its newer keys from the apikey header only. The older kind,
  // which starts with eyJ, has to be in both.
  private auth(): Record<string, string> {
    return this.key.startsWith("sb_") ? { apikey: this.key } : { apikey: this.key, Authorization: `Bearer ${this.key}` };
  }

  private request(method: string, path: string, body?: string | Blob, headers: Record<string, string> = {}): Promise<Response> {
    return fetch(`${this.base}${path}`, {
      method,
      body,
      headers: { ...this.auth(), ...headers },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  }

  // Creates the bucket on the first run, and refuses to use one that is public.
  async prepare(): Promise<void> {
    const found = await this.request("GET", `/bucket/${BUCKET}`);
    if (found.ok) {
      const bucket = (await found.json()) as { public?: boolean };
      if (bucket.public !== false) throw new Error(`The storage bucket ${BUCKET} is not private`);
      return;
    }
    const body = await found.text();
    if (found.status !== 404 && !/not.?found/i.test(body)) {
      throw new Error(`Storage answered ${found.status} when asked for the bucket: ${body.slice(0, 200)}`);
    }
    const created = await this.request("POST", "/bucket", JSON.stringify({ id: BUCKET, name: BUCKET, public: false }), {
      "Content-Type": "application/json",
    });
    if (!created.ok) throw new Error(`Storage answered ${created.status} when creating the bucket: ${(await created.text()).slice(0, 200)}`);
  }

  async has(path: string): Promise<boolean> {
    const response = await this.request("HEAD", `/object/${BUCKET}/${path}`);
    if (response.ok) return true;
    if (response.status === 400 || response.status === 404) return false;
    throw new Error(`Storage answered ${response.status} when looking for ${path}`);
  }

  // Uploads a file, then downloads it and compares every byte.
  async store(path: string, bytes: Uint8Array): Promise<void> {
    const sent = await this.request("POST", `/object/${BUCKET}/${path}`, new Blob([new Uint8Array(bytes)]), {
      "Content-Type": "application/octet-stream",
      "x-upsert": "true",
    });
    if (!sent.ok) throw new Error(`Storage answered ${sent.status} when saving ${path}: ${(await sent.text()).slice(0, 200)}`);

    const back = await this.request("GET", `/object/${BUCKET}/${path}`, undefined, { "Cache-Control": "no-cache" });
    if (!back.ok) throw new Error(`Storage answered ${back.status} when reading back ${path}`);
    if (!Buffer.from(await back.arrayBuffer()).equals(Buffer.from(bytes))) {
      // Left in place, the next copy run would take it for a good file.
      await this.request("DELETE", `/object/${BUCKET}/${path}`);
      throw new Error(`${path} came back different from what was sent`);
    }
  }
}
