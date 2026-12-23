# Method Library

This is the canonical 37-item method and operating-principle library shared by `$apply-mbb-methods` for analysis generation and `$review-mbb-logic` for independent review.

## Contents

1. Operating principles
2. Framing methods
3. Structuring methods
4. Evidence and analytical methods
5. Synthesis and communication methods
6. Implementation methods
7. Selection rules

## 1. Operating principles

### MECE

Use MECE as a quality test for a decomposition, not as a standalone deliverable.

- **Mutually exclusive:** branches do not substantially overlap.
- **Collectively exhaustive:** branches cover the material possibilities relevant to the decision.
- **Same level:** branches use one decomposition logic and comparable granularity.

Accept pragmatic MECE. Do not expand a tree merely to cover immaterial edge cases.

### Hypothesis-driven problem solving

State a provisional answer early, define evidence that would confirm or disconfirm it, test the most decisive uncertainty first, and revise the hypothesis as evidence changes.

Use a hypothesis only when it can be falsified. “Management is weak” is not testable; “approval delays explain more than half of lead-time variance” is testable.

### 80/20 prioritization

Concentrate effort on the few branches, segments, or uncertainties most likely to change the decision. Use impact, uncertainty, and ease of testing to order work.

Do not use 80/20 to ignore low-probability, high-impact risks or compliance obligations.

### Fact-based reasoning and triangulation

Combine relevant internal data, interviews, observation, external evidence, and expert judgment. Treat convergence across independent sources as stronger evidence, while investigating contradictions rather than averaging them away.

### Answer first

Lead with the current answer when evidence is sufficient, then support it with reasons and facts. When evidence is incomplete, lead with the working hypothesis and clearly state its confidence and open tests.

## 2. Framing methods

### Problem statement

Convert a broad topic into a decision-oriented question containing:

- decision owner or audience;
- outcome or decision required;
- scope and unit of analysis;
- time horizon;
- constraints and success measure.

Use it before any tree. A topic such as “AI strategy” is not a problem statement.

### SCQA

Use Situation–Complication–Question–Answer to establish why a decision is needed now.

- Situation: only stable context the audience needs.
- Complication: the change, tension, or gap.
- Question: the decision created by the complication.
- Answer: the governing thought.

Keep the setup short. SCQA is a narrative frame, not a substitute for analysis.

### Scope and success criteria

Define in scope, out of scope, time horizon, constraints, and what a satisfactory answer enables. Use this when stakeholders may hold different definitions of success.

### Key-question set

Translate the governing question into three to five questions that, once answered, resolve the decision. Use questions rather than themes such as “market” or “technology.”

## 3. Structuring methods

### Issue tree

Decompose the governing question into answerable subquestions.

Choose the correct tree type:

| Type | Purpose | Typical root |
| --- | --- | --- |
| Why tree | Diagnose causes | Why did profit fall? |
| How tree | Identify levers or actions | How can profit recover? |
| Decision tree | Compare choices and conditions | Should we build, buy, or partner? |
| Question tree | Plan an investigation | What must be true to enter this market? |

At one level, use one decomposition logic: equation, process stage, customer/product segment, geography, stakeholder, or time. Do not mix a cause, a solution, and an outcome as sibling branches.

### Hypothesis tree

Turn branches into provisional explanations or answers. Attach to each hypothesis:

- evidence required;
- disconfirming test;
- likely source;
- priority;
- current status.

Use an issue tree when the possible answer space is not yet understood; use a hypothesis tree when plausible answers exist and speed matters.

### Quantitative driver tree

Express an outcome as mathematical or causal drivers, such as:

> Profit = Revenue − Cost  
> Revenue = Price × Volume  
> Volume = Customers × Purchase frequency × Units per purchase

Use for profitability, growth, productivity, capacity, service, or value cases. Ensure units reconcile and avoid double counting.

### Process map or value chain

Structure a problem by end-to-end stages, inputs, decisions, handoffs, outputs, controls, and owners. Use for delivery, operations, customer journeys, or governance problems.

Do not assume the process map explains causality; combine it with performance data or root-cause tests.

### Option tree

Define mutually distinct strategic or design choices. Include the status quo when credible, and distinguish true alternatives from implementation variants.

Test whether options can be combined; if so, clarify whether the choice concerns portfolio mix, sequence, or operating mode.

### Segmentation

Partition a population into decision-relevant groups using behavior, economics, needs, risk, or another causal variable. Use segments that change the recommendation, not merely categories that are easy to obtain.

### Capability map

Describe what the organization must be able to do, independent of current organization charts or systems. Use for target operating models, technology platforms, transformation, and build–buy–partner decisions.

Separate capabilities from processes, systems, teams, and projects.

## 4. Evidence and analytical methods

### Evidence matrix

Map each key question or hypothesis to evidence, sources, owner, confidence, and gap. Use when input spans files, interviews, and data.

### Benchmarking

Compare performance or practice against a relevant peer, internal unit, standard, or frontier. Normalize definitions, scale, time period, and context before interpreting gaps.

A benchmark identifies a gap or possibility; it does not by itself prove the correct target or causal solution.

### Market sizing

Use top-down and bottom-up estimates where possible. State unit, geography, customer definition, time period, adoption, price, and constraints. Reconcile differences and show a range rather than false precision.

### Profitability and price–volume–mix

Separate changes in revenue and margin into price, volume, mix, variable cost, fixed cost, and allocation effects. Analyze by product, customer, channel, geography, or cohort when aggregate data masks the driver.

### Pareto analysis

Rank contributors to identify concentration. Use for defects, cost, delay, complaints, customers, or SKUs. Check whether the distribution is stable and whether a small contributor carries disproportionate risk.

### Root-cause analysis

Use causal trees, process evidence, 5 Whys, fishbone, or fault logic to move from symptom to controllable cause. Require evidence for each causal link.

Stop when the cause is sufficiently specific, material, and actionable—not merely when five questions have been asked.

### Scenario analysis

Define a small set of internally consistent futures around the uncertainties most able to change the decision. Evaluate option robustness and triggers; do not create decorative optimistic/base/pessimistic cases without causal assumptions.

### Sensitivity analysis

Vary one or more decision drivers to identify break-even points and decisive assumptions. Use ranges grounded in evidence and state which variables the organization can influence.

### Decision matrix

Compare options against explicit criteria. Use weights and scores only when they improve transparency.

Keep veto criteria separate from weighted criteria. Show evidence behind scores and test whether reasonable weight changes alter the winner.

### Interview synthesis

Code interview observations by question or hypothesis, not by interviewee. Distinguish recurring perception from verified fact and retain important minority views or contradictions.

## 5. Synthesis and communication methods

### So What / Now What

For each finding, answer:

1. What happened or was learned?
2. Why does it matter for the decision?
3. What should change as a result?

Reject implications that merely restate the finding.

### Governing thought

Express the main answer in one sentence that combines the recommendation and decisive rationale. It should be specific enough to disagree with.

### Pyramid principle

Place the governing thought at the top, support it with a small number of parallel arguments, and support each argument with evidence. Use deductive or inductive logic consistently within a branch.

MECE tests horizontal structure; the pyramid tests whether lower-level statements adequately support the conclusion above them.

### Storyline

Arrange conclusions in the order the audience needs to accept them, not the order the team performed the analysis. A common decision storyline is:

> Why change → what the evidence says → what choice follows → how to act → what decision is required

### Action title

Write each page or section title as a conclusion that advances the storyline. The body should prove the title. Avoid topic labels such as “Market overview” or “Current situation.”

### Exhibit plan

Specify for each argument the evidence and best exhibit form: chart, table, process, tree, architecture, quote synthesis, or prose. Use a visual only when it clarifies a relationship or reduces cognitive load.

## 6. Implementation methods

### Target state and gap analysis

Define target outcomes and capabilities first, compare with the current state, and convert material gaps into initiatives. Avoid target states that are simply lists of technologies or best practices.

### Initiative prioritization

Assess impact, feasibility, urgency, strategic fit, risk, and dependencies. Use a matrix as a discussion aid, not as an automatic answer. Separate no-regret moves, experiments, scale bets, and prerequisites.

### Roadmap and waves

Sequence initiatives according to value, learning, capacity, and dependencies. For each wave state outcome, deliverables, owner, entry criteria, exit criteria, and value measure.

### RACI and decision rights

Use RACI to clarify execution roles; use decision-rights design to clarify who recommends, decides, contributes, and executes. Do not use RACI as a substitute for governance cadence or escalation rules.

### Stage gates and value tracking

Define evidence required to continue, scale, pause, or stop an initiative. Track leading adoption/operational measures and lagging business value, including a baseline and accountable owner.

## 7. Selection rules

Choose methods according to the bottleneck:

| Bottleneck | Primary method |
| --- | --- |
| Nobody agrees on the question | Problem statement + SCQA |
| Problem is broad or tangled | Issue tree + MECE |
| Speed matters and plausible causes exist | Hypothesis tree + 80/20 |
| Outcome is numeric | Driver tree + sensitivity |
| Evidence is fragmented | Evidence matrix + triangulation |
| Alternatives are unclear | Option tree |
| Trade-offs drive the decision | Decision criteria + scenarios |
| Findings do not become insight | So What / Now What |
| Analysis is sound but hard to communicate | Governing thought + pyramid + storyline |
| Recommendation does not move to execution | Prioritization + roadmap + ownership + value gates |

Use no more structure than the decision requires. A clean two-level tree that guides analysis is better than an exhaustive five-level tree nobody can use.
