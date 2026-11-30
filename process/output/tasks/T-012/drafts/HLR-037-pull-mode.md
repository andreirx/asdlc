# HLR-037 — Pull mode: an agent picks a ready task

The requirement. In pull mode an agent picks a ready task (its dependencies are accepted and its inputs are
present), takes the lock in the task's `status.md`, and works it, with the same transitions as in directed mode
(HLR-022). Stale locks expire. The lock expiry is a parameter listed in `PROCESS.md`; its current provisional value
is 3 hours. A race of two agents for one lock is not a realistic case and needs no handling.

## Acceptance

A ready task that an agent picked shows the lock in its `status.md`. A lock that its agent left behind does not
hold the task for ever: once it is stale, the task can be picked again.

## Sources

HLR-000 §5 (`status.md`: the lock); §9 (lock expiry is a parameter, 3 hours); §11 (the two modes use the same
transitions; "Pull"). `human-2026-11-30-15-40.txt` (the lock race is not realistic).
