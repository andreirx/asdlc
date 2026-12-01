# T-027 — trace at levels B and A

HLR: HLR-000
Depends on: T-005
Files: src/
Must not change: process/input/

Cut from T-006. HLR-000 §10 and §12: at B the trace goes from HLR to LLR to code to test; at A in both directions; anything unlinked is listed as derived. The gate reports a test with no requirement that is not flagged as derived (planted defect). Exit: `asdlc trace` at B on a task of this repository shows the four-step links and the derived items.

## 2026-12-01 — the manager: the design after challenge and rebuttal

C-T-027-1 agrees with five decisions and challenges D-2, D-3 and D-5. B-T-027-1 concedes D-2 and D-3 with the
corrected options (unreadable LLR records and listing failures are kept in the facts before the filter by task;
`textNamesId` is applied directly to the id set). It rebuts D-5 with evidence: the requirement names LLR-011's link
for the step from LLR to test, and the challenger's option would give `trace:<LLR>` findings on accepted T-024 and
T-025 for tests that do name their LLR (`describe('LLR-040: …'`), because `textNamesId` rejects an id followed by `:`.
The manager takes the rebuttal: at B and A the step from LLR to test is LLR-011's link, computed once and used for
the row and for the findings; the other steps use `textNamesId`; D-5 gets the rebutter's sentence that says so and
names the known difference. `textNamesId` is not changed in this task. Design approval is not asked now (DEC-012).
