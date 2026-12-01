Task: T-024
Run: T-024-builder-1 (specify)

# T-024 — test report, specify round

This run writes the low-level requirements of T-024 (level B: full LLRs; implementation after their review). No code
changed; no test was run against code, because there is no new code.

## Deliverables

- `process/output/llr/LLR-036.md` — the change `level` judges: `Files`, the modules each path names (LLR-035's
  reading, but a non-source or test file names none), the touched source files.
- `process/output/llr/LLR-037.md` — a module's severity from `process/input/failure-modes/<first segment>.md`, one
  `Severity:` line per failure mode, worst counts; unreadable → unknown / "at least".
- `process/output/llr/LLR-038.md` — the proposal: `levels.md` rule 1 (`irreversible:` paths), severity, reach rules 3–5
  for modules without severity; highest wins; lower bound and unknown cases; rule 2 not judged.
- `process/output/llr/LLR-039.md` — `asdlc level --task`: output with reasons, the recorded level against the proposal,
  lowering decisions (`Rules: level T = L`); writes nothing; exit 0 (2 for a bad command line).
- `process/output/llr/LLR-040.md` — the gate's `level` check at every level, the planted defect, severity by the first
  transition, the `NOT_YET_BA` placeholder removed.
- `process/output/findings/F-030.md` — four points outside `src/` (rule 3's wording, a `Severity` key in PROCESS.md §2,
  rule 2's product list, the findings the new check gives on T-006, T-013, T-020, T-021).

## Checks

| Check | Command | Expected | Actual | Label | Output |
|---|---|---|---|---|---|
| Baseline facts the LLR oracles cite | the commands named in each section of the file | facts recorded | 10 sections; `depgraph` exit 0, no incompleteness line; `src/cli` used by none; no relative import between `src/cli` files; no failure-modes file but the README; `irreversible:` holds only `(paths)`; DEC-002 lowers T-001…T-005, T-007…T-010 | EXECUTED | `process/verification/outputs/T-024/specify-baseline.txt` |
| Suite, type check | `npm test`, `npm run typecheck` | — | not run: no code changed in this round | NOT RUN | — |

## Not done in this round

- The design note (level B: `designed` follows `specified`); the code; the live oracles of LLR-036 to LLR-040, which
  need the tool.

## 2026-12-01 — specify round 2 (run T-024-builder-2, after V-req-T-024-1)

The manager took REQ-1, REQ-2, REQ-4 and REQ-5 whole; REQ-3 (the direction of `levels.md` rule 3) is the owner's, so
LLR-038 is not changed in this round. Corrections are appended, dated; no published text was rewritten. No code
changed.

| Finding | Correction | Rule that closes the class |
|---|---|---|
| REQ-1 | LLR-036: a non-test source file path names its directory's module even when that module does not exist yet (listed as new, no dependent, no importer); a directory path that names no module now is listed as such and judged again at the next run | a path names the modules it states: a file its directory, a directory what is found below it when the tool runs |
| REQ-2 | LLR-037: the worst severity read is "at least X" (exact only for A); the first-segment file name is marked provisional (F-029 point 1); F-031 asks the owner for an entry form | a severity is exact only when the tool can establish it read every failure mode's |
| REQ-4 | LLR-039: live oracle restated after DEC-019 (T-013 lowered by DEC-019; T-006 at B) | — |
| REQ-5 | LLR-040: live oracle restated (T-013, T-020, T-021 pass through DEC-019; T-006 passes at B; T-000 and T-012 pass at D proposed); the defect stays in the unit fixture | — |

Consequences carried by the corrections and stated in them: LLR-038's oracle "`src/a/x.ts` with `src.md` holding
`Severity: C`" now gives "at least C" (LLR-037 correction); LLR-038 itself is corrected after the owner's answer to
REQ-3. F-030 point 4 is settled by DEC-019 and T-006's raise (the gate finds no live defect).

| Check | Command | Expected | Actual | Label | Output |
|---|---|---|---|---|---|
| Facts the corrected live oracles rely on | the commands named in each section of the file | facts recorded | DEC-019 lowers T-013, T-020, T-021 to C; T-006 `Level: B`; no source file under `template/` or `process/`; the `Severity` row is in PROCESS.md §2; no failure-modes file but the README | EXECUTED | `process/verification/outputs/T-024/specify-r2-facts.txt` |
| Suite, type check | `npm test`, `npm run typecheck` | — | not run: no code changed in this round | NOT RUN | — |

## 2026-12-01 — specify round 3 (run T-024-builder-3, after DEC-020 and DEC-021)

The owner ruled both open points: failure modes open with headings (DEC-020), and rule 3 counts dependents
(DEC-021; `levels.md` rule 3 reworded by the manager). Corrections appended, dated; no code changed.

| Item | Correction | Rule that closes the class |
|---|---|---|
| DEC-020 | LLR-037: sections open at `##`…`######`; exact worst severity when every section has a readable `Severity` line and none has an unreadable one; otherwise "at least", each section that lacks one named; a file with no heading gives "at least"; lines before the first heading are not counted | a severity is exact only when every failure mode's was read (unchanged from round 2; the headings now make it decidable) |
| DEC-021 | LLR-037: the file-name rule is `level`'s stated reading, no ruling pending (the owner declined to rule on "module"); LLR-038: REQ-3 settled, rule 3 as written; its unit oracle restated for the new-module and severity corrections | — |

| Check | Command | Expected | Actual | Label | Output |
|---|---|---|---|---|---|
| Facts the corrections rely on | the commands named in each section of the file | facts recorded | rule 3 reads "(it touches two modules or more, or another module uses a touched module)"; the README and PROCESS.md §2 state the heading form; DEC-020 "headings", DEC-021 "dependents"; no failure-modes file but the README | EXECUTED | `process/verification/outputs/T-024/specify-r3-facts.txt` |
| Suite, type check | `npm test`, `npm run typecheck` | — | not run: no code changed in this round | NOT RUN | — |

## 2026-12-01 — specify round 4 (run T-024-builder-4, after V-req-T-024-2)

V-req-T-024-2 passed LLR-036, LLR-037, LLR-039 and LLR-040 and gave one finding, REQ-6, on LLR-038: a directory scope
that contains an irreversible item did not propose A. Corrections appended, dated; no code changed.

| Finding | Correction | Rule that closes the class |
|---|---|---|
| REQ-6 | LLR-038: rule 1 matches when the scope path and the item overlap either way (equal, below, or containing), by path components; a directory with no source file still matches; a parenthesised list item (the template's `- (paths)`) is not read as a path. LLR-039 and LLR-040: acceptance lines for the command and the gate on the corrected proposal | rule 1 is a path rule over what the task may change: a path and an item match when either lies at or below the other |

| Check | Command | Expected | Actual | Label | Output |
|---|---|---|---|---|---|
| Facts the corrected rule's live line relies on | the commands named in each section of the file | facts recorded | both `levels.md` copies hold only `- (paths)` under `irreversible:`; no task's `Files` is `.`; so no live task matches rule 1 | EXECUTED | `process/verification/outputs/T-024/specify-r4-facts.txt` |
| Suite, type check | `npm test`, `npm run typecheck` | — | not run: no code changed in this round | NOT RUN | — |

## 2026-12-01 — design round (run T-024-builder-5, after V-req-T-024-3: requirements verified)

Deliverable: `process/output/design/DDD-003-level.md`, seven decisions (D-1 placement in `core/level` + `tools/level`;
D-2 the gate gets the input as `GateFacts.level` and decides through `core/level`; D-3 a new scope-path reader on the
exported folding of `core/depgraph`, `modulesNamedBy` unchanged; D-4 file-level importers computed in `core/level`,
`DepGraph` unchanged; D-5 one line-preserving fence reader in `core/record`; D-6 `readInside` of `tools/impact`
exported with an optional `within` folder; D-7 the `level <T> = <L>` rule read in `core/level`). No code changed; the
challenge and rebuttal come next.

| Check | Command | Expected | Actual | Label | Output |
|---|---|---|---|---|---|
| Call sites and helpers the decisions rely on | the commands named in each section of the file | facts recorded | `normalize` is private to `core/depgraph` (3 uses, all there); `failureModesFileOf` exists in `core/impact`, which imports no file that could import `core/level`; `withoutFences` is private to `core/record`; `readInside` is private to `tools/impact`; `src/core` and `src/tools` edges as listed; the gate's not-evaluated test names three B/A checks, not the placeholder | EXECUTED | `process/verification/outputs/T-024/design-probe.txt` |
| Suite, type check | `npm test`, `npm run typecheck` | — | not run: no code changed in this round | NOT RUN | — |

## 2026-12-01 — implement round (run T-024-builder-6), DDD-003 with B-T-024-1's correction

Candidate files (all in `Files: src/`): new `src/core/level.ts`, `src/tools/level.ts`, `src/core/level.test.ts`,
`src/tools/level.test.ts`; changed `src/core/gate.ts`, `src/tools/gate.ts`, `src/tools/gate.test.ts`, `src/cli/asdlc.ts`,
`src/core/record.ts`, `src/core/depgraph.ts`, `src/tools/impact.ts`. No test expectation was changed; the gate fixture
helper `passingTask` gained an optional `levels` text (default unchanged) for the rule-1 test.

| Check | Command | Expected | Actual | Label | Output |
|---|---|---|---|---|---|
| Baseline suite before the change | `npm test` | pass | 32 suites, 412 tests passed | EXECUTED | `process/verification/outputs/T-024/baseline-npm-test.txt` |
| Suite after the change | `npm test` | pass, existing tests unchanged | 34 suites, 454 tests passed (412 + 28 in `src/core/level.test.ts`, 9 in `src/tools/level.test.ts`, 5 new in `src/tools/gate.test.ts`); exit 0 | EXECUTED | `process/verification/outputs/T-024/npm-test.txt` |
| Type check | `npm run typecheck` | 0 errors | exit 0 | EXECUTED | `process/verification/outputs/T-024/typecheck.txt` |
| LLR-036, LLR-038, LLR-039 live: `asdlc level` on T-024, T-003, T-013, T-006, T-014, T-000, T-012 and a probe T-999 (`Files: src/cli/asdlc.ts`, written only in the copy) | `npx tsx src/cli/asdlc.ts level --task <T>` in a `T-024-*` copy of the tree | B/B at least; T-003 lowered by DEC-002; T-013 lowered by DEC-019; T-006 B/B; T-014, T-000, T-012 D, recorded C; T-999 D (rule 5); exit 0; nothing written | as expected, every line; `git status --porcelain` digest the same before and after | EXECUTED | `process/verification/outputs/T-024/live-level.txt` |
| LLR-040 live: the gate's `level` check on T-024, T-003, T-013, T-020, T-021, T-006, T-014, T-000, T-012 | `npx tsx src/cli/asdlc.ts gate --task <T>` in the same copy | pass on every one (DEC-002 and DEC-019 lower the C tasks; T-006 at B) | pass on every one; 1–2 s per gate run including tsx start | EXECUTED | `process/verification/outputs/T-024/live-gate.txt` |
| Preservation: `depgraph` and `depgraph --around` bytes | the baseline code (HEAD 14ed5e0 worktree) and the T-024 code on the same tree, `shasum` of stdout | same | same for both forms | EXECUTED | `process/verification/outputs/T-024/depgraph-preservation.txt` |

The planted defect (HLR-000 §12, "a level too low for a change that crosses a module boundary") is the gate test
"planted defect: level C for a change across two modules → T-9:level …" in `src/tools/gate.test.ts`; no task of this
repository carries it (live gate above).

Not covered: rule 2 (product boundaries) and the non-path parts of rule 1 are reported as not judged (LLR-038); the
live repository has no failure-modes file, so the severity reading is shown by unit and fixture tests only.

## 2026-12-01 — revise round 1 (run T-024-builder-7, after R-T-024-1)

All four required changes and the decision of task.md are made; each closes its class with one rule (DDD-003, entry
of this round). Files: `src/core/record.ts`, `src/core/level.ts`, `src/tools/level.ts`, `src/core/gate.ts`,
`src/tools/gate.ts` and the three test files. The round-1 tests of `src/core/level.test.ts` were adapted to the new
input and comparison shapes (`scope` carries its reason; `compareLevel` takes `DecisionsRead`; every comparison holds
`possible`, so `toEqual` became `toMatchObject` on four lines); no expected verdict changed. One gate test helper fix:
the new change-3 test removes the `src/b` it added before going back to the passing fixture.

| Change | Rule | Tests |
|---|---|---|
| 1, CRLF | the one fence reader gives each line without its line end | `src/core/level.test.ts` "change 1"; `src/tools/level.test.ts` "change 1"; `src/tools/gate.test.ts` "R-T-024-1 change 1" (the review's false pass) |
| 2, failed reads | only `ENOENT`/`ENOTDIR` is absence; any other failure is an unread fact | `src/core/level.test.ts` three "change 2" tests; `src/tools/level.test.ts` four "change 2" tests (mode 000, skipped as root); `src/tools/gate.test.ts` "R-T-024-1 change 2" |
| 3, damaged rule | a rule naming the task's level with no readable level is a possible decision; possible decisions are listed whatever the verdict | `src/core/level.test.ts` "change 3"; `src/tools/gate.test.ts` "R-T-024-1 change 3" |
| 4, facts named | every section with its lines and every graph gap with its file and line is printed | `src/core/level.test.ts` "change 4" |

| Check | Command | Expected | Actual | Label | Output |
|---|---|---|---|---|---|
| Suite | `npm test` | pass | 34 suites, 468 tests passed (454 + 6 pure, 5 command, 3 gate); exit 0 | EXECUTED | `process/verification/outputs/T-024/npm-test-r1.txt` |
| Type check | `npm run typecheck` | 0 errors | exit 0 | EXECUTED | `process/verification/outputs/T-024/typecheck-r1.txt` |
| Live: level and gate on the nine tasks of the implement round, in a `T-024-*` copy | `level --task <T>`, `gate --task <T>` | the same results as `live-level.txt` and `live-gate.txt` | the same, every task | EXECUTED | `process/verification/outputs/T-024/live-r1.txt` §1 |
| Live: the review's CRLF case on the real tree (copy only) | `levels.md` with `- src/critical/`, LF then CRLF; `gate --task T-024` | the same finding both times | `finding`, proposal A, recorded B, both | EXECUTED | `process/verification/outputs/T-024/live-r1.txt` §2 |
| Live: the review's unreadable DEC-019 (copy only, mode 000) | `level --task T-013`, `gate --task T-013` | unknown, naming DEC-019; no finding | unknown, DEC-019 named with EACCES, in both | EXECUTED | `process/verification/outputs/T-024/live-r1.txt` §3 |

## 2026-12-01 — revise round 2 (run T-024-builder-8, after R-T-024-2)

The three corrections of R-T-024-2 (scope frozen) are made; rules in DDD-003, entry of this round. Files:
`src/core/level.ts`, `src/tools/level.ts`, `src/core/gate.ts`, and two test files. No existing test expectation changed.

| Change | Rule | Tests |
|---|---|---|
| 1, decisions | granting a lowering is the exact `level <T> = <L>`; a rule with `level` and the task id as a whole token, or `Rules: unknown` with the task named, is a possible decision | `src/core/level.test.ts` "R-T-024-2 change 1" (the reviewer's table); `src/tools/gate.test.ts` "R-T-024-2 change 1" |
| 2, `Files` key | the gate lists `Files` from the scope the level check used | `src/tools/gate.test.ts` "R-T-024-2 change 2" (mode 000, skipped as root) |
| 3, "possibly A" | one eligibility rule (`mayMatchAnItem`) for `overlap` and an unread `levels.md` | `src/core/level.test.ts` two "R-T-024-2 change 3" tests (`/abs/x.ts`, `../x.ts` exact D; `README.md` possibly A; no "names no module" after an unclassified path) |

| Check | Command | Expected | Actual | Label | Output |
|---|---|---|---|---|---|
| Suite | `npm test` | pass | 34 suites, 473 tests passed (468 + 3 pure, 2 gate); exit 0 | EXECUTED | `process/verification/outputs/T-024/npm-test-r2.txt` |
| Type check | `npm run typecheck` | 0 errors | exit 0 | EXECUTED | `process/verification/outputs/T-024/typecheck-r2.txt` |
| Live: the level check on the nine tasks of the implement round, in a `T-024-*` copy | `gate --task <T>` | as before | pass on all nine, same details | EXECUTED | `process/verification/outputs/T-024/live-r2.txt` §1 |
| Live: the reviewer's decision probes on T-024 recorded C (copy only) | `gate --task T-024` with no decision, `level T-024: C`, `Rules: unknown` naming T-024, `level T-024 = C` | finding; unknown + `Rules` key; unknown + `Rules` key; pass | as expected, each | EXECUTED | `process/verification/outputs/T-024/live-r2.txt` §2 |
| Live: T-024's `task.md` mode 000 (copy only) | `gate --task T-024` | level unknown naming the read error; `task.md: Files` listed | as expected | EXECUTED | `process/verification/outputs/T-024/live-r2.txt` §3 |
