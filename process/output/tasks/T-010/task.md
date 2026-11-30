# T-010 — A task's candidate is the one its newest builder run recorded

HLR: HLR-000
Depends on: T-007
Files: src/
Must not change: process/input/

The owner's ruling on F-020: `process/input/human-2026-11-30-17-48.txt`. Today `gate` and `run-role` compute a task's current
candidate from the working tree, so a later task that changes the same files makes an earlier task's approved review
read as stale. Wanted: the current candidate of a task is the `Candidate` of its newest finished builder run
record. `gate` judges reviews and verifications against that one; `run-role` states that one to a reviewer or
verifier and writes it into their run record. When the working tree gives another candidate, `gate` and
`run-role` say so in one plain line (the tree moved on since the builder's run); it is not a finding. A task with
no builder run record keeps today's rule (the tree). Exit: a test where task B changes a file in task A's `Files`
after A's review — A's review still reads current in the gate, and the line about the moved tree is printed.
