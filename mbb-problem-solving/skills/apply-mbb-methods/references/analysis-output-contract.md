# Analysis Output Contract

Use this contract for persistent analysis records or compact chat outputs. Keep the detail proportional to the decision and evidence.

## Analysis record

```yaml
analysis_id:
scope_object:
objective_code:
primary_objective:
secondary_objective:
decision_question:
audience:
decision_use:
scope_and_time_horizon:
depth: quick_scan | standard | deep_dive
method_stack:
  - method:
    role: frame | structure | test | synthesize | mobilize
    question_addressed:
    input_evidence_ids: []
    steps_applied: []
    artifact:
    result:
findings:
  - finding_id:
    finding:
    claim_type: fact | assumption | inference | hypothesis
    evidence_ids: []
    confidence:
    so_what:
    implication:
    affected_page_ids: []
quantitative_analyses:
  - claim:
    method:
    metric_definition:
    formula_or_model:
    unit:
    time_period:
    comparison_basis:
    calculation_result:
    exhibit_spec:
synthesis:
recommendation_or_content_implication:
contradictions: []
evidence_gaps: []
disconfirming_tests: []
status: ANALYSIS_WIP | ANALYSIS_READY
```

## Page analysis trace

```yaml
page_id:
page_analysis_question:
analysis_objective:
analysis_ids: []
method_stack: []
method_artifacts: []
finding_ids: []
claim_to_finding_map: []
evidence_gaps: []
analysis_readiness: not_required | wip | ready
```

## Readiness rules

Use `ANALYSIS_READY` or page-level `ready` only when:

- the question and objective route are explicit;
- the method stack fits the analytical bottleneck and is proportionate;
- every named method has an actual application, artifact, and result;
- material findings trace to evidence or are clearly labelled as assumptions or hypotheses;
- quantitative conclusions expose definitions, calculations, comparisons, and exhibit logic;
- contradictions and disconfirming tests remain visible;
- the result is specific enough to drive content without substantive analysis being invented during drafting.

Keep the analysis WIP when evidence is missing, a method has only been named, a conclusion exceeds the fact base, or the result conflicts with the storyline without an explicit revision decision.
