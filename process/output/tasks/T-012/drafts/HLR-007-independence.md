# HLR-007 — Independence of review and verification

The requirement. A reviewer or verifier receives the diff, the requirements and the test report. It never receives
the builder's transcript or reasoning. This applies to the reviewer, the trace verifier, the coverage verifier and
the challenger.

The author and the reviewer of a task differ as the task's level requires (the Review row of the table in HLR-006).
`independence` checks this from `process/input/assignments.md` and the run records.

## Acceptance

The pack that `orient` prints for a reviewer, a verifier or the challenger holds no transcript of the builder. For
a task whose builder and reviewer do not differ as its level requires, `independence` says so. The planted case
that shows the gate reports a self-review is listed in HLR-011.

## Sources

HLR-000 §6 invariant 6; §7 (the "Never sees" entries for the builder's transcript or reasoning); §12
(`independence`).
