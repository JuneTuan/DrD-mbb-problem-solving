# Engagement State Model

## Allowed transitions

| From | To | Condition |
| --- | --- | --- |
| WIP | REVIEW | Analysis is ready and Page Content Gate v1 returns PASS in review mode for the exact content. |
| REVIEW | WIP | The user requests changes or new evidence changes the content. |
| REVIEW | VF | The user explicitly approves the exact content version, the approval record is added, and handoff-mode gate validation returns PASS. |
| VF | REVALIDATE | An upstream conclusion, dependency, source fact, or scope changes. |
| REVALIDATE | REVIEW | Impacts are resolved and the revised version is ready for approval. |
| VF | PRODUCTION | MBB Style verifies MBB Deck Handoff v1.2, the exact content hash, gate receipt hash, gate policy fingerprint, and an independent gate replay. |
| PRODUCTION | VF | Only visual corrections remain and another production pass is needed. |
| PRODUCTION | WIP | Production reveals a material content or evidence defect. |
| PRODUCTION | FINAL | Content parity, visual quality, and file checks pass. |

## Approval rules

- Only the user can approve VF.
- Record approver, approval time, and exact approved content version.
- Storyline or chapter approval does not approve page messages or body content.
- Visual approval does not approve changed content.
- Do not silently update VF content during visual production.
- A substantive page without ready analysis, applied artifacts, and claim-to-finding mapping cannot enter REVIEW.
- A material quantitative conclusion without analytical exhibit intent cannot enter REVIEW.

## Dependency rule

When an upstream object changes, inspect its dependency graph. Move every materially affected VF or PRODUCTION page to REVALIDATE. Leave unaffected pages unchanged and explain the impact boundary.

## Cross-plugin rule

MBB Problem Solving owns content states through VF and remains the source of truth for approved meaning. It also owns section, controlled page role, transition, narrative job, page order, content hashes, and Page Content Gate receipts frozen in MBB Deck Handoff Contract v1.2. MBB Style owns Visual Config, production versions, and visual QA, but independently replays the content gate before accepting production. A visual-only change does not create a new content version; any change in meaning or a frozen VF file requires a new approval, gate receipt, and validated handoff.
