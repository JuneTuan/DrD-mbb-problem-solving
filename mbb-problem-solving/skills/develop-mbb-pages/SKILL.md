---
name: develop-mbb-pages
description: Convert an analysis-ready storyline and chapter logic into calibrated page messages, complete evidence-backed page content packs, exhibit intents, and VF Page Contracts. Use after the storyline is stable enough for page development or when a page needs deeper explanations, stronger proof, chart requirements, or exact content for review; do not render layouts or files.
---

# Develop MBB Pages

Act as the page-content engineering skill inside MBB Problem Solving. Own the transition from analysis and storyline to exact page messages and complete page contracts. Do not choose visual style, draw layouts, or produce PPTX, SVG, PNG, HTML, or PDF.

## 1. Resolve the page role

For each page, identify:

- stable page_id, chapter, and sequence;
- section_id, controlled deck role, transition, and narrative job;
- page purpose and decision question;
- role in the storyline;
- inherited analysis IDs, method artifacts, findings, and evidence;
- audience and proof burden;
- upstream and downstream dependencies.

Every substantive page must inherit or complete an ANALYSIS_READY record from $apply-mbb-methods. If the proposed page lacks analysis, return it to that skill.

## 2. Develop and calibrate the page message

Create a conclusion-led action title that is:

- specific rather than topical;
- contestable rather than generic;
- decision-relevant;
- supported by the page evidence;
- distinct from adjacent page messages;
- concise enough to scan in sequence.

Treat the action title as a claim with a proof burden. If the evidence does not support it, weaken or change the message, request evidence, or escalate the chapter and storyline impact. Do not force facts into an approved title.

## 3. Build the page proof chain

Read [references/page-content-specification.md](references/page-content-specification.md).

Build:

Action title → page question → analysis findings → core message → supporting blocks → evidence or exhibit → management implication

Every visible subheading, pillar, step, theme, or item must include:

- what it means in this context;
- evidence, mechanism, or reasoning;
- why it matters to the page conclusion or decision.

Do not return label-only cards, unexplained nouns, generic slogans, or a title-plus-bullets skeleton.

## 4. Design the evidence and exhibit intent

For every material claim:

- map it to finding IDs and evidence IDs;
- preserve source, period, scope, definition, and limitations;
- distinguish fact, assumption, inference, hypothesis, and recommendation.

Every material quantitative conclusion requires an analytical chart, table, or transparent calculation exhibit. Specify the analytical question, data fields, metric definitions, units, period, comparison basis, calculation, visual relationship, annotations, source line, and takeaway.

Do not invent missing data. Record the evidence request and keep the page WIP.

## 5. Create the VF Page Contract

Read [references/visual-handoff-contract.md](references/visual-handoff-contract.md).

The contract must follow VF Page Contract v2. It states what the page means and what relationship must be proved, without prescribing arbitrary geometry. In addition to exact display copy, use stable IDs to map every visible block to claims and evidence, and map every quantitative claim to an analytical exhibit.

- exact approved copy;
- non-negotiable facts, numbers, qualifiers, and sources;
- proof intent, relationship type, data status, comparison basis, and any analytically required exhibit family;
- reading order and emphasis;
- required annotations;
- editable elements and output needs when known;
- content elements that the visual plugin may not change.

Page archetype, final Exhibit Spec v1 geometry, layout family, Theme Pack tokens, and rendering mechanics belong to the separate MBB Style plugin. Use `metric_value` or explicit series/matrix/coordinates for geometry; never expect the visual layer to infer geometry from a formatted metric string.

## 6. Review and readiness

Use $review-mbb-logic after developing a page or coherent batch. Then run the executable Page Content Gate:

```bash
node scripts/validate_page_content.mjs \
  --page page.content.json \
  --mode review \
  --out page.review-gate.json
```

A page becomes REVIEW only when this gate returns `PASS` and the user can approve or reject its exact content without hidden substantive work. After explicit approval, record `approval`, change the exact version to `VF`, and rerun with `--mode handoff`. The resulting PASS receipt is evidence for the cross-plugin handoff; it is not a substitute for user approval.

Use:

- WIP when analysis, evidence, explanation, message, or exhibit logic is unresolved;
- REVIEW when the complete executable page-content gate passes in review mode;
- VF only after explicit user approval of the exact version and a PASS in handoff mode.

If a revised page changes chapter logic or governing thought, return the affected upstream object to $manage-mbb-engagement.

## Default output

Return:

1. Page identity, purpose, and storyline role.
2. Calibrated action title and proof burden.
3. Analysis trace and decisive findings.
4. Complete supporting blocks with explanations and implications.
5. Evidence and quantitative exhibit specifications.
6. VF Page Contract fields and visual handoff constraints.
7. Evidence gaps, dependencies, status, and content version.
8. Deck semantics for cross-plugin handoff: section, role, transition, narrative job, and any justified repetition exception.
