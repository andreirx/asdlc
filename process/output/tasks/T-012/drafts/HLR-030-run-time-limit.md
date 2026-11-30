# HLR-030 — A run's time limit is a point to check progress, not a kill

The requirement. Role timeouts are parameters. Their current provisional values are 20 and 120 minutes in the
brief; the owner has set 30 minutes in `process/input/assignments.md`.

When a builder has not finished at its time limit, it is not killed outright. Progress is checked, and the decision
is taken then: increase the timeout, or treat the run as blocked.

The watchdog is kept.

## Acceptance

A builder run that passes its time limit is still running after it. Its progress can be read at that point, and the
session that checks it can extend the time or stop the run.

## Sources

HLR-000 §9 (role timeouts are parameters listed in `PROCESS.md`; 20 and 120 minutes). `human-2026-11-30-17-44.txt`
(the 30-minute timeout in assignments does not mean we kill the builder outright; we check progress and decide).
`human-2026-11-30-17-48.txt` (keep the watchdog).
