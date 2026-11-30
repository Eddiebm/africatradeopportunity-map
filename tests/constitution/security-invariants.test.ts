import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = join(fileURLToPath(new URL("../..", import.meta.url)));

function read(rel: string): string {
  return readFileSync(join(root, rel), "utf8");
}

test("public Worker auth does not fall back to spoofable ChatGPT headers", () => {
  const src = read("app/chatgpt-auth.ts");
  assert.doesNotMatch(
    src,
    /getSessionUser\(\)\s*\)\s*\?\?\s*\(await getHeaderUser/,
    "S4: oai-authenticated-user-email is not a session on workers.dev",
  );
});

test("signup and signin require Turnstile (production invariant; this tree currently violates it)", () => {
  assert.match(read("app/api/auth/signup/route.ts"), /turnstile/i);
  assert.match(read("app/api/auth/signin/route.ts"), /turnstile/i);
});

test("quotes POST default does not silence exhaustiveness with `as never`", () => {
  const src = read("app/api/quotes/route.ts");
  assert.doesNotMatch(src, /never = action as never/);
});

test("application source has no Supabase client", () => {
  const src = read("app/chatgpt-auth.ts") + read("lib/session.ts") + read("db/schema.ts");
  assert.doesNotMatch(src, /@supabase/);
});
