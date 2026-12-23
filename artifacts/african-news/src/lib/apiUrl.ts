// The address of an API route, for calls made outside the generated client.
//
// In production the API is on its own origin and the website does not pass
// /api requests on, so a relative path gives a 404. Left unset (local
// development), the path stays relative.
export function joinApiUrl(origin: string | undefined, path: `/api/${string}`): string {
  return `${(origin ?? "").replace(/\/$/, "")}${path}`;
}

export function apiUrl(path: `/api/${string}`): string {
  return joinApiUrl(import.meta.env.VITE_API_ORIGIN, path);
}
