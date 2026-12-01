Task: T-025
Run: T-025-builder-1 (specify)

# T-025 — test report, specify round

This run writes the low-level requirements of T-025 (level B: full LLRs; the design note and the implementation come
after their review). No code changed; no test was run against code, because there is no new code.

## Deliverables

- `process/output/llr/LLR-041.md` — the change `impact` judges: the files changed since the task's start commit
  (committed, uncommitted, untracked), without `process/output/`, `process/verification/`, `process/.local/`; their
  kinds; the touched modules; the unknown cases.
- `process/output/llr/LLR-042.md` — the fact items: touched modules (dependents, reach), dependent modules (the whole
  reach), test files linked to the change (changed, or importing a changed source file directly or through source
  imports, with the LLR ids they name), failure-modes files of the touched modules (LLR-037's file name), open findings
  that name the task or a changed path.
- `process/output/llr/LLR-043.md` — `asdlc impact --task <T>`: the file `process/verification/trace/<T>-impact.md`
  (`Candidate`, `Items`), items `I-1 … I-n`, facts under `## Facts`, the lexmap hints (against the start commit, not
  `HEAD`) as one item under `## Hints`; same facts, same bytes; exit codes.
- `process/output/llr/LLR-044.md` — the reviewer's pack: `run-role` writes the impact set at a reviewer's launch when
  it is absent or stale; `orient` delivers the file only when it names the current candidate, and says why otherwise.
- `process/output/llr/LLR-045.md` — the gate's `impact set` check: the approved current review names every item id
  (ranges read); per-item findings `<T>:impact set:I-n`; absence or staleness `<T>:impact set`; unknown cases; the
  planted defect; the placeholder removed; the changed expectation in `src/tools/gate.test.ts` line 106.
- `process/output/findings/F-032.md` — three points: thirteen accepted tasks get `T-<n>:impact set` once the check
  lands; PROCESS.md §2 needs a row for the impact file's keys (outside `Files`); the hints are read as one item.

## Checks

| Check | Command | Expected | Actual | Label | Output |
|---|---|---|---|---|---|
| Baseline facts the LLR oracles cite | the commands named in each section of the file | facts recorded | 10 sections; `orient --role reviewer --task T-023` exit 0, `impact: …T-023-impact.md not found`; the gate's `impact set` is a fixed `not evaluated` line (`src/core/gate.ts` line 412); 13 accepted tasks with an approved current review in their stored gate outputs; no test file imports `src/core/gate.ts` directly (`src/tools/gate.test.ts` imports `./gate.js`); lexmap shows up to 20+8+8+8 rows; no failure-modes file but the README; `depgraph` exit 0 | EXECUTED | `process/verification/outputs/T-025/specify-baseline.txt` |
| Suite, type check | `npm test`, `npm run typecheck` | — | not run: no code changed in this round | NOT RUN | — |

## Not done in this round

- The design note (level B: `designed` follows `specified`). Decisions it will have to state: where the policy sits
  (a pure `core/impact` beside `core/gate`, with the reading in `tools/impact`); the new dependency edge
  `src/tools → src/adapters/lexmap` for the hints (today `src/adapters/lexmap` is used by `src/cli` and `src/view`
  only); the file-level import walk for the test items (LLR-042 kind 3), which `core/depgraph` does not keep today;
  `run-role` writing the impact file at a reviewer's launch (LLR-044) against the manager running it by hand.
- The code; the live oracles of LLR-041 to LLR-045, which need the tool.

## 2026-12-01 — specify round 2 (run T-025-builder-2, after V-req-T-025-1)

The manager took REQ-1 and REQ-2 whole (status.md log). Corrections are appended, dated; no published text was
rewritten. No code changed.

- `LLR-042.md`, correction (REQ-1). Rule of the class: nothing the impact analysis could not read or resolve is
  dropped in silence; it is listed with file, line and reason, and what it could hide is said to be possibly
  incomplete. Deleted changed files are added to the resolution set of the test walk (a test that imports one is
  linked); an unreadable, unparsable or unresolved test file is an item with "its link to the change is unknown"; a
  fact line "Linked tests may be incomplete …"; the source graph's limits are listed one by one, not only counted.
  The kind-4 rationale "no approved entry form, F-031" is corrected after DEC-020 (the entries are T-030's to read).
- `LLR-044.md`, correction (REQ-2). Rule of the class: a matching `Candidate` does not make an impact file current.
  `run-role` recomputes and writes it at every reviewer launch (not on a dry run, not when locked); `orient` still
  needs the current candidate to deliver it and adds a line that the file is delivered as last written. Oracle: an
  out-of-scope untracked source file added under the same candidate appears in the next launch's pack.
- `LLR-045.md`, consequence of REQ-2: the check's detail says when the impact file differs from the one the deciding
  review's run read (its accounting row); not a finding.
- `ledger/src.md`: two lines on the rewrite at every launch.

| Check | Command | Expected | Actual | Label | Output |
|---|---|---|---|---|---|
| Suite, type check | `npm test`, `npm run typecheck` | — | not run: no code changed in this round | NOT RUN | — |

For the manager: the PROCESS.md §2 row for `verification/trace/T-###-impact.md` names `run-role` as a reader of
`Candidate`; after the LLR-044 correction `run-role` no longer reads it (it rewrites the file at every launch), and
`Items` is the number of items (LLR-043), not their ids. `Files` is listed as read by `impact`; LLR-041 does not read it
(the candidate computation does).

## 2026-12-01 — specify round 3 (run T-025-builder-3, after V-req-T-025-2)

The manager took REQ-3 and REQ-4 (task.md, disposition of V-req-T-025-2; REQ-4 with the verifier's recommended
option). Corrections are appended, dated; no published text was rewritten. No code changed.

- `LLR-041.md`, correction (REQ-3). Rule of the class: the change decides only the items that come from the change.
  An empty change gives no touched-module, dependent-module, failure-modes or change-linked test item; the hint item,
  related findings and link-unknown tests follow their own rules. Oracle: unchanged tree → exactly the hint item; with
  a finding naming the task → the finding and the hint item.
- `LLR-045.md`, correction (REQ-4), replacing the round 2 consequence paragraph. Rule of the class: the gate decides
  coverage only on an impact file it cannot show the review did not see. The placing run's accounting row for `impact`
  with another sha256, or no such row → `unknown`, no per-item finding, no bookkeeper key. Same sha256 → decided as
  before. No placing run or unreadable accounting → decided on the current file as before.
- `ledger/src.md`: two lines.

| Check | Command | Expected | Actual | Label | Output |
|---|---|---|---|---|---|
| Suite, type check | `npm test`, `npm run typecheck` | — | not run: no code changed in this round | NOT RUN | — |

The `Items: 0` case of LLR-045 ("pass, the impact set has no item") stays reachable only when the lexmap index is
unavailable and no other item exists; its oracle is unchanged.

## 2026-12-01 — design round (run T-025-builder-4)

The requirements are verified (V-req-T-025-3). This run writes the design note; no code changed.

- `process/output/design/DDD-002-impact.md` — consumers, flow, seven decisions: D-1 `core/impact` + `tools/impact`;
  D-2 the new edge `src/tools → src/adapters/lexmap` (direct import; listed for the design gate); D-3 two optional
  parameters in the carried-over lexmap code (`excludeDirs` on `readCandidateChanges`, `buildMs` optional in
  `renderHunkNeighborsSection`); D-4 test paths from `readSourceFacts`, `readTestFacts` in `tools/depgraph`, the
  file-level walk in `core/impact`; D-5 where `run-role` writes the file (inside `launch`, after the candidate, before
  the pack, not on a dry run); D-6 the gate reads the file in `tools/gate`, digest and decision in `core/gate`; D-7 the
  failure-modes file name in `core/impact`.

| Check | Command | Expected | Actual | Label | Output |
|---|---|---|---|---|---|
| Call sites, imports and the order of `run-role` that the decisions cite | the commands named in each section of the file | facts recorded | 9 sections; `adapters/lexmap` used by `cli/lexmap.ts`, `cli/lexmap-eval.ts`, `view/server.ts`; `tools` imports `adapters/activity` already; `run-role` order candidate 193, pack 206, already-completed 220, dry run 278, run lock 297 | EXECUTED | `process/verification/outputs/T-025/design-probe.txt` |
| Suite, type check | `npm test`, `npm run typecheck` | — | not run: no code changed in this round | NOT RUN | — |

## 2026-12-01 — implement round 1 (run T-025-builder-5)

DDD-002 is built with the two corrections of B-T-025-1 that the manager took (renames off in impact's diff calls; the
test texts kept). C-T-025-1 CH-2 has no disposition and is not applied: F-033. Code commit `8ac7bf3`.

### Checks

| Check | Command | Expected | Actual | Label | Output |
|---|---|---|---|---|---|
| Whole suite | `npm test` | all pass | 32 suites, 397 tests passed, exit 0 | EXECUTED | `process/verification/outputs/T-025/npm-test.txt` |
| Type check | `npm run typecheck` | 0 errors | exit 0 | EXECUTED | `process/verification/outputs/T-025/typecheck.txt` |
| LLR-041, LLR-043 live: `asdlc impact --task T-025` twice, in a `T-025-*` clone of `8ac7bf3` | `node --import tsx src/cli/asdlc.ts impact --task T-025`, then `shasum -a 256` | exit 0; the file written; T-025's changed files, none under `process/output/` or `process/verification/`; same bytes twice | exit 0; `Items: 41`; 27 changed files, none under the two folders; both runs sha256 `01a36ba7…` | EXECUTED | `process/verification/outputs/T-025/live-impact.txt` |
| LLR-042 live: the reach of `src/core`, and test items through a chain | `grep` of the impact file; `asdlc depgraph` | the reach `depgraph` gives; chained tests listed | the 13 modules of `depgraph`'s "reaches 13 of 14"; `current-candidate.test.ts` and `start-commit.test.ts` via `src/core/run-record.ts`, `orientation.test.ts` via `src/tools/orient.ts` | EXECUTED | `process/verification/outputs/T-025/live-impact-reach.txt` |
| LLR-044 live: dry run, then `orient` after `impact` | `run-role --role reviewer --task T-025 --dry-run`; `impact`; `orient --role reviewer --task T-025` | no file after the dry run; the file delivered with its digest and the "delivered as last written" line | "Impact set: not written (dry run)", no file; accounting row `impact,…T-025-impact.md,15304,01a36ba7…` and the line | EXECUTED | `process/verification/outputs/T-025/live-pack.txt` |
| LLR-045 live: the gate in the clone | `gate --task T-023`, `T-025`, `T-014` | `T-023:impact set` blocking (F-032); T-025 not evaluated | T-023 and T-014: `impact set` finding, blocking, "absent"; T-025: not evaluated, "no approved review for the current candidate" | EXECUTED | `process/verification/outputs/T-025/live-gate.txt` |
| C-T-025-1 CH-2 probe (F-033) | a run record holding eight changed identifiers written between two `impact` runs | — (evidence for the finding) | same bytes in this repository | EXECUTED | `process/verification/outputs/T-025/probe-ch2.txt` |

The unit oracles of LLR-041 to LLR-045 are tests in `src/core/impact.test.ts` (18), `src/tools/impact.test.ts` (8),
`src/tools/impact-pack.test.ts` (3) and the `LLR-045` block of `src/tools/gate.test.ts` (5), all inside the suite run
above. Each test names the LLR or the review point it checks.

### Results per requirement

- LLR-041 (the change): PASS — unit (committed, uncommitted, untracked, excluded folders, rename as two paths, deleted
  module, empty change with exactly the hint item, unreadable start commit, no `.git`, no start commit line) and live.
- LLR-042 (fact items): PASS — unit (kinds 1–5, chained tests, deleted targets, unreadable, unparsable and unresolved
  tests, the "may be incomplete" line, whole-path findings, facts never from lexmap) and live (reach, chained tests).
- LLR-043 (the file, the command): PASS — unit (ids without a gap, hint item last under `## Hints`, `Items` count, same
  bytes, unavailable lexmap, exit 2 cases) and live (same bytes twice). The "no `--task` prints the usage" case is the CLI
  branch shared with `gate` and `trace` (`src/cli/asdlc.ts`); not run as its own check.
- LLR-044 (the pack): PASS — unit (`orient`'s four notes and level D; `run-role` writes at every launch, an out-of-scope
  file under the same candidate, same bytes on a repeat, dry run, builder and trace-verifier write nothing) and live.
- LLR-045 (the gate): PASS — unit (planted defect, open/blocking, ranges, `I-10`/`I-23`, `Items: 0`, waiver, absence,
  staleness, level D, format cases, the REQ-4 digest cases, no placing run) and live.

### Changed files and why

- `src/core/impact.ts` (new): LLR-041 kinds and touched modules, LLR-042 items, LLR-043 rendering, the file reader for the
  gate and `orient` (D-1, D-4 walk, D-7 `failureModesFileOf`).
- `src/tools/impact.ts` (new): the reading (git changed files with `--no-renames` and the three exclusions, source and
  test facts, findings, failure-modes files, lexmap hints), `writeImpact`, `runImpact` (D-1, D-2, D-3).
- `src/cli/asdlc.ts`: the `impact` command and its usage line (LLR-043).
- `src/tools/depgraph.ts`: `testFiles` in the source facts; `readTestFacts` with texts (D-4 as corrected).
  `src/core/depgraph.ts`: the `testFiles` field. `src/core/depgraph.test.ts` line 10: `testFiles: []` in the hand-built
  facts (fixture code; no expectation changed).
- `src/adapters/lexmap/git-working-tree.ts`: the `CandidateChangeOptions` parameter (D-3, CH-1). `src/core/lexmap/lexmap.ts`:
  `buildMs` optional in `renderHunkNeighborsSection` (D-3). Other callers unchanged.
- `src/tools/orient.ts`: the `impact` selector (LLR-044). `src/tools/run-role.ts`: the write at a reviewer launch and the
  dry-run line (D-5). `src/core/run-record.ts`: the optional `impactLine` of `RunLaunch`, rendered after the time limit.
- `src/core/gate.ts`: the `impact set` check, `idsNamedBy`, the `impact` fact; the placeholder line removed (LLR-045).
  `src/tools/gate.ts`: reads the impact file into the facts (D-6).
- Tests: `src/core/impact.test.ts`, `src/tools/impact.test.ts`, `src/tools/impact-pack.test.ts` (new); `src/tools/gate.test.ts`.

Changed expectations in `src/tools/gate.test.ts`: the test of line 106 now expects `impact set` to `pass` for the passing
fixture (LLR-045 names it). Fixture changes, no other expectation changed: the passing fixture writes an impact file for its
candidate and its review names `I-1`; the review bodies of the two readable format cases and of the `R-T-9-10` case add
"I-1 checked." so that each test still checks only what it names.

### Not done, and gaps

- C-T-025-1 CH-2: not applied, F-033.
- The thirteen accepted tasks now read `T-<n>:impact set` (F-032, taken by the manager): seen live on T-023 and T-014.
- PROCESS.md §2's row for the impact file still names `run-role` as a reader of `Candidate` and describes `Items` as the
  ids (round 2 of specify, note for the manager); not in `Files`.

## 2026-12-01 — revise round 1 (run T-025-builder-6, after R-T-025-1)

The seven changes of R-T-025-1, all taken (task.md, disposition of R-T-025-1; F-033 taken in the same task record).
Code commit `3d38f30`. For each change, the rule that closes its class:

1. **Ids identify items one to one; a range is tested against the ids.** `core/gate`: the item lines must run `I-1 …
   I-N` in order, each once; otherwise `unknown` with `Items` listed. `idsNamedBy` returns a test function over the
   single ids and the range bounds; no expansion, no cut-off. LLR-045 dated entry.
2. **Only a confirmed absence (`ENOENT`, `ENOTDIR`) is absence.** In `tools/impact` (status.md, task.md, findings folder
   and files, failure-modes files, changed-file existence), in `tools/gate` (the impact file) and in `orient`'s `impact`
   selector. An unreadable input is listed with its reason; a finding whose `Status` is `unknown` may be open. LLR-042 and
   LLR-045 dated entries.
3. **Every write and read of `impact` stays inside the repository and outside what a reviewer never receives.** The write
   refuses a linked folder or file on the way (exit 2, nothing written); findings, failure-modes files and test files are
   read through real paths checked against the repository and `REVIEWER_EXCLUDED`; the lexmap reader does the same with
   `resolvedWithin` for the index and the changed untracked files. LLR-043 dated entry; DDD-002 dated entry.
4. **A reviewer's own records do not move its impact set (F-033).** The hints index leaves out every task's `runs/` and
   `status.md`. LLR-043 dated entry.
5. **`run-role` admits a reviewer on the same reading of `Files` as its pack, and publishes nothing it then refuses.** A
   missing `Files` stays missing for the judging call; the new run's lock is taken before the impact file is written.
   LLR-044 dated entry.
6. **No file-level import cycle in `src/core`.** `textNamesId` moved to `core/record`.
7. **Standard output is the file.** `runImpact` returns `text` (the file) and `note` (the location or the refusal); the CLI
   writes them to standard output and standard error.

### Checks

| Check | Command | Expected | Actual | Label | Output |
|---|---|---|---|---|---|
| Whole suite | `npm test` | all pass | 32 suites, 411 tests passed, exit 0 | EXECUTED | `process/verification/outputs/T-025/npm-test-revise1.txt` |
| Type check | `npm run typecheck` | 0 errors | exit 0 | EXECUTED | `process/verification/outputs/T-025/typecheck-revise1.txt` |
| Live, in a `T-025-*` clone of `3d38f30`: stdout against the file, twice; no `core/gate` import in `core/impact`; gate on T-025 (revise, stands at built) and T-023; reviewer dry run | as listed in the file | same sha256 for stdout and file, twice; T-025 `not evaluated`; T-023 `blocking`; no file after the dry run | sha256 `e9edb72d…` three times; `Items: 47`; T-025 `not evaluated`, "no approved review for the current candidate"; T-023 `T-023:impact set` blocking; "Impact set: not written (dry run)", no file | EXECUTED | `process/verification/outputs/T-025/live-revise1.txt` |

The new tests, inside the suite run above, by change: 1 — `src/tools/gate.test.ts` "repeated or out-of-order item
numbers …"; 2 — `src/core/impact.test.ts` "unreadable is never absent" (3 tests), `src/tools/impact.test.ts` "change 2"
(2), `src/tools/gate.test.ts` "an impact file that cannot be read …"; 3 — `src/tools/impact.test.ts` "change 3" (2);
4 — `src/tools/impact.test.ts` "change 4 (F-033)", `src/tools/impact-pack.test.ts` "change 4 (F-033)"; 5 —
`src/tools/impact-pack.test.ts` "change 5" (2); 7 — `src/tools/impact.test.ts` "change 7" (at the CLI, byte equality).
Three of them were also checked against the code with the correction taken out, and failed there: the link into
`process/.local/` (guard off), and both F-033 tests (exclusion off). The code was restored after each check, and the
suite run above is on the restored code. These counter-checks were run by hand; their output is not stored.

Changed expectations: in `src/tools/impact.test.ts`, the first LLR-041 test now expects `o.text` to equal the file and
`o.note` to be "Written to …"; the LLR-043 command-line test expects the "no task record" words in `note`, with `text`
empty (change 7). No other expectation changed.

### Changed files

`src/core/gate.ts` (changes 1, 2, 6), `src/core/record.ts` (change 6), `src/core/impact.ts` (changes 2, 6),
`src/tools/impact.ts` (changes 2, 3, 4, 7), `src/tools/depgraph.ts` (change 3: the exclusion in `readTestFacts`),
`src/adapters/lexmap/git-working-tree.ts` (change 3: `resolvedWithin`), `src/tools/gate.ts` (change 2),
`src/tools/orient.ts` (changes 2, 6), `src/tools/run-role.ts` (change 5), `src/cli/asdlc.ts` (change 7); tests
`src/core/impact.test.ts`, `src/tools/impact.test.ts`, `src/tools/impact-pack.test.ts`, `src/tools/gate.test.ts`.

### Not done, and notes for the manager

- F-033's `Status` line is the manager's to rewrite; this round closes its point (LLR-043 correction, code, tests).
- PROCESS.md §2, both copies: the impact-file row should say `Items` is a count or `unknown` (R-T-025-1, last paragraph),
  and `run-role` no longer reads `Candidate` there. Outside `Files`.
- The review asked for the gate's live output on T-025 at `built` for the corrected candidate. The candidate this round
  produces is recorded when the run ends, so `live-revise1.txt` shows the gate on the candidate of run T-025-builder-5 with
  the state `revise` (which stands at `built`). The next gate run after this round shows the new candidate.

## 2026-12-01 — revise round 2 (run T-025-builder-7, after R-T-025-2)

Scope frozen by the manager (task.md, disposition of R-T-025-2): change 1, and one line from change 2. Code commit
`67d9862`.

- **Change 1 — rule: a reviewer is launched only on the impact set `run-role` has just published.** `src/tools/run-role.ts`:
  when `writeImpact` reports a refused destination or no task record, the launch returns `not-launched` with the reason
  before the pack is built and before the "already completed" comparison. A published `Items: unknown` file still goes
  to the reviewer. LLR-044 dated entry (with the wording on the tree's candidate that R-T-025-2 asked for); DDD-002 dated
  entry.
- **The line from change 2 — an impact file the gate cannot read is `unknown`, never absent:** the candidate already does
  this (`src/tools/gate.ts` line 134 takes only `ENOENT`/`ENOTDIR` as absence; test `src/tools/gate.test.ts` "R-T-025-1
  change 2: an impact file that cannot be read gives unknown …"). Nothing changed for it.

| Check | Command | Expected | Actual | Label | Output |
|---|---|---|---|---|---|
| Whole suite | `npm test` | all pass | 32 suites, 412 tests passed, exit 0 | EXECUTED | `process/verification/outputs/T-025/npm-test-revise2.txt` |
| Type check | `npm run typecheck` | 0 errors | exit 0 | EXECUTED | `process/verification/outputs/T-025/typecheck-revise2.txt` |

The new test, in the suite run above: `src/tools/impact-pack.test.ts`, "R-T-025-2 change 1: when the impact set cannot be
refreshed, no reviewer is launched …" — a completed review, an out-of-scope change, the destination a link to a copy of
the earlier file; the next request with and without `--again` is not launched, names the refusal, is not "already
completed", makes no further provider call, and the earlier bytes are unchanged. It was also run by hand against the
code with the new return taken out, and failed there; the code was restored before the suite run (that output is not
stored).

Not run:
- A test of the other branch, "a refresh published with `Items: unknown` still launches the reviewer": no fixture
  reaches an unknown impact set without stopping the judging launch earlier for its own reason (an unreadable start
  commit, an unreadable `status.md`). The branch is the unchanged `impactLine` path, checked by reading
  `src/tools/run-role.ts` (inspection).
- The gate's live output on T-025 at `built` for the new candidate: the candidate is recorded when this run ends, so a
  gate run now would read the previous one. The manager's next gate run gives it.
- A live `run-role` launch on a refused destination: in this repository it would start a real provider if the refusal
  failed; the fake-provider test covers it.
