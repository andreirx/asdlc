# T-005 — One complete self-hosted task

HLR: HLR-000
Depends on: T-004
Files: process/
Must not change: process/input/

A small real change built, reviewed, verified and accepted through the tools; the fresh-session resume test run here. Exit: every artifact in place; the bootstrap exception F-008 closes.

## 2026-12-01 — the manager: what remains of this task

The complete self-hosted task is T-020: specified, implemented, reviewed, trace-verified, gated and accepted through
`run-role`, with the bookkeeper after every run (T-008, T-009 and T-013 went the same way). No further change is
invented for this task. F-008 closed with T-000's acceptance (DEC-013). What remains is the resume test (HLR-000
§ "Resume test"): it is run on T-014 after its specify run — a manager session with no memory of this one continues
from the files alone and launches the next role with `--fresh`. Its result is stored under
`process/verification/outputs/T-005/`.
