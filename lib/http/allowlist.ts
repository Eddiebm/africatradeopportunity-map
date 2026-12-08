/** Outbound HTTPS hosts this tree may call. Any other host is SSRF, not configuration. */

export const ALLOWED_FETCH_HOSTS = [
  "comtradeapi.un.org",
  "api.worldbank.org",
  "wits.worldbank.org",
  "open.er-api.com",
] as const;

const ALLOWED = new Set<string>(ALLOWED_FETCH_HOSTS);

export type AllowedFetchResult =
  | { ok: true; status: number; json: unknown }
  | { ok: false; status: number; error: string };

export function parseAllowedFetchUrl(value: string): URL | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return null;
    const host = url.hostname.toLowerCase();
    if (!ALLOWED.has(host)) return null;
    return url;
  } catch {
    return null;
  }
}

export function isAllowedFetchUrl(value: string): boolean {
  return parseAllowedFetchUrl(value) != null;
}

export async function fetchAllowedJson(
  value: string,
  init: RequestInit = {},
  fetchImpl: typeof fetch = fetch,
): Promise<AllowedFetchResult> {
  const url = parseAllowedFetchUrl(value);
  if (!url) {
    return { ok: false, status: 0, error: "Host is not on the outbound allowlist." };
  }
  try {
    const response = await fetchImpl(url.toString(), {
      ...init,
      headers: { accept: "application/json", ...(init.headers || {}) },
      signal: init.signal ?? AbortSignal.timeout(8000),
    });
    const text = await response.text();
    let json: unknown = null;
    if (text) {
      try {
        json = JSON.parse(text) as unknown;
      } catch {
        return { ok: false, status: response.status, error: "Response was not JSON." };
      }
    }
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        error: response.status === 429 ? "RATE_LIMIT" : `HTTP ${response.status}`,
      };
    }
    return { ok: true, status: response.status, json };
  } catch (error) {
    const message = error instanceof Error ? error.message : "network-error";
    return { ok: false, status: 0, error: message };
  }
}
