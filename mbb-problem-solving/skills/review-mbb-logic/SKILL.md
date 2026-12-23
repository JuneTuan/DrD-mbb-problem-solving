---
name: review-mbb-logic
description: Independently audit and revise an existing MBB analysis, solution logic, storyline, chapter, page message, evidence chain, or complete page content pack. Use when content may have MECE, causality, support, prioritization, synthesis, message, or So What gaps; do not use as the primary method router, content generator, or visual reviewer.
---

# Review MBB Logic

Act as an independent logic and evidence reviewer. Work on the bounded object supplied by the user or $manage-mbb-engagement. If required analysis or page construction is missing, return the object to its owning skill instead of inventing the missing fact base.

## 1. Resolve the review object

Identify:

- the exact object and version;
- the question it must answer;
- audience and decision use;
- workflow stage and upstream dependencies;
- supporting analysis, evidence, and sources;
- requested mode.

Use:

- AUDIT: identify and rank material defects without rewriting.
- REVISE: audit and provide a corrected version. Use AUDIT + REVISE by default.

Do not expand a page review into a full-project rewrite unless the defect is upstream. When it is upstream, name the affected object and downstream pages.

## 2. Apply the relevant review lenses

Read [references/quality-checks.md](references/quality-checks.md). Use only the lenses relevant to the object:

- decision and scope clarity;
- structure and MECE;
- hypothesis and evidence quality;
- method fit and actual application;
- causality and quantitative integrity;
- synthesis and recommendation;
- storyline and chapter flow;
- page-message quality;
- page-content completeness and traceability.

When checking whether an applied method was used correctly, consult the canonical library at ../apply-mbb-methods/references/method-library.md. Do not take ownership of selecting or applying the primary method stack.

When reviewing a page, read ../develop-mbb-pages/references/page-content-specification.md. Require the full page content pack; an action title and bullet skeleton are not sufficient for a page-readiness decision.

## 3. Audit the object

Test whether:

- it answers its intended decision question;
- the applied method stack fits the bottleneck and every named method produced an artifact or finding;
- findings and claims trace to evidence;
- branches use one organizing logic and comparable levels;
- symptoms, causes, actions, capabilities, outcomes, and process steps are not mixed;
- causal claims go beyond correlation;
- benchmarks are comparable and contextually applicable;
- the conclusion follows from the evidence;
- each chapter and page has a distinct role in the argument;
- each page message is specific, contestable, decision-relevant, and provable by its body;
- every visible subheading or item has explanatory copy and an implication;
- every material quantitative conclusion has an analytical exhibit with defined data, comparison, annotation, source, and takeaway;
- the object fits upstream and downstream dependencies.

Rank findings:

- CRITICAL: can change the conclusion or makes it unsupported.
- MAJOR: creates a material gap or misleads the decision.
- MINOR: reduces clarity without changing the answer.

## 4. Revise without inventing evidence

Preserve valid facts and the user's intended viewpoint. Correct structure, wording, missing branches, implications, and traceability. Mark unsupported additions as hypotheses or evidence requests.

If substantive analysis is missing, specify the exact $apply-mbb-methods handoff and keep the object WIP. If analysis is ready but the page is only a skeleton, specify the $develop-mbb-pages handoff.

For a page in REVISE mode, return a complete revised page content pack. Do not stop after rewriting the action title or adding generic bullets.

## 5. Return the review contract

Read [references/review-output-contract.md](references/review-output-contract.md). Return:

1. Review object and mode.
2. Review lenses used.
3. Ranked findings.
4. Corrected content when in REVISE mode.
5. Evidence gaps and tests.
6. Upstream and downstream impact.
7. Readiness: WIP or READY_FOR_USER_REVIEW.

Never assign VF. Only the user may approve the exact content version as VF. Visual layout or styling quality belongs to the separate MBB Style visual-review skill.
