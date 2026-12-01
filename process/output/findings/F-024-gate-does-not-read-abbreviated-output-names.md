Task: T-009
Status: closed 2026-12-01 — T-020 (LLR-025) accepted, DEC-011

# The gate does not read an output named as `…/name.txt`, and reports the claim as unevidenced

Filed by the manager, 2026-11-30, against the gate's evidence reader (`src/core/gate.ts`, `lineEvidence`), not
against a role.

What is wrong: T-009's test report names thirteen stored outputs in the short form `…/implement-typecheck-build.txt`
(the folder was written in full on an earlier line of the same table). Every one of those files exists under
`process/verification/outputs/T-009/`. The gate reads a full path, or a backticked bare `name.txt`; a name with `…/`
in front matches neither, so the gate reports thirteen findings "EXECUTED with no stored output". PROCESS.md §2 and
HLR-000 §4 say a format difference never fails work and no role is sent back for it.

Three more findings on the same report are true: lines 27, 28 and 75 say "quoted here" and name no stored file.

Proposed fix: the reader also takes a backticked `…/name.txt` (and `.../name.txt`) as `name.txt` under
`outputs/<T>/`. One test with T-009's line. Nothing else changes.
