# MBB Deck Handoff Contract v1.2

Use this contract when a user-approved VF page set moves from MBB Problem Solving to MBB Style. The machine-readable schema is `../../../runtime/contracts/mbb-deck-handoff-v1.schema.json`; the executable validator is `../scripts/validate_mbb_style_handoff.mjs`.

## Purpose

The handoff freezes approved content and carries the deck-level meaning needed by MBB Style without requiring a second manual storyline map. It packages:

- project, deck, handoff, and content identities;
- explicit VF Page Contract, Page Content Gate, and Deck Composition Contract versions;
- the full Deck Composition Contract v1;
- exact page order;
- each page's section, role, transition, and narrative job;
- each approved VF Page Contract path, status, version, and SHA-256 hash;
- each PASS Page Content Gate receipt path and SHA-256 hash;
- optional analysis, finding, dependency, repetition-exception, and partial-scope metadata.
- producer plugin version and SHA-256 fingerprints for the shared VF Page, gate receipt, gate policy, Deck Composition, and Handoff contracts.

It does not carry Theme Pack, layout, density, Visual Config, Exhibit Spec, or rendering decisions.

## Approval and scope rules

- Export only `VF` or `LOCKED` pages. REVIEW prototypes continue through the explicit prototype path and are not valid handoff pages.
- New handoffs use `handoff_version: 1.2`, VF Page Contract `2.0`, Page Content Gate `1.0`, and `compatibility.profile: mbb-cross-plugin-handoff-v2`. Versions 1.0 and 1.1 are readable only as `LEGACY_UNVERIFIED`; the strict MBB Style pipeline rejects them unless legacy intake is explicitly authorized.
- Every handoff page requires a handoff-mode gate receipt with `decision: PASS`, `handoff_ready: true`, an approval record matching the page content version, and the exact content SHA-256.
- `full-deck` means the package represents the intended production sequence. `partial-deck` must list omitted pages and reasons in `excluded_pages`.
- Every page uses one `content_version`, unless the engagement first consolidates a new deck content version.
- Compute SHA-256 from the exact VF JSON file bytes. A later whitespace or content edit changes the hash and invalidates the handoff until the user-approved source is deliberately re-exported.
- The page list, composition page list, and flattened section page IDs must have the same IDs and order.

## Page metadata ownership

MBB Problem Solving owns:

- `section_id` and chapter connection;
- narrative `role`;
- `transition` from the preceding argument;
- `narrative_job`, explaining what the page contributes to the deck argument;
- any intentional repetition exception and its reason.

These fields must be decided during storyline, chapter, and page development. Do not wait for visual production to infer them.

## Build and validate

Create a draft containing deck identities, composition, content paths, and optional trace metadata. Do not manually calculate sequence, page identity, status, contract versions, composition fields, portable paths, or hashes. Build the final package:

```bash
node scripts/build_mbb_style_handoff.mjs \
  --draft mbb-deck-handoff.draft.json \
  --out mbb-deck-handoff.json \
  --audit mbb-deck-handoff.audit.json \
  --bundle-content
```

The builder runs Page Content Gate v1 in handoff mode, then derives page ID, order, content version, status, section, role, transition, narrative job, portable content and receipt paths, SHA-256 hashes, producer version, and current shared-contract fingerprints. `--bundle-content` copies the approved VF payloads byte-for-byte into `vf/`; PASS receipts are written to `gate/`. Existing files are reused only when their bytes match; a mismatch fails with `HANDOFF_OUTPUT_CONFLICT`. Omit the flag only when the package is intentionally tied to the source workspace. The builder validates before writing the final handoff.

For a later read-only recheck, run:

```bash
node scripts/validate_mbb_style_handoff.mjs \
  --handoff mbb-deck-handoff.json \
  --out mbb-deck-handoff.audit.json
```

The validator enforces the JSON Schema, Deck Composition Contract, VF Page Contract identity, content version, approval state, page role, page order, path uniqueness, content and receipt hashes, gate receipt replay, and contract-fingerprint compatibility. `PAGE_CONTENT_GATE_FAILED` identifies content that is incomplete or no longer matches its receipt. `CONTRACT_INVALID` identifies a structural defect. `HANDOFF_INVALID` identifies a cross-file, cross-page, or cross-plugin mismatch. All return the package upstream; none authorizes downstream repair.

## Minimal page entry

~~~json
{
  "page_id": "P-03",
  "sequence": 3,
  "content_contract": "vf/P-03.content.json",
  "content_sha256": "64-character-lowercase-sha256",
  "content_gate_receipt": "gate/P-03.gate-receipt.json",
  "content_gate_receipt_sha256": "64-character-lowercase-sha256",
  "content_version": "VF-2.0",
  "status": "VF",
  "chapter_id": "CH-02",
  "section_id": "DIAGNOSIS",
  "role": "evidence",
  "transition": "continue",
  "narrative_job": "Quantify which capability gaps prevent the proposed operating model."
}
~~~
