#!/usr/bin/env node
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { getHandoffContractFingerprints } from "../../../runtime/lib/contract-fingerprints.mjs";
import { validateMbbDeckHandoff } from "../../../runtime/lib/handoff-validator.mjs";
import { assertPageContentGate } from "../../../runtime/lib/page-content-gate.mjs";

async function loadPluginManifest(root) {
  for (const dir of [".qoder-plugin", ".codex-plugin"]) {
    try {
      return JSON.parse(await fs.readFile(path.join(root, dir, "plugin.json"), "utf8"));
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  }
  throw new Error("PLUGIN_MANIFEST_MISSING: no .qoder-plugin/plugin.json or .codex-plugin/plugin.json found");
}

const PLUGIN_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");

function parseArgs(argv) {
  const args = {};
  for (let index = 0; index < argv.length; index += 1) {
    if (!argv[index].startsWith("--")) continue;
    const key = argv[index].slice(2);
    args[key] = argv[index + 1] && !argv[index + 1].startsWith("--") ? argv[++index] : true;
  }
  return args;
}

function required(value, label) {
  if (value === undefined || value === null || value === "") throw new Error(`HANDOFF_DRAFT_INVALID: ${label} is required`);
  return value;
}

function portableRelative(from, target) {
  const value = path.relative(from, target) || path.basename(target);
  return value.split(path.sep).join("/");
}

function safeName(value) {
  return String(value || "page").replace(/[^a-zA-Z0-9._-]+/g, "-");
}

async function writeBundledContent(targetPath, raw) {
  await fs.mkdir(path.dirname(targetPath), { recursive: true });
  try {
    await fs.writeFile(targetPath, raw, { flag: "wx" });
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
    const existing = await fs.readFile(targetPath);
    if (!existing.equals(raw)) {
      throw new Error(`HANDOFF_OUTPUT_CONFLICT: bundled content already exists with different bytes at ${targetPath}`);
    }
  }
}

const args = parseArgs(process.argv.slice(2));
if (!args.draft) throw new Error("--draft <mbb-deck-handoff.draft.json> is required");
if (!args.out) throw new Error("--out <mbb-deck-handoff.json> is required");
const draftPath = path.resolve(args.draft);
const outPath = path.resolve(args.out);
const draftBase = path.dirname(draftPath);
const outBase = path.dirname(outPath);
const bundleContent = args["bundle-content"] === true;
const draft = JSON.parse(await fs.readFile(draftPath, "utf8"));
const pluginManifest = await loadPluginManifest(PLUGIN_ROOT);
const contractFingerprints = await getHandoffContractFingerprints();
required(draft.handoff_id, "/handoff_id");
required(draft.project_id, "/project_id");
required(draft.deck_id, "/deck_id");
required(draft.content_version, "/content_version");
required(draft.handoff_scope, "/handoff_scope");
required(draft.composition, "/composition");
if (!Array.isArray(draft.pages) || !draft.pages.length) throw new Error("HANDOFF_DRAFT_INVALID: /pages must contain at least one page");
if (!Array.isArray(draft.composition.pages) || draft.composition.pages.length !== draft.pages.length) throw new Error("HANDOFF_DRAFT_INVALID: /composition/pages must match draft page count");

const pages = [];
for (let index = 0; index < draft.pages.length; index += 1) {
  const draftPage = draft.pages[index];
  const compositionPage = draft.composition.pages[index];
  const sourcePath = path.resolve(draftBase, required(draftPage.content_contract, `/pages/${index}/content_contract`));
  const raw = await fs.readFile(sourcePath);
  const content = JSON.parse(raw.toString("utf8"));
  const receipt = await assertPageContentGate(content, {
    raw,
    mode: "handoff",
    validatorPluginVersion: pluginManifest.version,
    evaluatedAt: draft.created_at || content.approval?.approved_at || new Date().toISOString(),
  });
  const contentPath = bundleContent
    ? path.join(outBase, "vf", `${String(index + 1).padStart(3, "0")}-${safeName(content.page_id)}.content.json`)
    : sourcePath;
  const receiptPath = path.join(outBase, "gate", `${String(index + 1).padStart(3, "0")}-${safeName(content.page_id)}.gate-receipt.json`);
  const receiptRaw = Buffer.from(`${JSON.stringify(receipt, null, 2)}\n`);
  if (bundleContent) await writeBundledContent(contentPath, raw);
  await writeBundledContent(receiptPath, receiptRaw);
  pages.push({
    page_id: content.page_id,
    sequence: index + 1,
    content_contract: portableRelative(outBase, contentPath),
    content_sha256: crypto.createHash("sha256").update(raw).digest("hex"),
    content_gate_receipt: portableRelative(outBase, receiptPath),
    content_gate_receipt_sha256: crypto.createHash("sha256").update(receiptRaw).digest("hex"),
    content_version: content.content_version,
    status: content.status,
    ...(draftPage.chapter_id ? { chapter_id: draftPage.chapter_id } : {}),
    section_id: compositionPage.section_id,
    role: compositionPage.role,
    transition: compositionPage.transition,
    narrative_job: compositionPage.narrative_job,
    ...(draftPage.analysis_ids ? { analysis_ids: draftPage.analysis_ids } : {}),
    ...(draftPage.finding_ids ? { finding_ids: draftPage.finding_ids } : {}),
    ...(draftPage.dependencies ? { dependencies: draftPage.dependencies } : {}),
    ...(compositionPage.repetition_exception ? { repetition_exception: compositionPage.repetition_exception } : {}),
  });
}

const handoff = {
  handoff_schema: "mbb-deck-handoff-v1",
  handoff_version: "1.2",
  contract_versions: { vf_page_contract: "2.0", deck_composition: "1.0", page_content_gate: "1.0" },
  compatibility: {
    profile: "mbb-cross-plugin-handoff-v2",
    producer_plugin_version: pluginManifest.version,
    contract_fingerprints: contractFingerprints,
  },
  handoff_id: draft.handoff_id,
  source_plugin: "mbb-problem-solving",
  target_plugin: "mbb-style",
  project_id: draft.project_id,
  deck_id: draft.deck_id,
  content_version: draft.content_version,
  handoff_scope: draft.handoff_scope,
  created_at: draft.created_at || new Date().toISOString(),
  composition: draft.composition,
  pages,
  excluded_pages: draft.excluded_pages || [],
};

await fs.mkdir(outBase, { recursive: true });
const audit = await validateMbbDeckHandoff(handoff, outPath);
await fs.writeFile(outPath, JSON.stringify(handoff, null, 2));
if (args.audit) {
  const auditPath = path.resolve(args.audit);
  await fs.mkdir(path.dirname(auditPath), { recursive: true });
  await fs.writeFile(auditPath, JSON.stringify(audit, null, 2));
}
console.log(JSON.stringify({ status: audit.status, handoff: outPath, handoff_id: audit.handoff_id, page_count: audit.page_count, section_count: audit.section_count, content_hashes_verified: audit.content_hashes_verified, page_content_gate_verified: audit.page_content_gate_verified, contract_compatibility: audit.contract_compatibility, content_packaging: bundleContent ? "SELF_CONTAINED" : "REFERENCE_PATHS" }, null, 2));
