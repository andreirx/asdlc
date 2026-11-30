# HLR-013 — Providers are replaceable

The requirement. There is no vendor lock-in. `run-role` launches one role headless through a provider adapter, with
the role's pack. All providers that agent-manager supports are carried over. `process/input/assignments.md` holds
which provider and model plays each role; it starts from what is known to work in agent-manager, and the owner
fills in the rest.

That a provider's JSON stays inside its adapter is rule 9 of HLR-005. The `--fresh` option of `run-role` is HLR-002.

## Acceptance

The same role on the same task can be launched through each carried-over provider by changing only
`assignments.md`.

## Sources

HLR-000 §3 (no vendor lock-in); §5 (`assignments.md`); §12 (`run-role`); §16 (all providers agent-manager supports
are carried over; `input/assignments.md` holds role assignments, F-005). `human-2026-11-29-21-08.txt` (F005).
