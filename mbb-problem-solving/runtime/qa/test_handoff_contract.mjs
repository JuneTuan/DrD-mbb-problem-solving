#!/usr/bin/env node
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { validateMbbDeckHandoff } from "../lib/handoff-validator.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const scratch = await fs.mkdtemp(path.join(os.tmpdir(), "mbb-handoff-builder-"));
const builtPath = path.join(scratch, "built-handoff.json");
const auditPath = path.join(scratch, "built-handoff.audit.json");
const builder = path.resolve(root, "..", "skills", "manage-mbb-engagement", "scripts", "build_mbb_style_handoff.mjs");
const draftPath = path.join(root, "fixtures", "mbb-deck-handoff.draft.example.json");
const build = spawnSync(process.execPath, [builder, "--draft", draftPath, "--out", builtPath, "--audit", auditPath, "--bundle-content"], { encoding: "utf8" });
assert.equal(build.status, 0, `${build.stdout}\n${build.stderr}`);
const built = JSON.parse(await fs.readFile(builtPath, "utf8"));
assert.equal(built.pages[0].role, built.composition.pages[0].role);
assert.match(built.pages[0].content_contract, /^vf\/001-AE-03-04\.content\.json$/u);
assert.deepEqual(
  await fs.readFile(path.resolve(scratch, built.pages[0].content_contract)),
  await fs.readFile(path.join(root, "fixtures", "content-agentic.json")),
);
assert.equal(built.handoff_version, "1.2");
assert.equal(built.contract_versions.vf_page_contract, "2.0");
assert.equal(built.contract_versions.page_content_gate, "1.0");
assert.equal(built.compatibility.profile, "mbb-cross-plugin-handoff-v2");
assert.match(built.pages[0].content_gate_receipt, /^gate\/001-AE-03-04\.gate-receipt\.json$/u);
assert.equal((JSON.parse(await fs.readFile(auditPath, "utf8"))).contract_compatibility.status, "VERIFIED");
assert.equal((JSON.parse(await fs.readFile(auditPath, "utf8"))).page_content_gate_verified, true);

const audit = await validateMbbDeckHandoff(built, builtPath);
assert.equal(audit.status, "HANDOFF_VALID");
assert.equal(audit.contract_compatibility.status, "VERIFIED");
assert.equal(audit.page_content_gate_verified, true);
assert.equal(audit.source_plugin, "mbb-problem-solving");
assert.equal(audit.target_plugin, "mbb-style");
assert.equal(audit.content_hashes_verified, true);
assert.equal(audit.pages[0].narrative_job, built.pages[0].narrative_job);

const legacy = JSON.parse(JSON.stringify(built));
legacy.handoff_version = "1.1";
legacy.contract_versions = { vf_page_contract: "1.1", deck_composition: "1.0" };
delete legacy.compatibility;
delete legacy.pages[0].content_gate_receipt;
delete legacy.pages[0].content_gate_receipt_sha256;
const legacyAudit = await validateMbbDeckHandoff(legacy, builtPath);
assert.equal(legacyAudit.contract_compatibility.status, "LEGACY_UNVERIFIED");
assert.equal(legacyAudit.page_content_gate_verified, false);

await assert.rejects(
  validateMbbDeckHandoff({ ...built, pages: [{ ...built.pages[0], role: "recommendation" }] }, builtPath),
  /HANDOFF_INVALID at \/pages\/0\/role/u,
);
await assert.rejects(
  validateMbbDeckHandoff({ ...built, pages: [{ ...built.pages[0], content_sha256: "f".repeat(64) }] }, builtPath),
  /HANDOFF_INVALID at \/pages\/0\/content_sha256/u,
);
await assert.rejects(
  validateMbbDeckHandoff({ ...built, handoff_scope: "partial-deck", excluded_pages: [] }, builtPath),
  /HANDOFF_INVALID at \/excluded_pages/u,
);
await assert.rejects(
  validateMbbDeckHandoff({
    ...built,
    compatibility: { ...built.compatibility, contract_fingerprints: { ...built.compatibility.contract_fingerprints, deck_composition: "f".repeat(64) } },
  }, builtPath),
  /HANDOFF_INVALID at \/compatibility\/contract_fingerprints\/deck_composition/u,
);
await assert.rejects(
  validateMbbDeckHandoff({ ...built, pages: [{ ...built.pages[0], content_gate_receipt_sha256: "f".repeat(64) }] }, builtPath),
  /HANDOFF_INVALID at \/pages\/0\/content_gate_receipt_sha256/u,
);

await fs.rm(scratch, { recursive: true, force: true });

console.log("MBB Problem Solving handoff tests passed: v1.2 fingerprints, Page Content Gate receipts, legacy detection, self-contained content bundling, VF identity, composition parity, partial scope, content hashes, and target routing are enforced.");
