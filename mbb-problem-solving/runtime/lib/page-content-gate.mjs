import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { validateContract } from "./schema-validator.mjs";

const RUNTIME_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const POLICY_PATH = path.join(RUNTIME_ROOT, "registry", "page-content-gate-policy-v1.json");
let policyCache;

function sha256(value) {
  return crypto.createHash("sha256").update(value).digest("hex");
}

function pointer(parts) {
  if (!parts.length) return "/";
  return `/${parts.map((part) => String(part).replaceAll("~", "~0").replaceAll("/", "~1")).join("/")}`;
}

function asText(value) {
  return typeof value === "string" ? value.trim() : "";
}

function hasMinimumText(value, minimum) {
  return Array.from(asText(value)).length >= minimum;
}

function unique(values) {
  return new Set(values).size === values.length;
}

async function loadPolicy() {
  if (!policyCache) {
    const raw = await fs.readFile(POLICY_PATH);
    policyCache = { policy: JSON.parse(raw.toString("utf8")), sha256: sha256(raw) };
  }
  return policyCache;
}

export class PageContentGateError extends Error {
  constructor(receipt) {
    const first = receipt.issues[0] || { path: "/", message: "page content gate failed" };
    const suffix = receipt.issues.length > 1 ? ` (+${receipt.issues.length - 1} more)` : "";
    super(`PAGE_CONTENT_GATE_FAILED at ${first.path}: ${first.message}${suffix}`);
    this.name = "PageContentGateError";
    this.code = "PAGE_CONTENT_GATE_FAILED";
    this.receipt = receipt;
    this.issues = receipt.issues;
  }
}

export async function runPageContentGate(content, {
  raw,
  mode = "review",
  validatorPlugin = "mbb-problem-solving",
  validatorPluginVersion = "development",
  evaluatedAt = new Date().toISOString(),
} = {}) {
  if (!new Set(["review", "handoff"]).has(mode)) throw new Error(`unsupported page content gate mode '${mode}'`);
  const { policy, sha256: policySha256 } = await loadPolicy();
  const rawBytes = Buffer.isBuffer(raw) ? raw : Buffer.from(raw === undefined ? JSON.stringify(content, null, 2) : String(raw));
  const checks = {
    schema: true,
    approval: true,
    message: true,
    analysis: true,
    supporting_blocks: true,
    evidence: true,
    quantitative_exhibits: true,
    visual_handoff: true,
    sources: true,
    unresolved_gaps: true,
  };
  const issues = [];
  const warnings = [];
  const addIssue = (check, code, parts, message, requiredAction) => {
    checks[check] = false;
    issues.push({ code, path: pointer(parts), check, severity: "blocking", message, required_action: requiredAction });
  };

  try {
    await validateContract("vf-page-contract-v2", content);
  } catch (error) {
    checks.schema = false;
    for (const issue of error.issues || [{ path: "/", message: error.message }]) {
      issues.push({
        code: "VF_SCHEMA_INVALID",
        path: issue.path || "/",
        check: "schema",
        severity: "blocking",
        message: issue.message,
        required_action: "Complete VF Page Contract v2 and rerun the page content gate.",
      });
    }
  }

  if (checks.schema) {
    const administrative = policy.administrative_roles.includes(content.page_role);
    const mins = policy.minimum_text_length;
    const containsPlaceholder = (value) => policy.placeholder_patterns.some((pattern) => asText(value).toLowerCase().includes(pattern.toLowerCase()));
    const requireText = (check, code, parts, value, minimum, label) => {
      if (!hasMinimumText(value, minimum) || containsPlaceholder(value)) {
        addIssue(check, code, parts, `${label} must be substantive and cannot contain a placeholder`, `Write the exact ${label.toLowerCase()} supported by the page evidence.`);
      }
    };

    requireText("message", "MESSAGE_WEAK", ["message"], content.message, mins.message, "Page message");
    if (administrative) {
      if (content.message_type !== "administrative") addIssue("message", "MESSAGE_TYPE_INVALID", ["message_type"], "administrative pages must declare message_type administrative", "Set the administrative page type explicitly.");
    } else {
      if (content.message_type !== "conclusion") addIssue("message", "MESSAGE_NOT_CONCLUSION", ["message_type"], "substantive pages must declare a conclusion-led message", "Rewrite and classify the action title as a conclusion.");
      requireText("message", "PAGE_QUESTION_MISSING", ["page_question"], content.page_question, mins.page_question, "Page question");
      requireText("message", "PROOF_BURDEN_MISSING", ["proof_burden"], content.proof_burden, mins.proof_burden, "Proof burden");
      requireText("message", "SO_WHAT_MISSING", ["so_what"], content.so_what, mins.so_what, "Management implication");
    }

    if (administrative) {
      if (!new Set(["not_required", "READY"]).has(content.analysis_trace.readiness)) addIssue("analysis", "ANALYSIS_STATE_INVALID", ["analysis_trace", "readiness"], "administrative pages must use not_required or READY", "Correct the analysis readiness state.");
    } else {
      if (content.analysis_trace.readiness !== "READY") addIssue("analysis", "ANALYSIS_NOT_READY", ["analysis_trace", "readiness"], "substantive pages require an ANALYSIS_READY trace", "Return the page to analysis and complete the applied method artifact.");
      if (!content.analysis_trace.analysis_ids.length) addIssue("analysis", "ANALYSIS_TRACE_MISSING", ["analysis_trace", "analysis_ids"], "substantive pages require at least one analysis ID", "Map the page to an applied analysis record.");
      if (!content.analysis_trace.finding_ids.length) addIssue("analysis", "FINDING_TRACE_MISSING", ["analysis_trace", "finding_ids"], "substantive pages require at least one finding ID", "Map the page claims to decisive findings.");
    }

    const sourceIds = content.sources.map((source) => source.id);
    const evidenceIds = content.evidence.map((record) => record.evidence_id);
    const claimIds = content.claims.map((claim) => claim.claim_id);
    const exhibitIds = content.exhibits.map((exhibit) => exhibit.exhibit_id);
    const blockIds = content.content_blocks.map((block) => block.block_id);
    if (!unique(sourceIds)) addIssue("sources", "SOURCE_ID_DUPLICATE", ["sources"], "source IDs must be unique", "Assign a stable unique ID to each source.");
    if (!unique(evidenceIds)) addIssue("evidence", "EVIDENCE_ID_DUPLICATE", ["evidence"], "evidence IDs must be unique", "Assign a stable unique ID to each evidence record.");
    if (!unique(claimIds)) addIssue("evidence", "CLAIM_ID_DUPLICATE", ["claims"], "claim IDs must be unique", "Assign a stable unique ID to each claim.");
    if (!unique(exhibitIds)) addIssue("quantitative_exhibits", "EXHIBIT_ID_DUPLICATE", ["exhibits"], "exhibit IDs must be unique", "Assign a stable unique ID to each exhibit.");
    if (!unique(blockIds)) addIssue("supporting_blocks", "BLOCK_ID_DUPLICATE", ["content_blocks"], "content block IDs must be unique", "Assign a stable unique ID to each content block.");

    content.sources.forEach((source, index) => {
      if (containsPlaceholder(source.citation)) addIssue("sources", "SOURCE_PLACEHOLDER", ["sources", index, "citation"], "source citation cannot contain a placeholder", "Provide an exact source line or keep the page WIP.");
    });

    if (!administrative && !content.content_blocks.length) addIssue("supporting_blocks", "SUPPORTING_BLOCKS_MISSING", ["content_blocks"], "substantive pages require at least one complete supporting block", "Add the page's explanatory proof blocks.");
    content.content_blocks.forEach((block, index) => {
      requireText("supporting_blocks", "BLOCK_BODY_WEAK", ["content_blocks", index, "body"], block.body, mins.block_body, "Block explanation");
      requireText("supporting_blocks", "BLOCK_IMPLICATION_WEAK", ["content_blocks", index, "implication"], block.implication, mins.block_implication, "Block implication");
      if (!block.claim_ids.length) addIssue("supporting_blocks", "BLOCK_CLAIM_MISSING", ["content_blocks", index, "claim_ids"], "every visible content block must map to a claim", "Map the block to one or more page claims.");
      if (!block.evidence_ids.length) addIssue("supporting_blocks", "BLOCK_EVIDENCE_MISSING", ["content_blocks", index, "evidence_ids"], "every visible content block must map to evidence or explicit reasoning", "Add evidence IDs and the corresponding evidence records.");
      block.claim_ids.forEach((id) => {
        if (!claimIds.includes(id)) addIssue("supporting_blocks", "BLOCK_CLAIM_UNKNOWN", ["content_blocks", index, "claim_ids"], `unknown claim ID '${id}'`, "Reference a claim defined in the page contract.");
      });
      block.evidence_ids.forEach((id) => {
        if (!evidenceIds.includes(id)) addIssue("supporting_blocks", "BLOCK_EVIDENCE_UNKNOWN", ["content_blocks", index, "evidence_ids"], `unknown evidence ID '${id}'`, "Reference evidence defined in the page contract.");
      });
      if (typeof block.metric_value === "number") {
        const quantitativeClaim = block.claim_ids.map((id) => content.claims.find((claim) => claim.claim_id === id)).find((claim) => claim?.claim_type === "quantitative");
        if (!quantitativeClaim) addIssue("quantitative_exhibits", "METRIC_WITHOUT_QUANTITATIVE_CLAIM", ["content_blocks", index, "metric_value"], "numeric geometry must map to a quantitative claim", "Create a quantitative claim and analytical exhibit for this metric.");
      }
    });

    if (!administrative && !content.claims.length) addIssue("evidence", "CLAIMS_MISSING", ["claims"], "substantive pages require explicit claims", "Create claim records and map them to blocks and evidence.");
    content.claims.forEach((claim, index) => {
      requireText("evidence", "CLAIM_STATEMENT_WEAK", ["claims", index, "statement"], claim.statement, mins.claim_statement, "Claim statement");
      if (claim.materiality === "material" && !claim.evidence_ids.length) addIssue("evidence", "MATERIAL_CLAIM_UNSUPPORTED", ["claims", index, "evidence_ids"], "material claims require evidence", "Map the claim to evidence records or downgrade it to an explicit hypothesis while WIP.");
      claim.evidence_ids.forEach((id) => {
        if (!evidenceIds.includes(id)) addIssue("evidence", "CLAIM_EVIDENCE_UNKNOWN", ["claims", index, "evidence_ids"], `unknown evidence ID '${id}'`, "Reference evidence defined in the page contract.");
      });
      if (claim.claim_type === "quantitative") {
        for (const field of policy.quantitative_required_fields) {
          if (!hasMinimumText(claim[field], 1)) addIssue("quantitative_exhibits", "QUANTITATIVE_FIELD_MISSING", ["claims", index, field], `quantitative claim is missing ${field}`, `Define ${field} before the page can pass the gate.`);
        }
        const exhibit = content.exhibits.find((candidate) => candidate.exhibit_id === claim.exhibit_id);
        if (!exhibit) addIssue("quantitative_exhibits", "QUANTITATIVE_EXHIBIT_MISSING", ["claims", index, "exhibit_id"], "every quantitative conclusion must map to an analytical exhibit", "Create the exhibit specification and map it to this claim.");
        else if (!exhibit.claim_ids.includes(claim.claim_id)) addIssue("quantitative_exhibits", "EXHIBIT_CLAIM_BACKLINK_MISSING", ["exhibits", content.exhibits.indexOf(exhibit), "claim_ids"], "the analytical exhibit must map back to the quantitative claim", "Add the claim ID to the exhibit claim mapping.");
      }
    });

    content.evidence.forEach((record, index) => {
      requireText("evidence", "EVIDENCE_DESCRIPTION_WEAK", ["evidence", index, "description"], record.description, mins.evidence_description, "Evidence description");
      if (policy.source_required_evidence_types.includes(record.evidence_type) && !record.source_ids.length) addIssue("sources", "EVIDENCE_SOURCE_MISSING", ["evidence", index, "source_ids"], `${record.evidence_type} evidence requires at least one source`, "Add a complete source record or keep the claim WIP.");
      record.source_ids.forEach((id) => {
        if (!sourceIds.includes(id)) addIssue("sources", "EVIDENCE_SOURCE_UNKNOWN", ["evidence", index, "source_ids"], `unknown source ID '${id}'`, "Reference a source defined in the page contract.");
      });
    });

    content.exhibits.forEach((exhibit, index) => {
      requireText("quantitative_exhibits", "EXHIBIT_QUESTION_WEAK", ["exhibits", index, "analytical_question"], exhibit.analytical_question, mins.exhibit_question, "Exhibit analytical question");
      requireText("quantitative_exhibits", "EXHIBIT_TAKEAWAY_WEAK", ["exhibits", index, "intended_takeaway"], exhibit.intended_takeaway, mins.exhibit_takeaway, "Exhibit takeaway");
      if (!exhibit.claim_ids.length) addIssue("quantitative_exhibits", "EXHIBIT_CLAIMS_MISSING", ["exhibits", index, "claim_ids"], "an analytical exhibit must prove at least one page claim", "Map the exhibit to the claim or remove the decorative exhibit.");
      exhibit.claim_ids.forEach((id) => {
        if (!claimIds.includes(id)) addIssue("quantitative_exhibits", "EXHIBIT_CLAIM_UNKNOWN", ["exhibits", index, "claim_ids"], `unknown claim ID '${id}'`, "Reference a claim defined in the page contract.");
      });
      const carriesQuantitativeClaim = exhibit.claim_ids.some((id) => content.claims.find((claim) => claim.claim_id === id)?.claim_type === "quantitative");
      if (carriesQuantitativeClaim && !exhibit.required_data.length) addIssue("quantitative_exhibits", "EXHIBIT_DATA_MISSING", ["exhibits", index, "required_data"], "a quantitative exhibit must declare its required data fields", "List the exact fields, measures, dimensions, and calculations required.");
      if (new Set(["provided", "verified"]).has(exhibit.data_status) && !exhibit.source_ids.length) addIssue("sources", "EXHIBIT_SOURCE_MISSING", ["exhibits", index, "source_ids"], "provided or verified exhibit data requires a source", "Map the exhibit data to complete source records.");
      exhibit.source_ids.forEach((id) => {
        if (!sourceIds.includes(id)) addIssue("sources", "EXHIBIT_SOURCE_UNKNOWN", ["exhibits", index, "source_ids"], `unknown source ID '${id}'`, "Reference a source defined in the page contract.");
      });
    });

    if (!administrative && !asText(content.visual_handoff.relationship)) addIssue("visual_handoff", "VISUAL_RELATIONSHIP_MISSING", ["visual_handoff", "relationship"], "the page must state the relationship the exhibit needs to prove", "Define the analytical relationship rather than a decorative layout request.");
    const linkedExhibit = content.exhibits.find((exhibit) => exhibit.proof_intent === content.visual_handoff.proof_intent);
    if (!administrative && content.exhibits.length && !linkedExhibit) warnings.push("visual_handoff proof_intent does not match any exhibit proof_intent; confirm that the page-level proof route is intentional");

    content.evidence_gaps.forEach((gap, index) => {
      if (gap.blocking) addIssue("unresolved_gaps", "BLOCKING_EVIDENCE_GAP", ["evidence_gaps", index], gap.description, gap.required_action);
    });

    if (mode === "review") {
      if (content.status === "WIP") addIssue("approval", "REVIEW_STATE_NOT_READY", ["status"], "a WIP page cannot pass the review-ready gate", "Resolve the blocking content issues and set the exact page version to REVIEW.");
    } else {
      if (!policy.handoff_statuses.includes(content.status)) addIssue("approval", "VF_STATUS_REQUIRED", ["status"], "only VF or LOCKED pages can enter visual production", "Obtain explicit user approval for the exact content version.");
      if (!content.approval) {
        addIssue("approval", "APPROVAL_RECORD_MISSING", ["approval"], "VF handoff requires an explicit approval record", "Record who approved the exact version and when.");
      } else if (content.approval.approved_content_version !== content.content_version) {
        addIssue("approval", "APPROVAL_VERSION_MISMATCH", ["approval", "approved_content_version"], "approval does not match the current content version", "Reapprove the exact content version after substantive changes.");
      }
    }
  } else {
    for (const check of Object.keys(checks)) if (check !== "schema") checks[check] = false;
  }

  const decision = issues.length ? "FAIL" : "PASS";
  const receipt = {
    receipt_schema: "page-content-gate-receipt-v1",
    receipt_version: "1.0",
    gate_policy: policy.policy_id,
    gate_policy_sha256: policySha256,
    page_id: asText(content?.page_id) || "UNKNOWN",
    content_version: asText(content?.content_version) || "UNKNOWN",
    content_sha256: sha256(rawBytes),
    content_status: new Set(["WIP", "REVIEW", "VF", "LOCKED"]).has(content?.status) ? content.status : "UNKNOWN",
    mode,
    decision,
    handoff_ready: decision === "PASS" && mode === "handoff",
    evaluated_at: evaluatedAt,
    validator_plugin: validatorPlugin,
    validator_plugin_version: validatorPluginVersion,
    checks,
    issues,
    warnings,
  };
  await validateContract("page-content-gate-receipt-v1", receipt);
  return receipt;
}

export async function assertPageContentGate(content, options = {}) {
  const receipt = await runPageContentGate(content, options);
  if (receipt.decision !== "PASS") throw new PageContentGateError(receipt);
  return receipt;
}

export async function verifyPageContentGateReceipt(content, receipt, options = {}) {
  await validateContract("page-content-gate-receipt-v1", receipt);
  const rerun = await runPageContentGate(content, {
    ...options,
    mode: receipt.mode,
    evaluatedAt: receipt.evaluated_at,
    validatorPlugin: receipt.validator_plugin,
    validatorPluginVersion: receipt.validator_plugin_version,
  });
  const comparable = (value) => ({
    gate_policy: value.gate_policy,
    gate_policy_sha256: value.gate_policy_sha256,
    page_id: value.page_id,
    content_version: value.content_version,
    content_sha256: value.content_sha256,
    content_status: value.content_status,
    mode: value.mode,
    decision: value.decision,
    handoff_ready: value.handoff_ready,
    checks: value.checks,
    issues: value.issues,
  });
  if (JSON.stringify(comparable(rerun)) !== JSON.stringify(comparable(receipt))) {
    const failed = { ...rerun, decision: "FAIL", handoff_ready: false, issues: [...rerun.issues, { code: "GATE_RECEIPT_MISMATCH", path: "/", check: "schema", severity: "blocking", message: "gate receipt does not match an independent evaluation of the exact content bytes", required_action: "Regenerate the receipt from the approved VF Page Contract v2." }] };
    throw new PageContentGateError(failed);
  }
  if (receipt.decision !== "PASS" || !receipt.handoff_ready) throw new PageContentGateError(receipt);
  return receipt;
}

export async function getPageContentGatePolicyFingerprint() {
  return (await loadPolicy()).sha256;
}
