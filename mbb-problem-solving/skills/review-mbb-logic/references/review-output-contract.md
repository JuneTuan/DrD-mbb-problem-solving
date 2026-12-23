# Review Output Contract

Use the compact version unless the object is complex.

## Compact review

~~~markdown
Review object: [object and version]
Mode: AUDIT / REVISE
Review lenses: [relevant lenses]

| Severity | Finding | Why it matters | Exact correction |
| --- | --- | --- | --- |

### Revised content
[Only in REVISE mode]

### Evidence and dependency impact
- Evidence gap or required test
- Upstream or downstream object affected

Readiness: WIP / READY_FOR_USER_REVIEW
~~~

## Readiness rule

Use READY_FOR_USER_REVIEW only when:

- no critical issue remains;
- major issues are corrected or visible for user judgment;
- the applied method stack is appropriate and every named method has an artifact or result;
- material claims are supported or clearly labelled;
- page messages are specific, contestable, and provable;
- every supporting item has explanatory copy;
- every material quantitative conclusion has an analytical exhibit specification and takeaway;
- dependencies are known;
- the object can be approved or rejected without hidden substantive work.

Never output VF as the readiness decision.
