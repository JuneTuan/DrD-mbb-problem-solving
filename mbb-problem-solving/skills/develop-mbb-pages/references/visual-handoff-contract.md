# VF Page Contract v2 and Page Content Gate v1

VF Page Contract v2 separates approved content and proof from visual implementation. The machine-readable authorities are:

- `../../../runtime/contracts/vf-page-contract-v2.schema.json`;
- `../../../runtime/contracts/page-content-gate-receipt-v1.schema.json`;
- `../../../runtime/registry/page-content-gate-policy-v1.json`.

MBB Problem Solving owns the content semantics and must emit a payload that passes both the structural schema and the executable Page Content Gate. MBB Style independently repeats that evaluation; it does not trust a handwritten `status: VF`.

## Ownership

MBB Problem Solving owns the exact message, explanatory copy, claims, evidence, calculations, units, comparison basis, qualifiers, sources, exhibit proof burden, management implication, content version, and approval record.

MBB Style owns Proof Router selection, page archetype, Exhibit Spec geometry, layout, hierarchy, Theme Pack, editable implementation, output formats, and visual QA. It may not repair missing claims, evidence, explanations, data, or approval metadata.

## Required proof model

Every substantive page uses stable IDs to make this chain executable:

`message → content_blocks → claims → evidence → sources`

Every quantitative claim additionally requires:

`quantitative claim → exhibit → required data → source → intended takeaway`

Each visible `content_block` requires an explanatory `body`, a management `implication`, `claim_ids`, and `evidence_ids`. A label-only block cannot pass.

## Compact contract shape

```yaml
contract_schema: vf-page-contract-v2
page_id:
content_version:
status: WIP | REVIEW | VF | LOCKED
page_role:
message_type: conclusion | administrative
message:
page_question:
proof_burden:
so_what:
analysis_trace:
  readiness: not_required | WIP | READY
  analysis_ids: []
  finding_ids: []
content_blocks:
  - block_id:
    heading:
    body:
    implication:
    claim_ids: []
    evidence_ids: []
claims:
  - claim_id:
    statement:
    claim_type: qualitative | quantitative | recommendation | implementation
    materiality: material | supporting
    evidence_ids: []
    exhibit_id:
    metric_definition:
    unit:
    period:
    scope:
    comparison_basis:
    calculation:
evidence:
  - evidence_id:
    evidence_type: fact | calculation | assumption | inference | hypothesis | expert-judgment
    description:
    source_ids: []
    limitations: []
exhibits:
  - exhibit_id:
    analytical_question:
    intended_takeaway:
    proof_intent:
    relationship:
    claim_ids: []
    required_data: []
    required_annotations: []
    source_ids: []
    data_status: illustrative | provided | verified
    limitations: []
evidence_gaps: []
sources: []
visual_handoff:
  proof_intent:
  relationship:
  data_status: none | illustrative | provided | verified
  comparison_basis:
  editability: native | editable-shapes | raster-ok
approval:
  decision: APPROVED
  approved_by:
  approved_at:
  approved_content_version:
```

Administrative cover and section-divider pages may omit analysis, claims, evidence, exhibits, and supporting blocks, but must declare `message_type: administrative` and `analysis_trace.readiness: not_required`.

## Gate modes

- `review`: validates that the exact page is complete enough for user judgment. It does not require an approval record and never makes a page VF.
- `handoff`: requires `VF` or `LOCKED`, an approval record matching `content_version`, no blocking evidence gaps, and all proof-chain checks to pass.

Run:

```bash
node scripts/validate_page_content.mjs \
  --page page.content.json \
  --mode review \
  --out page.review-gate.json
```

After explicit approval, record the approval and use `--mode handoff`. A PASS receipt binds the gate policy, exact content SHA-256, content version, status, checks, and issues. Any byte change invalidates the receipt.

## Data and change discipline

`metric` is display copy. Only `metric_value` and explicit data series, matrices, or coordinates may drive geometry. Never parse a formatted string into geometry.

Missing material data remains a blocking evidence gap. Record the data request, calculation, intended relationship, and hypothesis; do not create an apparently complete VF page.

A content change requires a new content version, approval, handoff-mode gate receipt, and handoff. A visual-only change preserves the frozen content version.
