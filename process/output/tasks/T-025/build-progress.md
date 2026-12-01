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
