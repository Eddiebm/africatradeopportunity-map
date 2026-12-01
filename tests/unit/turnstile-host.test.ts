import assert from "node:assert/strict";
import test from "node:test";
import { turnstileHostnameOk } from "../../lib/turnstile-host.ts";

test("empty siteverify hostname is allowed after Cloudflare success", () => {
  const allow = new Set(["tradesafe-africa.eddiebm.workers.dev"]);
  assert.equal(turnstileHostnameOk("", allow), true);
});

test("returned hostname must be on the allowlist", () => {
  const allow = new Set(["tradesafe-africa.eddiebm.workers.dev"]);
  assert.equal(turnstileHostnameOk("tradesafe-africa.eddiebm.workers.dev", allow), true);
  assert.equal(turnstileHostnameOk("evil.example", allow), false);
});
