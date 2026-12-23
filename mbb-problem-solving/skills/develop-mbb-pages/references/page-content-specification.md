# Page Content Specification

Use this reference after the storyline and relevant chapter logic are stable enough for page development, and whenever a page is being prepared for REVIEW or VF. The target is a decision-ready content pack, not a slide skeleton.

## 1. Page proof chain

Each substantive page must make this chain inspectable:

Action title → page question → applied analysis and findings → core message → supporting blocks → evidence or exhibit takeaway → management implication

The body must prove the action title. If evidence contradicts it, revise the title or escalate the storyline impact.

## 2. Required page content pack

Provide:

1. page_id, chapter, section, sequence, controlled deck role, transition, narrative job, content version, and status.
2. Conclusion-led action title and explicit proof burden.
3. Page question, purpose, and storyline role.
4. Analysis IDs, method stack, artifacts, finding IDs, and claim-to-finding mapping.
5. One specific core message.
6. Supporting blocks in one coherent organizing logic.
7. Evidence links and complete source records.
8. Exhibit intent, required relationships, annotations, and takeaway.
9. Management implication, dependencies, evidence gaps, and open issues.
10. Visual handoff constraints that preserve meaning without prematurely fixing layout.

Section, role, transition, and narrative job are content semantics. Decide them while developing the page and keep them stable through VF; MBB Style may diagnose the resulting deck rhythm but must not invent or silently revise them.

### Analysis-first rule

Every substantive page must inherit or complete an ANALYSIS_READY record from $apply-mbb-methods before becoming review_ready. Every named method must contribute an applied artifact or finding used by the page.

Do not create page copy by elaborating a title without analysis. Cover pages, agendas, section dividers, and administrative pages may record analysis_readiness: not_required.

### Supporting-block rule

Every visible subheading, pillar, step, theme, or item must include:

- what the item means in this context;
- the evidence, mechanism, or reasoning behind it;
- why it matters to the page conclusion or decision.

Do not use isolated labels, unexplained nouns, generic slogans, or repeated paraphrases of the subheading.

## 3. Quantitative evidence and chart analysis

Every material quantitative conclusion must map to an analytical exhibit. A standalone KPI tile, decorative number, or unsourced statistic is not analytical support.

For each quantitative exhibit, specify:

- analytical question and intended conclusion;
- metric definition, calculation logic, unit, population or scope, and period;
- baseline, target, benchmark, scenario, comparison, or denominator;
- required data fields and evidence IDs;
- relationship to show, such as trend, comparison, contribution, distribution, or driver;
- sorting, aggregation, annotations, and emphasis;
- concise takeaway tied to the action title;
- complete source line and limitations.

| Analytical job | Preferred proof forms |
| --- | --- |
| Compare categories or peers | Sorted bars, dot plot, variance table |
| Show change over time | Line, slope, indexed trend |
| Explain contribution or bridge | Waterfall, decomposition bars |
| Show mix or distribution | Stacked bars, histogram, box plot |
| Test relationship or drivers | Scatter, sensitivity table, valued driver tree |
| Explain economics | Unit-economics bridge, scenario table, value waterfall |
| Show progress against plan | Milestone trend, target-versus-actual table |
| Compare a multi-dimensional capability profile | Radar, only with a common defined scale |
| Prioritize across two dimensions | Portfolio matrix or bubble chart with explicit axes and size definition |
| Show intensity across two categorical dimensions | Heatmap with a defined scale and comparable cells |

Do not invent values. Do not choose donut, radar, bubble, or honeycomb for decorative variety. When data is missing, record the data request, calculation, intended relationship, and hypothesis; keep the page WIP.

## 4. Qualitative evidence

Use the proof form that best reveals the reasoning: attributable interview synthesis, process evidence, causal tree, option comparison, architecture, capability map, quote synthesis, or concise prose. Distinguish observed facts from interpretation and recommendations.

## 5. Message-quality test

The page message must:

- state a conclusion rather than a topic;
- be specific and contestable;
- answer the page question;
- match the strength of the evidence;
- be provable by the body;
- add a distinct step to the chapter argument;
- avoid combining two unrelated conclusions.

## 6. Review-ready test

Keep the page WIP if:

- analysis is missing, incomplete, or unmapped;
- a method is named but not applied;
- the action title exceeds the evidence;
- a subheading or item is only a label;
- a material claim lacks evidence, source, or hypothesis label;
- a quantitative conclusion lacks analytical exhibit intent;
- the exhibit lacks defined data, comparison, annotation, or takeaway;
- placeholders conceal unresolved content;
- content contradicts the storyline without an explicit revision decision;
- visual production would still need to invent substantive copy or logic.

## 7. Executable gate and state transition

The checklist above is implemented by Page Content Gate v1. The gate checks the VF Page Contract v2 structure and the cross-reference integrity among blocks, claims, evidence, sources, quantitative exhibits, evidence gaps, visual handoff, and approval metadata.

Run review mode before setting a page to REVIEW. After the user approves the exact bytes, add the approval record, set the approved version to VF, and run handoff mode. Do not copy a previous PASS receipt onto a revised file: the receipt contains the exact content SHA-256 and the downstream plugin independently repeats the evaluation.

Gate failures must return stable issue codes, JSON pointers, and required actions. Do not replace them with a generic quality score or silently weaken the claim to make the page pass.
