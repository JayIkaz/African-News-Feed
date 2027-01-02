// The private Supabase storage bucket that holds the archive, over its HTTP API.
const BUCKET = "news-archive";
const TIMEOUT_MS = 30_000;

export class ArchiveStorage {
  private readonly base: string;
  private readonly key: string;

  constructor(projectUrl: string, key: string) {
    this.base = `${projectUrl.replace(/\/+$/, "")}/storage/v1`;
    this.key = key;
  }

  private request(method: string, path: string, body?: string | Blob, headers: Record<string, string> = {}): Promise<Response> {
    return fetch(`${this.base}${path}`, {
      method,
      body,
      headers: { apikey: this.key, Authorization: `Bearer ${this.key}`, ...headers },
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
      throw new Error(`Storage answered ${found.status} when asked for the bucket`);
    }
    const created = await this.request("POST", "/bucket", JSON.stringify({ id: BUCKET, name: BUCKET, public: false }), {
      "Content-Type": "application/json",
    });
    if (!created.ok) throw new Error(`Storage answered ${created.status} when creating the bucket`);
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
    if (!sent.ok) throw new Error(`Storage answered ${sent.status} when saving ${path}`);

    const back = await this.request("GET", `/object/${BUCKET}/${path}`, undefined, { "Cache-Control": "no-cache" });
    if (!back.ok) throw new Error(`Storage answered ${back.status} when reading back ${path}`);
    if (!Buffer.from(await back.arrayBuffer()).equals(Buffer.from(bytes))) {
      // Left in place, the next copy run would take it for a good file.
      await this.request("DELETE", `/object/${BUCKET}/${path}`);
      throw new Error(`${path} came back different from what was sent`);
    }
  }
}
