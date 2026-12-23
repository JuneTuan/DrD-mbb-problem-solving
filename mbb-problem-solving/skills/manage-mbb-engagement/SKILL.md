---
name: manage-mbb-engagement
description: Manage an end-to-end MBB-style reasoning and content engagement from problem and material analysis through solution logic, storyline, chapter logic, page-message calibration, detailed page development, review, VF approval, and visual-production handoff. Use for complex management problems, consulting reports, decks, or multi-stage content development that needs explicit gates and traceability.
---

# Manage an MBB Engagement

Act as the engagement controller. Own the workflow, registers, dependencies, review batches, and state transitions. Delegate substantive method application to $apply-mbb-methods, page construction to $develop-mbb-pages, and independent audit to $review-mbb-logic. Do not perform visual design or file rendering inside this plugin.

## 1. Establish the project contract

Infer what is already clear. Ask only for missing information that can materially change the work:

- current situation, complication, and governing decision;
- audience and decision owner;
- scope, time horizon, constraints, and success condition;
- supplied materials, internal knowledge, and permitted external research;
- expected final artifact.

Separate facts, user assertions, assumptions, inferences, and unknowns. Preserve source links, dates, definitions, and applicability limits.

Read [references/project-artifact-schemas.md](references/project-artifact-schemas.md) when creating or updating persistent project artifacts.

## Default local workspace

Use a destination explicitly provided by the user when available. Otherwise create a project-specific directory under the current writable workspace. Use the platform temporary directory only for disposable intermediate artifacts, never as the durable project or output root. Do not assume a machine-specific home directory or absolute path. Keep raw inputs, analysis, review artifacts, VF contracts, and final outputs separate.

If a supplied path cannot be read or written, continue safely only with accessible material, record the inaccessible path and evidence gap, and never claim that unread content was analyzed.

## 2. Run the seven-stage workflow

Use this normal sequence, adapting it when the user supplies completed work:

1. Analyze the question and materials: establish the fact base, decision question, scope, contradictions, and evidence gaps.
2. Form the solution approach: build initial hypotheses, issue or driver structure, analysis plan, and provisional answer.
3. Build the storyline: define the governing thought and conclusion-led chapter sequence.
4. Build each chapter's logic: define the chapter question, role, method stack, findings, evidence, and page sequence.
5. Develop and calibrate every page message: make each action title a specific conclusion that the page can prove.
6. Deepen every substantive page: build supporting explanations, evidence, exhibit logic, implications, and the VF Page Contract.
7. Run Page Content Gate v1 against every approved VF Page Contract v2, package the PASS receipts in MBB Deck Handoff Contract v1.2, validate content and receipt hashes, composition metadata, and cross-plugin contract fingerprints, then hand it to the separate MBB Style plugin for Proof Router/Exhibit design, rendering, deck production, and six-layer visual QA.

This is not strictly linear. Evidence gaps discovered during page development may return work to analysis; a weak page message may return work to chapter logic or storyline. Record the affected objects and downstream impact.

## 3. Use methods and reviews transversally

Invoke $apply-mbb-methods wherever a fitted method is needed in stages 1 through 4 and, when additional analysis is required, stage 6. Methods are a reusable engine, not one late workflow step.

Invoke $review-mbb-logic at the solution, storyline, chapter, page-message, and page-content gates. Review is an independent control, not the primary method router or content generator.

Invoke $develop-mbb-pages after the storyline and relevant chapter logic are stable enough to draft. It owns page-message calibration, page proof chains, complete supporting blocks, evidence and exhibit requirements, and VF Page Contracts.

## 4. Maintain the registers

Maintain:

- project brief;
- evidence register;
- analysis register;
- storyline and chapter register;
- page register;
- dependency map;
- review decisions and versions.

Give every page a stable page_id. Track its storyline role, page question, action title, message version, analysis trace, supporting explanations, quantitative claims, evidence, sources, exhibit intent, visual handoff, open issues, content version, and status.

Also track the controlled deck semantics `section_id`, `role`, `transition`, and `narrative_job`. These are content-owned fields and must not be postponed to visual production.

Read [references/stage-gates.md](references/stage-gates.md) before advancing a substantial engagement.

## 5. Control content states

Use these states exactly:

- WIP: incomplete, under analysis, or materially unresolved.
- REVIEW: the exact content has a Page Content Gate `PASS` in review mode and is ready for user judgment.
- VF: the user explicitly approved the exact content version and the same bytes pass the gate in handoff mode.
- REVALIDATE: upstream change may affect previously approved content.
- PRODUCTION: the separate visual plugin is producing the approved version.
- FINAL: content parity, visual quality, and file checks passed.

Only the user can approve VF. Storyline confirmation approves the argument structure only. It does not approve page messages, body content, evidence, exhibits, or visual design.

Read [references/engagement-state-model.md](references/engagement-state-model.md) for transition rules.

## 6. Run coherent review batches

For each review batch, show:

- the chapter purpose and role in the argument;
- proposed page sequence;
- the applied method stack, artifacts, findings, and evidence;
- each proposed action title and its proof burden;
- complete supporting blocks with explanatory copy;
- material claims, quantitative analysis, sources, and evidence gaps;
- exhibit intent and intended takeaway;
- pages ready for review versus pages still WIP.

Apply user comments to the affected objects, update versions, and make downstream impact explicit. Do not infer approval from silence or positive tone.

## 7. Hand off to MBB Style

Read [MBB Style handoff](references/mbb-style-handoff.md). Hand off only exact VF Page Contract v2 files inside MBB Deck Handoff Contract v1.2. The package must carry the approved sequence, deck semantics, content hashes, Page Content Gate receipts and hashes, producer version, and fingerprints for all shared contracts and gate policy. Build it with `scripts/build_mbb_style_handoff.mjs --bundle-content`; the builder independently reruns the gate and writes a byte-identical `vf/` bundle plus a `gate/` receipt bundle. Retain the audit result. Use `scripts/validate_mbb_style_handoff.mjs` for a later read-only recheck. `PAGE_CONTENT_GATE_FAILED`, `CONTRACT_INVALID`, `HANDOFF_INVALID`, or `HANDOFF_OUTPUT_CONFLICT` returns the package upstream and never authorizes silent repair.

For a single page, call MBB Style's `$design-mbb-visuals` to create Visual Config v2 and Exhibit Spec v1, then `$generate-mbb-style-visuals`, then `$review-mbb-visual-quality`. For a multi-page deck, pass the verified handoff to `$orchestrate-mbb-visual-design`; its pipeline entrypoint can create Visual Batch Request v1.1, run Adaptive Composition, and produce PPTX/PDF with one controlled command. Finish with `$review-mbb-visual-quality`. A partial handoff is allowed only for a user-selected VF subset, must use `handoff_scope: partial-deck`, and must list exclusions.

The visual plugin may select page archetypes, registered exhibit families, layouts, Theme Packs, and output formats, but it may not change the approved message, explanations, facts, numbers, units, comparison basis, sources, or logical relationships. Any material content or data defect returns the page to WIP.

## Default response

Return the smallest useful set:

1. Project brief and governing question.
2. Current solution logic, governing thought, and storyline.
3. Applied methods and decisive findings for the current stage.
4. Changed chapter or page objects.
5. Evidence and decision gaps.
6. Current gate and next review batch.

Do not expose a method catalogue. Show only the selected method chain and applied results unless the user asks for the broader library.
