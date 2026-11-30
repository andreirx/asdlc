# T-008 — Unreadable keys that are still not reported: the gate's decisions, and orient's packs

HLR: HLR-000
Depends on: T-004
Files: src/
Must not change: process/input/
Tests: src/tools/gate.test.ts src/tools/orientation.test.ts src/tools/run-role.test.ts

The scope of T-004 is frozen after three reviews on one class (R-T-004-3). What is left of that class goes here.
1. Gate: a decision that names the task and has no readable `Rules` key is listed as `unknown` also when another,
   readable decision approves the merge; the acceptance result stays `pass` (R-T-004-3, `src/core/gate.ts` 359–362).
2. Orient: a record that a selector gathers by a key (`llrs`, `findings`, `design`, `summary`) and whose key cannot
   be read is reported under "Not resolved" (F-017).
Exit: a test for each, with the record present beside a readable one, in both orders.

## 2026-11-30 — disposition by the manager after R-T-008-1 (appended)

R-T-008-1: escalate with one scope decision; LLR-020 and LLR-021 pass. The decision is the manager's (a local,
reversible choice; no new boundary): the "Not resolved" notices of `orient` are also in the context that `run-role`
gives the role (the reviewer's option 2). Reason: this task exists so that a role sees a gap in its pack (F-017); a
headless role's pack is what `run-role` gives it, so a notice that only `orient` prints does not reach it there. One
revise round, limited to that: `run-role` adds the notices that `orient` already produces, all kinds alike, as lines
of text; the delivered files and their accounting do not change; a record that could not be read is still not
delivered. One test at the provider request, with a readable and an unreadable record in both orders.
