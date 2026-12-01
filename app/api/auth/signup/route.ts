import { eq } from "drizzle-orm";
import { getDb } from "../../../../db";
import { users } from "../../../../db/schema";
import { accountDeskError } from "../../../../lib/auth-errors";
import { hashPassword } from "../../../../lib/crypto";
import { getOrCreateOrganization } from "../../../../lib/org";
import { createSessionCookie, isAdminEmail, normalizeEmail } from "../../../../lib/session";
import {
  turnstileEnforced,
  turnstileRemoteIp,
  turnstileTokenFromBody,
  verifyTurnstile,
} from "../../../../lib/turnstile";

export async function POST(req: Request) {
  let body: Record<string, string>;
  try {
    body = await req.json() as Record<string, string>;
  } catch {
    return Response.json({ error: "Use a real email, your name, country, and a password of at least 8 characters." }, { status: 400 });
  }
  try {
    const token = turnstileTokenFromBody(body);
    if (!token && turnstileEnforced()) {
      return Response.json({ error: "Complete the verification checkbox first." }, { status: 400 });
    }
    const hostname = new URL(req.url).hostname;
    const turnstile = await verifyTurnstile(token, turnstileRemoteIp(req), "signup", hostname);
    if (!turnstile.success && turnstileEnforced()) {
      return Response.json({ error: "Verification failed. Refresh and try again." }, { status: 400 });
    }
    const email = normalizeEmail(body.email || "");
    const password = String(body.password || "");
    const displayName = String(body.displayName || "").trim();
    const country = String(body.country || "").trim();
    if (!email.includes("@") || password.length < 8 || displayName.length < 2 || !country) {
      return Response.json({ error: "Use a real email, your name, country, and a password of at least 8 characters." }, { status: 400 });
    }
    if (body.terms !== "accepted") {
      return Response.json({ error: "Accept the trading terms before creating an account." }, { status: 400 });
    }

    const db = getDb();
    const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
    if (existing) return Response.json({ error: "An account already exists for that email. Sign in instead." }, { status: 409 });

    const [user] = await db.insert(users).values({
      email,
      passwordHash: await hashPassword(password),
      displayName,
      country,
      role: isAdminEmail(email) ? "admin" : "trader",
    }).returning();

    await getOrCreateOrganization({ email, displayName, fullName: displayName }, country);
    const cookie = await createSessionCookie(user.id, req.url);
    return new Response(JSON.stringify({ user: { email, displayName, role: user.role } }), {
      status: 201,
      headers: { "content-type": "application/json", "set-cookie": cookie },
    });
  } catch (err) {
    return accountDeskError(err);
  }
}
