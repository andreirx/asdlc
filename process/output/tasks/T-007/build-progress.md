# T-007 — test report (implement round 1, run T-007-builder-2)

Baseline: `HEAD` 891b1c7 at launch; the task's start commit is 4ef52f99320d7997dcf7f43942092830961163e5 (`status.md`,
written by the manager). Pre-existing in the tree at launch: the untracked run record `runs/T-007-builder-2.md`
(run-role's). Appeared during the run, not mine, not committed: an edit of `process/input/assignments.md` (verifier
model, fallback reviewer model, timeout; file time 17:10).

## Outcome

`run-role` writes `Start commit` at a task's first launched builder run and never changes it; `orient`'s `diff` is
taken from it; the candidate's baseline is it, through one function used by `run-role` and `gate`. The exit
criterion holds in the test "exit criterion: …" of `src/tools/start-commit.test.ts`: after a builder commit the
reviewer's pack holds both edits of the task, the reviewer is told the candidate it reviewed before the commit, and
`gate` lists no stale record. With the line removed (the pre-T-007 rule), the same review is stale.

## Checks

| Check | Command | Expected | Actual | Label | Output |
|---|---|---|---|---|---|
| Types | `npm run typecheck` | exit 0 | exit 0 | EXECUTED | process/verification/outputs/T-007/typecheck.txt |
| T-007 tests | `npm test -- src/tools/start-commit.test.ts src/core/task.test.ts --verbose` | all pass | 14 passed, exit 0 | EXECUTED | process/verification/outputs/T-007/start-commit-tests.txt |
| Whole suite | `npm test` | all pass | 197 passed, 1 failed (exit 1): the pre-existing bookkeeper-model assertion, F-019 | EXECUTED | process/verification/outputs/T-007/npm-test.txt |
| Baseline of that failure | `jest src/tools/run-role.test.ts` in a temporary worktree at 891b1c7 | — | 1 failed of 9, the same test | EXECUTED | process/verification/outputs/T-007/baseline-run-role-test.txt |
| Live run with a real provider | — | — | — | NOT RUN | the task's checks need none; this run itself is a builder run, launched before the code existed |

`input/procedure.md` defines no test command (placeholders only); the project's `npm test` and `npm run typecheck`
are the checks. Isolation: every test builds its repository under `/private/tmp/T-007-*` or `/private/tmp/T-003-*`
and removes it; the baseline worktree `/private/tmp/T-007-baseline-*` was removed (`git worktree list` shows one).

## Requirements → tests (all in `src/tools/start-commit.test.ts` unless named)

| LLR | Oracle clause | Test | Result |
|---|---|---|---|
| LLR-015 | first builder run writes c0 before the provider; a run after a commit leaves c0 | "the first builder run writes HEAD before the provider is called; …" | PASS |
| LLR-015 | `Start commit: zzz` is left unchanged | "a line that is there is never changed, …" | PASS |
| LLR-015 | a reviewer run writes none; "already completed" writes none (and a dry run) | "a reviewer run writes none; …" | PASS |
| LLR-015 | only 40/64 hex is given to git; key read in any case | `src/core/task.test.ts` "reads Start commit leniently; …" | PASS |
| LLR-016 | uncommitted edit, then the same edit after commit, in the diff; label names the start commit | "holds an uncommitted edit, …" | PASS |
| LLR-016 | no line: basis HEAD, said so; committed edit absent | "with no Start commit the basis is HEAD …" | PASS |
| LLR-016 | empty diff note; unreadable start commit (`zzz`, unknown hex, `--all`): no diff, the note | "a clean tree at the start commit …" | PASS |
| LLR-017 | candidate unchanged by commit of the work and by an out-of-scope commit; starts with `c0+`; in-scope edit moves it | "a commit of the work leaves the candidate; …" | PASS |
| LLR-017 | no line → `HEAD+`; unreadable → unknown | "with no Start commit the baseline is HEAD; …" | PASS |
| LLR-017 | unreadable: gate lists `Start commit` unknown, no finding; reviewer not launched | "an unreadable start commit: gate …" | PASS |
| LLR-017 | builder end with unreadable value: no `Candidate`, reason in the run record | "a line that is there is never changed, …" | PASS |
| Exit | whole diff after a builder commit; earlier review not stale | "exit criterion: …" | PASS |
| LLR-004 (preserved) | content digest rules; HEAD baseline when no line | `run-role.test.ts` "LLR-004: the candidate moves …" (unchanged assertions) | PASS |

## Files changed and why

- `src/core/task.ts` — `TaskStatus.startCommit`, `START_COMMIT_KEY`, `startCommitForm` (the 40/64-hex form check
  before any git call). LLR-015.
- `src/tools/candidate.ts` — `resolveStartCommit`, `headCommit`, `candidateOfTask` (replaces `candidateOfTree`, which
  had no way to take the start commit and whose callers all move to the new function). LLR-015, LLR-017.
- `src/tools/run-role.ts` — writes the line at a launched builder run before the provider call; computes the
  candidate through `candidateOfTask` at the judging launch (unknown → not launched) and at builder end (unknown →
  no `Candidate`, a note). LLR-015, LLR-017.
- `src/tools/orient.ts` — `diff` from the start commit; notes for no line, unreadable line, empty diff. LLR-016.
- `src/tools/gate.ts`, `src/core/gate.ts` — the current candidate through `candidateOfTask`; the fact
  `unreadableStartCommit` puts `Start commit` under unknown and names the reason in the candidate-bound checks.
  LLR-017.
- `src/tools/start-commit.test.ts` (new), `src/core/task.test.ts` — the tests above.
- `src/tools/run-role.test.ts`, `run-role-restart.test.ts`, `gate.test.ts` — `candidateOfTree(repo, scope)` becomes
  `known(await candidateOfTask(repo, <task>, scope))`; no expected value changed. One comment in the LLR-004 case
  states why the HEAD baseline still applies there (no `Start commit` line).
- `process/output/findings/F-019.md` — the pre-existing failing assertion. `process/output/ledger/src.md` — T-007
  entry. `process/verification/outputs/T-007/` — the stored outputs.

New abstraction, one line: `TaskCandidate`/`StartCommit` sum types — users `run-role`, `gate`, `orient`; force: the
unknown case (unreadable start commit) must stay distinct from a candidate; a plain string with `undefined` would
lose the reason each tool must print.

## Not covered, not done

- `view` (`/api/diff`) and the lexmap hints still diff against `HEAD` (F-018, not in T-007's exit criterion).
- A `status.md` whose header is damaged reads as "no Start commit line", so the baseline falls back to `HEAD`.
- `npm test` is red on one pre-existing assertion (F-019); the gate's "tests pass" claim must cite that.
