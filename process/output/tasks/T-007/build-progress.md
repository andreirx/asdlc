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

## 2026-11-30 — round 2 (the two preservation corrections appended to task.md)

Baseline: `HEAD` e2ada1a; the round-1 work (6c1d5f1) is kept as it is. Launched by hand by the manager (run-role
could not read `assignments.md`), same builder conversation. Pre-existing untracked: `.obsidian/` (not mine, not
committed).

### Outcome

1. **F-019.** Each test that needs an assignment writes its own table (`writeFixtureAssignments`, in the new
   `src/tools/test-fixtures.ts`) into its temporary repository after `init`: `run-role.test.ts`,
   `run-role-restart.test.ts`, `start-commit.test.ts`. No assertion changed; the fixture names the models the
   assertions already expected. Rule: a test never depends on the models the template's `assignments.md` names.
   F-019 is closed.
2. **Table reader.** `tableWithHeader` (`src/core/packs.ts`) finds a table by the cells of its header row (trimmed,
   inner spaces as one), then takes the `|` lines that follow; separator rows of dashes are dropped at any width. The
   callers give cells: `['Role']` (assignments), `['Word']`, `['Role', 'D']`, `['Role, purpose']` (packs). Rule: a
   table is found by its header cells, never by a literal string of the row. The only other reader of a Markdown
   table in `src/` is the gate's evidence-line reader, which works line by line on labels and paths and does not use
   a header (`reportEvidencePaths`, inspected).

### Checks

| Check | Command | Expected | Actual | Label | Output |
|---|---|---|---|---|---|
| Types | `npm run typecheck` | exit 0 | exit 0 | EXECUTED | process/verification/outputs/T-007/round2-typecheck.txt |
| Whole suite | `npm test` | all pass | 201 passed, 20 suites, exit 0 | EXECUTED | process/verification/outputs/T-007/round2-npm-test.txt |
| Whatever models the template names | `jest` (whole suite) in a temporary worktree at e2ada1a with this round's `src/`, the template's `assignments.md` models renamed to `owner-model-a/b/c` and its cells padded | all pass | 201 passed, exit 0 | EXECUTED | process/verification/outputs/T-007/round2-other-template-models.txt |
| The new reader tests fail on the old reader | `jest src/core/packs.test.ts src/core/assignments.test.ts` in a temporary worktree at e2ada1a with only the new test files | the 3 new tests fail | 3 failed, 8 passed | EXECUTED | process/verification/outputs/T-007/round2-baseline-table-reader.txt |
| run-role resolves the builder on this repository | `npm run asdlc -- run-role --role builder --task T-007 --purpose implement --dry-run` | Provider claude, model from the owner's padded file | "Provider claude, model claude-opus-5-5, effort high ("Default" column of assignments.md)", exit 0 | EXECUTED | process/verification/outputs/T-007/round2-run-role-dry-run.txt |

Both temporary worktrees (`/private/tmp/T-007-baseline-*`, `/private/tmp/T-007-models-*`) were removed;
`git worktree list` shows one.

### Requirements → tests

| Correction | Exit clause | Test | Result |
|---|---|---|---|
| F-019 | `npm test` passes whatever models the template names | the suite, with renamed models in the template (row 3 above) | PASS |
| Table reader | same result for a table and the same table padded, `assignments.md` | `src/core/assignments.test.ts` "a table with its cells padded …" (every role × 4 column words, on the test table, the fixture and the template) | PASS |
| Table reader | same for `packs.md` | `src/core/packs.test.ts` "packs.md with its cells padded …" (`parsePacks` equal) | PASS |
| Table reader | whole cells, spacing, separator width, prose ignored | `src/core/packs.test.ts` "matches whole header cells …" | PASS |
| Table reader | `run-role … --dry-run` on this repository resolves the builder | row 5 above | PASS |

### Files changed and why (round 2)

- `src/core/packs.ts` — `tableWithHeader` by header cells; `rows` over lines; `cellsOf`, `isSeparator`. Correction 2.
- `src/core/assignments.ts` — the caller passes `['Role']`. Correction 2.
- `src/tools/test-fixtures.ts` (new) — `FIXTURE_ASSIGNMENTS`, `writeFixtureAssignments`, `padTables`; test use only.
  One line: users are the three run-role test files (fixture) and two core tests (`padTables`); force: F-019's rule
  and the padded-table case need one table and one padding rule; three copies of the table were rejected because
  copies drift apart.
- `src/tools/run-role.test.ts`, `run-role-restart.test.ts`, `start-commit.test.ts` — write the fixture after
  `init`. Correction 1.
- `src/core/packs.test.ts`, `src/core/assignments.test.ts` — the tests above. Correction 2.
- `process/output/findings/F-019.md` — `Status` closed. `process/output/ledger/src.md` — round-2 entry.

### Not covered

- A table with alignment colons in its separator (`|:---|`) is still read as a row of cells; neither file uses one.
- Header cells are compared with their case; the files' headers are `Role`, `Word`, `D`.

## 2026-11-30 — revise round 1 (R-T-007-1 and the owner's disposition), run T-007-builder-3

Baseline: `HEAD` 2cea653; earlier T-007 work (6c1d5f1, d6e84af) kept. Pre-existing untracked: the run record
`runs/T-007-builder-3.md` (run-role's).

### Outcome

The owner did not require the reviewer's correction (an empty `Start commit` value read as unreadable) and required a
warning instead (task.md, 2026-11-30 disposition). Built as stated:

- An empty `Start commit` value is read as "not recorded": `run-role` fills it in place at a launched builder run;
  the other tools fall back to `HEAD`. LLR-015 has a dated correction saying so.
- Every tool that meets such a line says so, in words that begin "status.md has a Start commit line with an empty
  value, read as not recorded" (`BLANK_START_COMMIT`, `core/task`): `run-role` when it fills it (printed output and run
  record, with the id written); `orient` (a "Not resolved" note on `diff`); `gate` (a new "Warnings" section of the
  result). Class rule: a tool that falls back to `HEAD` because of an empty line says so. One more place follows from
  it and is done: `run-role` launching a reviewer or verifier on such a line (task context and run record).
- **Both forms of the empty line.** `readHeader` reads a key line only with a space or tab after the colon, so
  `Start commit:` with nothing after it is not a key line and looks absent in the header. The empty line is therefore
  found from the raw header lines (`hasBlankStartCommitLine`, matched as `withStatusLine` matches the line it
  replaces), and both `Start commit:` and `Start commit:   ` give the warning and are filled in place.
- The reviewer's reproduction now gives `{"kind":"none","blank":true}` for both forms
  (`round3-reviewer-reproduction.txt`).

### Checks

| Check | Command | Expected | Actual | Label | Output |
|---|---|---|---|---|---|
| Types | `npm run typecheck` | exit 0 | exit 0 | EXECUTED | process/verification/outputs/T-007/round3-typecheck.txt |
| Whole suite | `npm test` | all pass | 208 passed, 20 suites, exit 0 | EXECUTED | process/verification/outputs/T-007/round3-npm-test.txt |
| T-007 tests | `npm test -- src/tools/start-commit.test.ts src/core/task.test.ts --verbose` | all pass | 21 passed, exit 0 | EXECUTED | process/verification/outputs/T-007/round3-start-commit-tests.txt |
| The new tests on the code before this round | `jest src/tools/start-commit.test.ts` in a temporary worktree at 2cea653 with only the new test file | the blank-line tests fail | 5 failed, 10 passed (the 4 blank-line cases; the absent-line case only because `GateResult.warnings` did not exist) | EXECUTED | process/verification/outputs/T-007/round3-baseline-blank-line.txt |
| The reviewer's reproduction | `node --import tsx … resolveStartCommit` on both forms | blank recognized | `undefined true {"kind":"none","blank":true}` twice | EXECUTED | process/verification/outputs/T-007/round3-reviewer-reproduction.txt |
| Reviewer launch on this repository | `npm run asdlc -- run-role --role reviewer --task T-007 --dry-run` | resolves; no blank warning (the line has a value) | codex / gpt-6.1-sol; candidate `4ef52f9…+f64bd08…`; "empty value" 0 times | EXECUTED | process/verification/outputs/T-007/round3-reviewer-dry-run.txt |

The temporary worktree was removed; `git worktree list` shows one.

### Requirements → tests (`src/tools/start-commit.test.ts`, `src/core/task.test.ts`)

| Clause (task.md disposition; LLR-015 correction) | Test | Result |
|---|---|---|
| run-role fills an empty line in place and says so in output and run record, with the id | "no space after the colon: run-role fills it …", "spaces after the colon: run-role fills it …" | PASS |
| orient: "Not resolved" note, diff against HEAD | "…: orient and gate fall back to HEAD and say so; …" (both forms) | PASS |
| gate: warning in the result and its rendered text | same tests | PASS |
| run-role, judging launch: warning in context and run record; line not filled | same tests | PASS |
| an absent line gives no warning from any tool | "an absent line gives no warning from any of the three tools …" | PASS |
| both forms recognized, header only; filled in place | `task.test.ts` "is told apart from an absent line …", "is filled in place …" | PASS |
| unreadable value (`zzz`, unknown hex) still never changed (LLR-015 unchanged) | "a line that is there is never changed, readable or not; …" | PASS |

### Files changed and why (this round)

- `src/core/task.ts` — `startCommitBlank`, `hasBlankStartCommitLine`, `BLANK_START_COMMIT`.
- `src/tools/candidate.ts` — `StartCommit` `none` carries `blank`; `TaskCandidate` known carries `blankStartCommit`.
- `src/tools/run-role.ts` — the warning when it fills the line and when it launches a judging role on it; comment
  corrected.
- `src/tools/orient.ts` — the "Not resolved" note.
- `src/tools/gate.ts`, `src/core/gate.ts` — fact `blankStartCommit`; `GateResult.warnings`; "## Warnings" section.
- `src/tools/start-commit.test.ts`, `src/core/task.test.ts` — the tests above.
- `process/output/llr/LLR-015.md` — dated correction. `process/output/ledger/src.md` — entry.

### Not covered

- `run-role --dry-run` for a builder does not say that it would fill an empty line (it writes nothing).
- A builder run killed after it filled the line and before its run record is finished loses the warning; the line
  then holds the id and nothing shows it was empty. The repeated run sees a filled line.
- `Start-commit:` or `Start_commit:` with an empty value (other separators): `withStatusLine` would add a second line
  rather than fill it, so these are not treated as the empty line and give no warning.
