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

test("verified build runs the constitution gate locally (no deploy job)", () => {
  const buildSh = readFileSync(join(root, "scripts/build-verified.sh"), "utf8");
  const pkg = readFileSync(join(root, "package.json"), "utf8");
  assert.match(buildSh, /constitution-check/, "ATLAS-DEP-003: build-verified.sh must run the gate");
  assert.doesNotMatch(buildSh, /wrangler deploy/, "build-verified must not deploy");
  assert.match(pkg, /constitution-check/, "package.json must mention the gate");
  assert.equal(existsSync(join(root, "tests/unit/session.test.ts")), true, "ATLAS-TEST-001: thin unit adapter present");
});

test("constitution Cursor rules are present so agents cannot 'forget' the gate", () => {
  assert.equal(existsSync(join(root, ".cursor/rules/atlas-constitution.mdc")), true);
  assert.equal(existsSync(join(root, ".cursor/rules/atlas-security.mdc")), true);
  assert.equal(existsSync(join(root, ".cursor/rules/atlas-financial.mdc")), true);
  assert.equal(existsSync(join(root, ".cursor/rules/atlas-knowledge.mdc")), true);
  assert.equal(existsSync(join(root, ".cursor/rules/atlas-cross-view.mdc")), true);
  assert.equal(existsSync(join(root, ".cursor/rules/atlas-evaluation.mdc")), true);
  assert.equal(existsSync(join(root, "scripts/constitution-check.mjs")), true);
  assert.equal(existsSync(join(root, "docs/atlas/FORENSIC_AUDIT.md")), true);
  assert.equal(existsSync(join(root, "docs/atlas/LESSON_TRANSFER_MATRIX.md")), true);
});
