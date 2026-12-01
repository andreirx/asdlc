# T-005 — One complete self-hosted task

HLR: HLR-000
Depends on: T-004
Files: process/prompts/roles/manager.md template/process/prompts/roles/manager.md
Must not change: process/input/

A small real change built, reviewed, verified and accepted through the tools; the fresh-session resume test run here. Exit: every artifact in place; the bootstrap exception F-008 closes.

## 2026-12-01 — the manager: what remains of this task

The complete self-hosted task is T-020: specified, implemented, reviewed, trace-verified, gated and accepted through
`run-role`, with the bookkeeper after every run (T-008, T-009 and T-013 went the same way). No further change is
invented for this task. F-008 closed with T-000's acceptance (DEC-013). What remains is the resume test (HLR-000
§ "Resume test"): it is run on T-014 after its specify run — a manager session with no memory of this one continues
from the files alone and launches the next role with `--fresh`. Its result is stored under
`process/verification/outputs/T-005/`.

## 2026-12-01 — the manager: the resume test ran; the one change of this task

Result: `process/verification/outputs/T-005/resume-test.txt`. No task state was lost. Finding F-027: what the manager
does around a role run is not in the manager prompt. The change of this task, and nothing more: one short section in
`process/prompts/roles/manager.md`, the same in the template copy, that states the eight points F-027 lists (items
1, 2, 3, 4, 6, 8, 12, 13), each in one or two lines, as the practice stands in the status logs and commits of T-008,
T-009 and T-020. The two copies stay identical. No test file: the check is a reading against F-027's eight points.

## 2026-12-01 — the manager: disposition of R-T-005-1

R-T-005-1 asks for one change: each item within one or two source lines, because this statement and F-027 say "one or
two lines". Not taken. "One or two lines" was the manager's word for "short"; it was never a count of source lines.
LLR-027's "one or two sentences" is the meaning, and the eight items as written satisfy it. Shortening them to a line
count would remove content the resume test showed is needed. The reviewer confirms that all eight points are present
and match LLR-027, that the two copies are identical and that nothing else changed. No revise round. The reviewer is
asked to give its result with this disposition.
