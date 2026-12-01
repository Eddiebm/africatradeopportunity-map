/**
 * Cloudflare siteverify sometimes returns success with an empty hostname.
 * Empty is allowed; a returned host must be on the allowlist (plus the request host).
 */
export function turnstileHostnameOk(returnedHostname: string, allowlist: Set<string>): boolean {
  const host = returnedHostname.trim().toLowerCase();
  if (!host) return true;
  return allowlist.has(host);
}
