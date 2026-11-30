# HLR-010 — Tools do not sequence

The requirement. A tool launches one role or reports state. There is no orchestrator, daemon, queue or scheduler,
and no script that chains roles. The step from one role to the next is taken by a session (HLR-023), not by a tool.

## Acceptance

Each tool, when run, either starts exactly one role or prints state, and then ends. No tool starts a second role
after a role returns, and nothing keeps running after a tool ends.

## Sources

HLR-000 §3 (no orchestrator, daemon, queue or scheduler; no script that chains roles); §6 invariant 5; §12
(`run-role` launches one role).
