#!/usr/bin/env node
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { assertPageContentGate, runPageContentGate, verifyPageContentGateReceipt } from "../lib/page-content-gate.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pagePath = path.join(root, "fixtures", "content-agentic.json");
const raw = await fs.readFile(pagePath);
const content = JSON.parse(raw.toString("utf8"));
const clone = (value) => JSON.parse(JSON.stringify(value));

const handoffReceipt = await assertPageContentGate(content, { raw, mode: "handoff", validatorPluginVersion: "test" });
assert.equal(handoffReceipt.decision, "PASS");
assert.equal(handoffReceipt.handoff_ready, true);
assert.ok(Object.values(handoffReceipt.checks).every(Boolean));
await verifyPageContentGateReceipt(content, handoffReceipt, { raw });

const reviewPage = { ...clone(content), status: "REVIEW" };
delete reviewPage.approval;
const reviewReceipt = await runPageContentGate(reviewPage, { mode: "review", validatorPluginVersion: "test" });
assert.equal(reviewReceipt.decision, "PASS");
assert.equal(reviewReceipt.handoff_ready, false);

const headingOnly = {
  contract_schema: "vf-page-contract-v2",
  page_id: "WEAK-1",
  content_version: "VF-2.0",
  status: "VF",
  page_role: "evidence",
  message_type: "conclusion",
  message: "这是一个没有证据支撑的页面结论",
  page_question: "为什么需要改变？",
  proof_burden: "需要证明改变的必要性。",
  so_what: "管理层需要采取行动。",
  analysis_trace: { readiness: "READY", analysis_ids: ["A1"], finding_ids: ["F1"] },
  content_blocks: [{ block_id: "B1", heading: "只有标题" }],
  claims: [], evidence: [], exhibits: [], evidence_gaps: [], sources: [],
  visual_handoff: { proof_intent: "answer", relationship: "answer", data_status: "none", comparison_basis: "not-applicable", editability: "editable-shapes" },
  approval: { decision: "APPROVED", approved_by: "tester", approved_at: "2026-08-26", approved_content_version: "VF-2.0" }
};
const headingOnlyReceipt = await runPageContentGate(headingOnly, { mode: "handoff", validatorPluginVersion: "test" });
assert.equal(headingOnlyReceipt.decision, "FAIL");
assert.equal(headingOnlyReceipt.checks.schema, false);

const missingExhibit = clone(content);
missingExhibit.claims[0].exhibit_id = "UNKNOWN";
const missingExhibitReceipt = await runPageContentGate(missingExhibit, { mode: "handoff", validatorPluginVersion: "test" });
assert.equal(missingExhibitReceipt.decision, "FAIL");
assert.ok(missingExhibitReceipt.issues.some((issue) => issue.code === "QUANTITATIVE_EXHIBIT_MISSING"));

const labelOnly = clone(content);
labelOnly.content_blocks[0].body = "待补充";
const labelOnlyReceipt = await runPageContentGate(labelOnly, { mode: "handoff", validatorPluginVersion: "test" });
assert.equal(labelOnlyReceipt.decision, "FAIL");
assert.ok(labelOnlyReceipt.issues.some((issue) => issue.code === "BLOCK_BODY_WEAK"));

const gapPage = clone(content);
gapPage.evidence_gaps.push({ gap_id: "G1", description: "核心基准数据尚未获得", blocking: true, required_action: "取得数据后重新验证" });
const gapReceipt = await runPageContentGate(gapPage, { mode: "handoff", validatorPluginVersion: "test" });
assert.equal(gapReceipt.decision, "FAIL");
assert.ok(gapReceipt.issues.some((issue) => issue.code === "BLOCKING_EVIDENCE_GAP"));

await assert.rejects(
  verifyPageContentGateReceipt({ ...clone(content), message: `${content.message}。` }, handoffReceipt),
  (error) => error.code === "PAGE_CONTENT_GATE_FAILED" && error.issues.some((issue) => issue.code === "GATE_RECEIPT_MISMATCH"),
);

console.log("Page Content Gate tests passed: weak schema, label-only blocks, unsupported quantitative claims, blocking evidence gaps, approval state, content hash, and receipt replay are enforced.");
