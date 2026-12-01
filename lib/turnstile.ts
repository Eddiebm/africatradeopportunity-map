import { env } from "cloudflare:workers";
import type { TurnstileAction } from "./turnstile-actions";
import { turnstileHostnameOk } from "./turnstile-host";

export type { TurnstileAction } from "./turnstile-actions";
export { turnstileHostnameOk } from "./turnstile-host";

export type TurnstileResult = { success: boolean; reason: string };

const VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

type TurnstileEnv = {
  TURNSTILE_SECRET?: string;
  TURNSTILE_SECRET_KEY?: string;
  TURNSTILE_HOSTNAMES?: string;
};

function secretKey(): string {
  const secrets = env as typeof env & TurnstileEnv;
  return (secrets.TURNSTILE_SECRET || secrets.TURNSTILE_SECRET_KEY || "").trim();
}

function expectedHostnames(requestHostname?: string): Set<string> {
  const hosts = new Set(
    String(
      (env as typeof env & TurnstileEnv).TURNSTILE_HOSTNAMES ||
        process.env.TURNSTILE_HOSTNAMES ||
        "tradesafe-africa.eddiebm.workers.dev",
    )
      .split(",")
      .map((hostname) => hostname.trim().toLowerCase())
      .filter(Boolean),
  );
  const requestHost = requestHostname?.trim().toLowerCase();
  if (requestHost) hosts.add(requestHost);
  return hosts;
}

function tokenLooksUsable(token: string | undefined): token is string {
  return typeof token === "string" && token.length > 0 && token.length <= 8192;
}

/**
 * Canonical Siteverify: browser token → this Worker → Cloudflare.
 * Requires success, the expected widget action, and an allowlisted hostname.
 */
export async function verifyTurnstile(
  token: string | undefined,
  remoteIp: string,
  expectedAction: TurnstileAction,
  requestHostname?: string,
): Promise<TurnstileResult> {
  switch (expectedAction) {
    case "signup":
    case "login":
    case "password-reset":
    case "listing":
    case "protect":
    case "quote":
      break;
    default: {
      const _never: never = expectedAction;
      return { success: false, reason: `Unknown Turnstile action: ${String(_never)}` };
    }
  }

  void remoteIp;
  const secret = secretKey();
  if (!secret) {
    return {
      success: false,
      reason: "Turnstile is not configured in this environment (no TURNSTILE_SECRET) — the token was not checked.",
    };
  }
  const hosts = expectedHostnames(requestHostname);
  if (!tokenLooksUsable(token) || hosts.size === 0) {
    return { success: false, reason: "Turnstile token or hostname allowlist is missing." };
  }

  try {
    const res = await fetch(VERIFY_URL, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      signal: AbortSignal.timeout(10_000),
      body: new URLSearchParams({
        secret,
        response: token,
        // Do not send remoteip. A mismatched client IP (mobile CGNAT, in-app
        // browsers, Cursor's hosted browser) makes siteverify reject a valid token.
      }),
    });
    if (!res.ok) {
      return { success: false, reason: `Turnstile siteverify request failed (HTTP ${res.status}).` };
    }
    const data = (await res.json()) as {
      success?: boolean;
      action?: string;
      hostname?: string;
      "error-codes"?: string[];
    };
    const hostname = String(data.hostname ?? "").trim().toLowerCase();
    const action = String(data.action ?? "").trim();
    const actionOk = !action || action === expectedAction;
    const hostOk = turnstileHostnameOk(hostname, hosts);
    if (data.success !== true || !actionOk || !hostOk) {
      const codes = data["error-codes"]?.join(", ") || `action=${action || "empty"} hostname=${hostname || "empty"}`;
      return { success: false, reason: `Turnstile siteverify rejected the token (${codes}).` };
    }
    return { success: true, reason: "Verified by Cloudflare Turnstile siteverify." };
  } catch (err) {
    return {
      success: false,
      reason: `Turnstile siteverify request errored: ${err instanceof Error ? err.message : String(err)}`,
    };
  }
}

export function turnstileConfigured(): boolean {
  return Boolean(secretKey());
}

export function turnstileEnforced(): boolean {
  if (secretKey()) return true;
  const nodeEnv = String(process.env.NODE_ENV || "").toLowerCase();
  if (nodeEnv === "development" || nodeEnv === "test") return false;
  return true;
}

export function turnstileTokenFromBody(body: object): string | undefined {
  const record = body as Record<string, unknown>;
  const token =
    (typeof record.turnstileToken === "string" && record.turnstileToken) ||
    (typeof record["cf-turnstile-response"] === "string" && record["cf-turnstile-response"]) ||
    "";
  const trimmed = token.trim();
  return trimmed || undefined;
}

export function turnstileRemoteIp(request: Request): string {
  return (
    request.headers.get("cf-connecting-ip") ||
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown"
  );
}
