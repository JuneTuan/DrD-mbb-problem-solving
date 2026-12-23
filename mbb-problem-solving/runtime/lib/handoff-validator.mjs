import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { validateContract } from "./schema-validator.mjs";
import { getHandoffContractFingerprints } from "./contract-fingerprints.mjs";
import { verifyPageContentGateReceipt } from "./page-content-gate.mjs";

function jsonPointer(parts) {
  return `/${parts.map((part) => String(part).replaceAll("~", "~0").replaceAll("/", "~1")).join("/")}`;
}

function sameValue(first, second) {
  return JSON.stringify(first) === JSON.stringify(second);
}

function sha256(buffer) {
  return crypto.createHash("sha256").update(buffer).digest("hex");
}

export class HandoffValidationError extends Error {
  constructor(issues) {
    const first = issues[0] || { path: "/", message: "handoff is invalid" };
    const suffix = issues.length > 1 ? ` (+${issues.length - 1} more)` : "";
    super(`HANDOFF_INVALID at ${first.path}: ${first.message}${suffix}`);
    this.name = "HandoffValidationError";
    this.code = "HANDOFF_INVALID";
    this.issues = issues;
  }
}

function addIssue(issues, parts, message) {
  issues.push({ path: jsonPointer(parts), message });
}

export async function validateMbbDeckHandoff(handoff, handoffPath) {
  await validateContract("mbb-deck-handoff-v1", handoff);
  await validateContract("deck-composition-v1", handoff.composition);
  const base = path.dirname(path.resolve(handoffPath));
  const issues = [];
  const warnings = [];
  const expectedFingerprints = await getHandoffContractFingerprints();
  let compatibilityStatus = "LEGACY_UNVERIFIED";
  const gatedHandoff = handoff.handoff_version === "1.2";
  if (gatedHandoff) {
    if (handoff.contract_versions.vf_page_contract !== "2.0") addIssue(issues, ["contract_versions", "vf_page_contract"], "handoff_version 1.2 requires VF Page Contract v2.0");
    if (handoff.contract_versions.page_content_gate !== "1.0") addIssue(issues, ["contract_versions", "page_content_gate"], "handoff_version 1.2 requires Page Content Gate v1.0");
    if (!handoff.compatibility) {
      addIssue(issues, ["compatibility"], "is required for handoff_version 1.2");
    } else {
      compatibilityStatus = "VERIFIED";
      if (handoff.compatibility.profile !== "mbb-cross-plugin-handoff-v2") addIssue(issues, ["compatibility", "profile"], "handoff_version 1.2 requires mbb-cross-plugin-handoff-v2");
      for (const [contract, expected] of Object.entries(expectedFingerprints)) {
        const supplied = handoff.compatibility.contract_fingerprints?.[contract];
        if (supplied !== expected) {
          compatibilityStatus = "MISMATCH";
          addIssue(issues, ["compatibility", "contract_fingerprints", contract], `does not match the local ${contract} contract fingerprint '${expected}'`);
        }
      }
    }
  } else {
    warnings.push(`handoff_version ${handoff.handoff_version} does not carry an executable Page Content Gate receipt; rebuild with MBB Problem Solving handoff v1.2`);
  }
  const seenPageIds = new Set();
  const seenContentPaths = new Set();
  const seenReceiptPaths = new Set();
  const compositionPages = handoff.composition.pages || [];
  const flattenedSections = (handoff.composition.sections || []).flatMap((section) => section.page_ids || []);

  if (compositionPages.length !== handoff.pages.length) addIssue(issues, ["composition", "pages"], "must have the same page count as handoff pages");
  if (!sameValue(flattenedSections, handoff.pages.map((page) => page.page_id))) addIssue(issues, ["composition", "sections"], "section page_ids must flatten to the exact handoff page order");
  if (handoff.handoff_scope === "partial-deck" && !(handoff.excluded_pages || []).length) addIssue(issues, ["excluded_pages"], "must list at least one excluded page for a partial-deck handoff");
  if (handoff.handoff_scope === "full-deck" && (handoff.excluded_pages || []).length) addIssue(issues, ["excluded_pages"], "must be empty for a full-deck handoff");

  const excludedIds = new Set();
  for (let index = 0; index < (handoff.excluded_pages || []).length; index += 1) {
    const excluded = handoff.excluded_pages[index];
    if (excludedIds.has(excluded.page_id)) addIssue(issues, ["excluded_pages", index, "page_id"], "must be unique");
    if (handoff.pages.some((page) => page.page_id === excluded.page_id)) addIssue(issues, ["excluded_pages", index, "page_id"], "must not also appear in handoff pages");
    excludedIds.add(excluded.page_id);
  }

  const resolvedPages = [];
  for (let index = 0; index < handoff.pages.length; index += 1) {
    const page = handoff.pages[index];
    const compositionPage = compositionPages[index];
    if (page.sequence !== index + 1) addIssue(issues, ["pages", index, "sequence"], `must equal ${index + 1}`);
    if (seenPageIds.has(page.page_id)) addIssue(issues, ["pages", index, "page_id"], "must be unique");
    seenPageIds.add(page.page_id);

    const contentPath = path.resolve(base, page.content_contract);
    if (seenContentPaths.has(contentPath)) addIssue(issues, ["pages", index, "content_contract"], "must not be reused by another page");
    seenContentPaths.add(contentPath);

    if (!compositionPage) {
      addIssue(issues, ["composition", "pages", index], "is missing");
    } else {
      for (const field of ["page_id", "section_id", "role", "transition", "narrative_job", "repetition_exception"]) {
        if (!sameValue(page[field], compositionPage[field])) addIssue(issues, ["pages", index, field], `must match composition.pages[${index}].${field}`);
      }
    }

    let raw;
    try {
      raw = await fs.readFile(contentPath);
    } catch (error) {
      addIssue(issues, ["pages", index, "content_contract"], `cannot be read: ${error.code || error.message}`);
      continue;
    }
    let content;
    try {
      content = JSON.parse(raw.toString("utf8"));
    } catch {
      addIssue(issues, ["pages", index, "content_contract"], "must contain valid JSON");
      continue;
    }
    const contentContract = handoff.contract_versions.vf_page_contract === "2.0" ? "vf-page-contract-v2" : "vf-page-contract-v1.1";
    try {
      await validateContract(contentContract, content);
    } catch (error) {
      addIssue(issues, ["pages", index, "content_contract"], error.message);
      continue;
    }
    if (content.page_id !== page.page_id) addIssue(issues, ["pages", index, "page_id"], `does not match content contract page_id '${content.page_id}'`);
    if (content.content_version !== page.content_version) addIssue(issues, ["pages", index, "content_version"], `does not match content contract version '${content.content_version}'`);
    if (page.content_version !== handoff.content_version) addIssue(issues, ["pages", index, "content_version"], `must match deck content_version '${handoff.content_version}'`);
    if (content.status !== page.status) addIssue(issues, ["pages", index, "status"], `does not match content contract status '${content.status}'`);
    if (content.page_role && content.page_role !== page.role) addIssue(issues, ["pages", index, "role"], `does not match content contract page_role '${content.page_role}'`);
    const actualHash = sha256(raw);
    if (actualHash !== page.content_sha256) addIssue(issues, ["pages", index, "content_sha256"], `does not match content contract hash '${actualHash}'`);

    let resolvedReceiptPath = null;
    let verifiedReceiptSha256 = null;
    let contentGateStatus = "LEGACY_UNVERIFIED";
    if (gatedHandoff) {
      if (!page.content_gate_receipt) {
        addIssue(issues, ["pages", index, "content_gate_receipt"], "is required for handoff_version 1.2");
      } else {
        resolvedReceiptPath = path.resolve(base, page.content_gate_receipt);
        if (seenReceiptPaths.has(resolvedReceiptPath)) addIssue(issues, ["pages", index, "content_gate_receipt"], "must not be reused by another page");
        seenReceiptPaths.add(resolvedReceiptPath);
        let receiptRaw;
        try {
          receiptRaw = await fs.readFile(resolvedReceiptPath);
          verifiedReceiptSha256 = sha256(receiptRaw);
          if (verifiedReceiptSha256 !== page.content_gate_receipt_sha256) addIssue(issues, ["pages", index, "content_gate_receipt_sha256"], `does not match gate receipt hash '${verifiedReceiptSha256}'`);
          const receipt = JSON.parse(receiptRaw.toString("utf8"));
          if (receipt.validator_plugin !== "mbb-problem-solving") addIssue(issues, ["pages", index, "content_gate_receipt"], "receipt must be issued by mbb-problem-solving");
          if (receipt.validator_plugin_version !== handoff.compatibility?.producer_plugin_version) addIssue(issues, ["pages", index, "content_gate_receipt"], "receipt validator version must match the handoff producer plugin version");
          if (receipt.mode !== "handoff") addIssue(issues, ["pages", index, "content_gate_receipt"], "receipt mode must be handoff");
          await verifyPageContentGateReceipt(content, receipt, { raw });
          contentGateStatus = "VERIFIED";
        } catch (error) {
          addIssue(issues, ["pages", index, "content_gate_receipt"], `cannot verify Page Content Gate receipt: ${error.code || error.message}`);
        }
      }
    }
    resolvedPages.push({
      ...page,
      resolved_content_contract: contentPath,
      verified_sha256: actualHash,
      resolved_content_gate_receipt: resolvedReceiptPath,
      verified_content_gate_receipt_sha256: verifiedReceiptSha256,
      content_gate_status: contentGateStatus,
    });
  }

  if (issues.length) throw new HandoffValidationError(issues);
  return {
    schema: "mbb-deck-handoff-v1/audit-result",
    status: "HANDOFF_VALID",
    handoff_id: handoff.handoff_id,
    handoff_version: handoff.handoff_version,
    contract_versions: handoff.contract_versions,
    source_plugin: handoff.source_plugin,
    target_plugin: handoff.target_plugin,
    project_id: handoff.project_id,
    deck_id: handoff.deck_id,
    content_version: handoff.content_version,
    handoff_scope: handoff.handoff_scope,
    excluded_pages: handoff.excluded_pages || [],
    page_count: resolvedPages.length,
    section_count: handoff.composition.sections.length,
    content_hashes_verified: true,
    page_content_gate_verified: gatedHandoff && resolvedPages.every((page) => page.content_gate_status === "VERIFIED"),
    contract_compatibility: {
      status: compatibilityStatus,
      profile: handoff.compatibility?.profile || null,
      producer_plugin_version: handoff.compatibility?.producer_plugin_version || null,
      expected_fingerprints: expectedFingerprints,
      supplied_fingerprints: handoff.compatibility?.contract_fingerprints || null,
    },
    warnings,
    composition: handoff.composition,
    pages: resolvedPages,
    design_queue: {
      schema: "mbb-style-design-queue-v1",
      handoff_id: handoff.handoff_id,
      deck_id: handoff.deck_id,
      content_version: handoff.content_version,
      contract_compatibility: compatibilityStatus,
      pages: resolvedPages.map((page) => ({
        page_id: page.page_id,
        sequence: page.sequence,
        section_id: page.section_id,
        role: page.role,
        transition: page.transition,
        narrative_job: page.narrative_job,
        content_contract: page.content_contract,
        resolved_content_contract: page.resolved_content_contract,
        content_sha256: page.verified_sha256,
        content_gate_receipt: page.content_gate_receipt || null,
        resolved_content_gate_receipt: page.resolved_content_gate_receipt,
        content_gate_status: page.content_gate_status,
        status: page.status,
        design_status: "PENDING",
      })),
    },
  };
}

export async function loadAndValidateMbbDeckHandoff(handoffPath) {
  const resolved = path.resolve(handoffPath);
  const handoff = JSON.parse(await fs.readFile(resolved, "utf8"));
  return { handoff, audit: await validateMbbDeckHandoff(handoff, resolved), path: resolved };
}
