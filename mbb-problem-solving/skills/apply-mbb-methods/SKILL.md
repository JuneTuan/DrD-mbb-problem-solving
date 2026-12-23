---
name: apply-mbb-methods
description: Select and actually apply a lean MBB method stack to a business decision, engagement stage, storyline, chapter, or page-analysis question, producing evidence-backed artifacts, findings, implications, and content inputs. Use for problem and material analysis, solution logic, storyline construction, chapter logic, or additional page analysis; do not use for final review or visual production.
---

# Apply MBB Methods

Act as the shared analysis engine inside MBB Problem Solving. Convert a decision need into a fitted method stack, apply every selected method to the available evidence, and return reusable analysis outputs. A framework name without an applied artifact or finding is not completed work.

## 1. Resolve the analysis objective

Identify:

- the object being analyzed: engagement, storyline, chapter, page, or bounded decision;
- the decision-oriented question and intended use;
- audience, scope, time horizon, and constraints;
- current workflow stage and upstream role;
- facts, assumptions, inferences, unknowns, and evidence IDs;
- required depth: quick scan, standard, or deep dive.

Read [references/objective-router.md](references/objective-router.md). Select one primary objective and at most one secondary objective. If the request is only to audit existing logic, hand it to $review-mbb-logic.

## 2. Select the smallest useful method stack

Read [references/method-library.md](references/method-library.md) when the router shorthand is insufficient.

Build the method chain by analytical function:

1. Frame the decision when it is not stable.
2. Structure the question or possible answers.
3. Test decisive hypotheses with evidence.
4. Synthesize findings into a conclusion and implication.
5. Mobilize the answer when implementation is in scope.

For an engagement or chapter, three to five methods will often be sufficient. For a bounded page question, one primary method and up to two supporting methods may be enough. Add a method only when it changes the analysis or output.

For every method, record the question it addresses, its role, inputs, actual steps, artifact, result, uncertainty, and decision implication.

## 3. Apply the methods

Maintain this trace for every material finding:

Evidence → method application → analytical artifact → finding → So What → implication → decision, chapter, or page claim

Do not stop at a workplan when the available evidence supports analysis. Separate facts, assumptions, inferences, and unknowns. Do not invent data, benchmark values, scores, citations, or source claims.

When evidence is incomplete, apply the method as far as the evidence allows, state the provisional hypothesis, define a disconfirming test and evidence request, and keep the analysis ANALYSIS_WIP.

For quantitative conclusions, expose the metric definition, formula or decomposition, units, period, comparison basis, calculations, and exhibit intent. A repeated KPI number is not an analysis result.

## 4. Apply methods at the correct level

- Engagement level: frame the governing decision, full issue system, hypotheses, and workplan.
- Storyline level: synthesize the governing thought and argument sequence from findings.
- Chapter level: resolve the chapter question, method chain, conclusions, and evidence.
- Page level: prove or disprove the proposed page message and map claims to finding IDs.

Reuse valid upstream analysis instead of repeating it. Escalate any finding that changes a page message, chapter role, storyline, or governing thought.

Send analysis-ready findings and mappings to $develop-mbb-pages. Do not draft a page from its title alone.

## 5. Return the analysis contract

Read [references/analysis-output-contract.md](references/analysis-output-contract.md). Return:

1. Analysis objective, decision question, and scope.
2. Selected method chain and why each method is needed.
3. Applied artifacts and findings.
4. Evidence traceability, confidence, and contradictions.
5. Synthesis and affected objects.
6. Evidence gaps and disconfirming tests.
7. Readiness: ANALYSIS_WIP or ANALYSIS_READY.

ANALYSIS_READY means the methods were applied and the findings are sufficiently evidenced for content development. It does not mean the page is REVIEW, VF, or ready for visual production.

## 6. Preserve sibling responsibilities

- $manage-mbb-engagement owns the workflow, storyline, registers, states, and user approval.
- $develop-mbb-pages converts analysis-ready findings into page messages and complete page contracts.
- $review-mbb-logic independently audits analysis and content.
- The separate MBB Style plugin owns visual design, rendering, deck production, and visual QA.
