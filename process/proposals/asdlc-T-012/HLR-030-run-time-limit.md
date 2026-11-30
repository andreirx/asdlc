# HLR-030 — A run's time limit is a point to check progress, not a kill

The requirement. A role run has a time limit. The limits are parameters: one for an ordinary run, and a longer one
for a task with long proofs. The current provisional value of the longer one is 120 minutes.

Passing the time limit does not by itself kill the builder. At the limit, progress is checked and a decision is
taken: increase the timeout, or treat the run as blocked.

The watchdog is kept.

## Acceptance

When a builder run passes its time limit, the passing of the limit alone does not end the run. From then on, a
session can see that the run is past its limit, can read its progress, and can let it go on with more time or stop
it.

## Sources

HLR-000 §9 (role timeouts are parameters; 120 minutes). `process/input/assignments.md` (a limit per run, and 120
minutes for tasks with long proofs). `human-2026-11-30-17-44.txt` (the timeout in assignments does not mean we kill the builder outright;
we check progress and decide whether to increase the timeout or whether it was blocked).
`human-2026-11-30-17-48.txt` (keep the watchdog).
