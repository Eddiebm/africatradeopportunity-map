import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = join(fileURLToPath(new URL("../..", import.meta.url)));

test("this tree does not name the production Worker tradesafe-africa", () => {
  const wrangler = readFileSync(join(root, "wrangler.jsonc"), "utf8");
  assert.doesNotMatch(
    wrangler,
    /"name":\s*"tradesafe-africa"/,
    "laptop-snapshot must not wrangler-deploy onto the live Worker",
  );
});

test("this branch does not contain a GitHub deploy-on-main workflow", () => {
  assert.equal(
    existsSync(join(root, ".github/workflows/ci.yml")),
    false,
    "Do not copy origin/main's deploy job onto laptop-snapshot",
  );
});

test("constitution Cursor rules are present so agents cannot 'forget' the gate", () => {
  assert.equal(existsSync(join(root, ".cursor/rules/atlas-constitution.mdc")), true);
  assert.equal(existsSync(join(root, ".cursor/rules/atlas-security.mdc")), true);
  assert.equal(existsSync(join(root, ".cursor/rules/atlas-financial.mdc")), true);
  assert.equal(existsSync(join(root, "scripts/constitution-check.mjs")), true);
});
