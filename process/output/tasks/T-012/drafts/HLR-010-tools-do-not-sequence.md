# HLR-010 — Tools do not sequence

The requirement. A tool launches one role or reports state. There is no orchestrator, daemon, queue or scheduler,
and no script that chains roles.

## Acceptance

Each tool, when run, either starts one role or prints state. No tool starts the next role after a role returns, and
no tool schedules one.

## Sources

HLR-000 §3 (no orchestrator, daemon, queue or scheduler; no script that chains roles); §6 invariant 5.
