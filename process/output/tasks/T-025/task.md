# T-025 — impact: the reviewer's impact set, and the gate checks the review against it

HLR: HLR-000
Depends on: T-023
Files: src/
Must not change: process/input/
Tests: src/core/impact.test.ts src/tools/gate.test.ts src/tools/impact-pack.test.ts src/tools/impact.test.ts

Cut from T-006. HLR-000 §12: for a change, `impact` gives the union of dependency reach, trace links, failure modes of touched modules, related findings and lexmap hints, facts and hints separated, written where the reviewer's pack reads it. The gate reports a review record that skips an impact-set item (planted defect). Exit: the reviewer's pack of a task holds its impact set; the gate's `impact set` check is evaluated.

## 2026-12-01 — the manager: disposition of F-032

1. The thirteen accepted tasks whose reviews had no impact set: left reported by the gate. DEC-012 covers their
   acceptance and T-034 comes back to them. No waivers, no gate change.
2. The impact file's keys (`Candidate`, `Items`): the manager added the row to PROCESS.md §2 in both copies.
3. The lexmap hints are one item of the impact set (LLR-043), not one per row. Taken as recommended.

## 2026-12-01 — the manager: disposition of V-req-T-025-2

REQ-1 and REQ-2 are closed. Two new findings, both taken: REQ-3, an empty change has no changed-file or
touched-module item, and the other item rules apply unchanged (LLR-041); REQ-4, when the gate knows that the impact
file the review saw is not the current one, the check reads `unknown`, never `pass` (LLR-045, the verifier's
recommended option). Scope frozen for the requirements: the next verification confirms these two and gives its
result; a further point becomes a finding with its own task.

## 2026-12-01 — the manager: the design after challenge and rebuttal

C-T-025-1 agrees with D-1, D-2, D-5, D-6, D-7 and challenges D-3 and D-4; B-T-025-1 concedes both with the corrected
options: impact's two diff calls do not detect renames, as a stated part of the call, with the other callers
unchanged; the text of each test that was read is kept and handed to `core/impact`, and an unreadable test stays
distinct from a test that names no requirement. The builder implements DDD-002 with these corrections and appends
them to DDD-002 as a dated entry. The human approval of the design is not asked now (DEC-012).

## 2026-12-01 — the manager: disposition of F-033

B-T-025-1 also proposed (CH-2) that the hints index leaves out the records `run-role` rewrites:
`process/output/tasks/*/runs/` and `process/output/tasks/*/status.md`. The manager's earlier entry did not mention it.
Taken: a reviewer's own run records must not move the impact set it is given. The builder corrects LLR-043 and the
code in the next round, together with what the review asks.

## 2026-12-01 — the manager: disposition of R-T-025-1

Seven required changes, each reproduced or shown in the source by the reviewer, each inside LLR-041 to LLR-045 or a
rule that already holds (no write under `process/input/`, no import cycle). All seven taken whole: (1) duplicate or
damaged item numbers give `unknown`, and a range is tested against the actual ids; (2) an unreadable finding, status
or impact file is reported as unreadable, never treated as absent; (3) the impact write and its reads stay inside
their authorized paths, links resolved first; (4) F-033 as already disposed; (5) a missing `Files` stays missing
through the judging call, and nothing is written when the next-run lock is held; (6) the shared prose-token check
moves to `core/record.ts` so that `core/gate` and `core/impact` do not import each other; (7) standard output is the
impact file's bytes. First cycle. Nothing beyond these seven.

## 2026-12-01 — the manager: disposition of R-T-025-2

Change 1 (a reviewer is not launched when the impact set could not be refreshed; otherwise the old set is delivered
and the gate cannot see that it is stale): taken whole. It is the failure this task exists to prevent.
Changes 2 and 3 (link-resolved exclusion checks on five more read paths; refuse a hard-linked destination): not taken
in this task. They need a link deliberately placed in the repository; they are one class across all tools, and are
filed as F-034 for one task that corrects the class in one place. The link checks already made in this task stay.
From change 2 one line is taken because it is not about links: an impact file that the gate cannot read is `unknown`,
never absent — only when the candidate does not already do that.
Second cycle. Scope frozen: the next review confirms change 1 and that line and gives its result.
