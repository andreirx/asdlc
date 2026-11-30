# T-008 — Unreadable keys that are still not reported: the gate's decisions, and orient's packs

HLR: HLR-000
Depends on: T-004
Files: src/
Must not change: process/input/

The scope of T-004 is frozen after three reviews on one class (R-T-004-3). What is left of that class goes here.
1. Gate: a decision that names the task and has no readable `Rules` key is listed as `unknown` also when another,
   readable decision approves the merge; the acceptance result stays `pass` (R-T-004-3, `src/core/gate.ts` 359–362).
2. Orient: a record that a selector gathers by a key (`llrs`, `findings`, `design`, `summary`) and whose key cannot
   be read is reported under "Not resolved" (F-017).
Exit: a test for each, with the record present beside a readable one, in both orders.
