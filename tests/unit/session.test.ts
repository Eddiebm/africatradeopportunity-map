import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = join(fileURLToPath(new URL("../..", import.meta.url)));

test("this tree's session is cookie-only; hosting headers are not auth", () => {
  const src = readFileSync(join(root, "lib/session.ts"), "utf8");
  assert.match(src, /export async function getSessionUser/);
  assert.match(src, /const COOKIE = "ts_session"/);
  assert.match(src, /Hosting headers are not a session/);
  assert.doesNotMatch(
    src,
    /getSessionUser\(\)\s*\)\s*\?\?\s*\(await getHeaderUser/,
    "Do not restore header fallback as session",
  );
});

test("auth/me exposes session country from the cookie user, not hosting headers", () => {
  const src = readFileSync(join(root, "app/api/auth/me/route.ts"), "utf8");
  assert.match(src, /getChatGPTUser/);
  assert.match(src, /country: user.country/);
  assert.doesNotMatch(src, /getHeaderUser/);
  assert.doesNotMatch(src, /oai-authenticated-user-email/);
});
