# T-009 — The run time limit is a point to check progress, not a kill

HLR: HLR-000
Depends on: T-007
Files: src/
Must not change: process/input/

The owner's words: `process/input/human-2026-11-30-17-44.txt`. Today `run-role` passes a fixed 20 minutes to the provider
adapter, and the adapter kills the provider's process group when that time passes; the "Timeouts" sentence of
`process/input/assignments.md` (30 min per run) is read by no tool. Wanted: `run-role` reads the time limit from
`assignments.md`; when a run passes it, the provider is not killed — the run record and `asdlc lock status` say in
plain words that the run is past its limit, since when, and what it did last (the newest lines of its activity), so
the coordinating session can look and decide: let it go on, or stop it. Stopping is the session's act, with a command
that says what it stops. Exit: a test with a fake provider that runs past a short limit ends as completed, and the
run record shows the notice. For the specify step to settle with the owner: the adapters also kill a provider that
printed nothing for 15 minutes (the stall watchdog); the same rule would make that a notice as well.

## 2026-11-30 — the owner's ruling on the stall watchdog (appended by the manager)

`process/input/human-2026-11-30-17-48.txt`: "keep the watchdog". The adapters' kill of a provider that printed nothing for 15
minutes stays as it is. T-009 changes only the run time limit: it becomes a point to check progress.
