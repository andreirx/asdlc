# T-018 — Pull mode: an agent picks a ready task

HLR: HLR-000
Depends on: T-006
Files: src/, process/, template/
Must not change: process/input/

HLR-000 §11: in pull mode an agent picks a ready task (dependencies accepted, inputs present), takes the lock in `status.md`, and works it; stale locks expire. Today the lock exists (LLR-007); nothing lists the ready tasks and the mode was never run.
