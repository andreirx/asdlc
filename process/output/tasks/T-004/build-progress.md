# T-004 — test report (builder, run T-004-builder-2, purpose implement)

Baseline: `4a40431` (the specify round's commit). Before this run the suite passed 121 tests in 18 suites (read in the
session; the stored whole-suite output below is the run after the change). The tree also held, before this run and not
mine: `process/output/tasks/T-004/status.md` (modified), `process/output/findings/F-016.md` and
`process/output/tasks/T-004/runs/` (untracked). They are left as they are.

All evidence is under `process/verification/outputs/T-004/`.

## Checks

| Check | Command | Expected | Actual | Label | Output |
|---|---|---|---|---|---|
| Types | `npm run typecheck` | 0 errors | 0 errors, exit 0 | EXECUTED | `typecheck.txt` |
| Whole suite | `npm test` | every suite passes; the 121 baseline tests still pass | 19 suites, 143 tests pass, exit 0 | EXECUTED | `test.txt` |
| T-004 cases by name | `npm test -- src/tools/gate.test.ts --verbose` | 22 pass | 22 pass, exit 0 | EXECUTED | `test-T-004-cases.txt` |
| Planted tests can fail | each of three checks disabled in turn in `src/core/gate.ts` (self-review, evidence, input), the T-004 suite run, the file restored and compared byte for byte | the planted case of that check fails | each mutation fails its planted case; file restored identical | EXECUTED | `planted-mutations.txt` |
| End to end on this repository | `npm run asdlc -- gate --task T-004 --enforce`, `npm run asdlc -- trace --task T-004` | the gate's text and exit code; the trace table | see the section below | EXECUTED | `gate-T-004.txt`, `trace-T-004.txt` |
| Live provider run | — | — | — | NOT RUN | no role is launched by the gate; T-005 runs one task through the tools |

## Requirements

| LLR | Result | Test (`src/tools/gate.test.ts`) |
|---|---|---|
| LLR-009 gate evaluates and reports, never moves the task; exit codes; levels | PASS | "the passing task" (four cases) |
| LLR-010 candidate identity, independence | PASS | planted 2; "LLR-010: … stale …"; planted 5 |
| LLR-011 task → test trace, `asdlc trace` | PASS | planted 1 (and the trace file); "LLR-011: …" |
| LLR-012 durable outputs, no edit under input/ | PASS | planted 3, planted 4; "LLR-012: …" |
| LLR-013 merge decision, waivers | PASS | planted 5 (second half); the two "LLR-013" cases |
| LLR-014 planted suite and the four format cases | PASS | "planted level-C defects" (5), "the four format cases" (8: each case on the review record and on task.md) |

## End-to-end output on this repository

`asdlc gate --task T-004 --enforce` (`gate-T-004.txt`): State specified, Level C; spec, report, candidate recorded,
evidence and input `pass`; trace `pending` (evaluated from built on); review, trace verification and acceptance
`pending`; independence and impact set `not evaluated`; no finding; exit 0. "Candidate recorded" shows the candidate of
run T-004-builder-1: this run's candidate is written by `run-role` when the run ends.

`asdlc trace --task T-004` (`trace-T-004.txt`): every row `unknown`, because `task.md` has no `Tests` line. The test
file names each of LLR-009 … LLR-014 (`llr-names-in-tests.txt`), so with `Tests: src/tools/gate.test.ts` every row
reads `linked`. Adding that line is the manager's (task.md is not the builder's record).

The files the two commands wrote into the tree (`verification/gate/T-004.md`, `verification/trace/T-004.md`) were
removed after the run: they describe the tree before this commit; the manager runs the gate when it decides a
transition. A trial run on T-003 during the build was removed the same way. EXECUTED, stored as `gate-T-004.txt`.

## Gaps and limits

- Not at C, so not built: reverse trace, level against reach, config parity, failure modes, impact-set coverage of a
  review (LLR-014 lists them; the gate prints them `not evaluated`).
- A review goes stale when `HEAD` moves (a builder commit): the candidate's baseline is `HEAD` until T-007.
- Edits under `process/input/` are attributed to a run by the commit date: a commit made with a forged date, or a
  human commit inside a run window, is attributed wrongly; a human waiver clears the second.
- Any line that carries the upper-case label word for an executed check is read as a claim, even prose that only
  explains the labels; such a line in this report's first draft gave the finding `T-004:evidence:line-54` and was
  reworded. The builder prompt does not ask for such a line.
