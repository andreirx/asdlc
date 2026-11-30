# T-010 — A task's candidate is the one its newest builder run recorded

HLR: HLR-000
Depends on: T-007
Files: src/
Tests: src/tools/current-candidate.test.ts
Must not change: process/input/

The owner's ruling on F-020: `process/input/human-2026-11-30-17-48.txt`. Today `gate` and `run-role` compute a task's current
candidate from the working tree, so a later task that changes the same files makes an earlier task's approved review
read as stale. Wanted: the current candidate of a task is the `Candidate` of its newest finished builder run
record. `gate` judges reviews and verifications against that one; `run-role` states that one to a reviewer or
verifier and writes it into their run record. When the working tree gives another candidate, `gate` and
`run-role` say so in one plain line (the tree moved on since the builder's run); it is not a finding. A task with
no builder run record keeps today's rule (the tree). Exit: a test where task B changes a file in task A's `Files`
after A's review — A's review still reads current in the gate, and the line about the moved tree is printed.

## 2026-11-30 — the level of this task, by the owner (appended by the manager)

R-T-010-1 asked whether the owner's level-B statement applies here. The owner ruled
(`process/input/decisions/DEC-002-asdlc-level.md`, `process/input/human-2026-11-30-18-16.txt`): asdlc is level B; until T-006
delivers the level-B tools its tasks, this one among them, run at level C with the owner's merge gate kept; T-006
re-verifies the tools at level B. No design note, requirements verification or coverage is asked of T-010.
