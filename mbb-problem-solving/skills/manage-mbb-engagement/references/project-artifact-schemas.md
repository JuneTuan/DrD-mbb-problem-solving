# Project Artifact Schemas

Use these schemas in chat tables or persisted Markdown or YAML artifacts. Do not create files unless the user asks for durable artifacts or the engagement needs continuity.

## Project brief

~~~yaml
project_id:
project_name:
current_situation:
complication:
governing_question:
audience:
decision_owner:
scope:
time_horizon:
constraints: []
success_condition:
expected_artifacts: []
approved_sources: []
~~~

## Chapter record

~~~yaml
chapter_id:
chapter_question:
chapter_purpose:
storyline_role:
analysis_ids: []
method_stack: []
finding_ids: []
chapter_conclusion:
page_ids: []
dependencies: []
status: WIP
~~~

## Page register

~~~yaml
page_id:
chapter_id:
sequence:
section_id:
role: cover | section-divider | executive-answer | context | diagnosis | evidence | option | recommendation | operating-model | roadmap | implementation | risk | synthesis | appendix
transition: open | continue | pivot | synthesize | close
narrative_job:
repetition_exception:
  applies_to: []
  reason:
page_purpose:
page_question:
storyline_role:
action_title:
message_version:
proof_burden:
analysis_objective:
analysis_ids: []
method_stack: []
method_artifacts: []
finding_ids: []
claim_to_finding_map: []
analysis_readiness: not_required | wip | ready
core_message:
supporting_blocks:
  - subheading:
    explanation:
    implication:
    claim_type: quantitative | qualitative | recommendation | implementation
    evidence_ids: []
quantitative_claims:
  - claim:
    metric_definition:
    value_or_formula:
    unit:
    time_period:
    comparison_basis:
    evidence_ids: []
    exhibit_id:
evidence_ids: []
sources: []
exhibit_intent:
  exhibit_id:
  analytical_question:
  intended_takeaway:
  proof_intent:
  relationship:
  required_data: []
  required_annotations: []
  source_line:
visual_handoff:
  proof_intent:
  relationship:
  required_exhibit_family:
  data_status: none | illustrative | provided | verified
  comparison_basis:
  editability: native | editable-shapes | raster-ok
  layout_constraints: []
  theme_preference:
dependencies: []
evidence_gaps: []
open_issues: []
content_readiness: skeleton | developing | review_ready
content_version:
status: WIP
approved_by:
approved_at:
page_content_gate:
  mode: review | handoff
  decision: PASS | FAIL
  receipt_path:
  content_sha256:
production_version:
~~~

`section_id`, `role`, `transition`, and `narrative_job` are content-owned deck semantics, not visual styling. Populate them before VF so they can pass unchanged into MBB Deck Handoff Contract v1. `storyline_role` may preserve a richer engagement-specific description; `role` uses the controlled deck vocabulary required by the cross-plugin contract.

Use the detailed completion rules in ../../develop-mbb-pages/references/page-content-specification.md. A missing explanation, unresolved material claim, or missing analytical support keeps content_readiness below review_ready and status at WIP.

For every substantive page, analysis_readiness must be ready before content_readiness can become review_ready. Use the analysis contract in ../../apply-mbb-methods/references/analysis-output-contract.md.

## Analysis record

~~~yaml
analysis_id:
scope_object:
objective_code:
decision_question:
method_stack:
  - method:
    role:
    question_addressed:
    input_evidence_ids: []
    steps_applied: []
    artifact:
    result:
finding_ids: []
contradictions: []
evidence_gaps: []
disconfirming_tests: []
status: ANALYSIS_WIP | ANALYSIS_READY
~~~

## Evidence record

~~~yaml
evidence_id:
claim:
evidence_type: fact | assumption | inference | unknown
source:
source_date:
definition_and_scope:
confidence:
pages_supported: []
~~~

## Review decision

~~~yaml
review_id:
reviewed_object:
reviewed_version:
decision: revise | ready_for_review | VF | revalidate
comments: []
affected_objects: []
decided_by:
decided_at:
~~~

## MBB Deck handoff

Use [MBB Style handoff](mbb-style-handoff.md) for the machine-validated cross-plugin package. Do not restate the full page content in this envelope; reference the exact approved VF JSON and PASS Page Content Gate receipt, freeze both with SHA-256, and let the builder record the shared-contract and gate-policy fingerprints required by handoff v1.2.
