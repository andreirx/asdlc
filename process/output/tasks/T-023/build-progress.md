# T-023 — test report

## Run T-023-builder-1 (purpose specify), 2026-12-01

Baseline: HEAD af0b6ad. Pre-existing changes, not mine: `process/output/tasks/T-023/status.md` (modified by
run-role), `process/output/tasks/T-023/runs/` (the run record).

Deliverable of this run (level B, full LLRs; no product file changed; the design note is a separate run,
`PROCESS.md` §3 "Who authors what"):

- `process/output/llr/LLR-031.md`: the files read (git's list, TS/JS extensions, test files left out) and the
  module of a file (the directory that holds it). DERIVED PROPOSAL, with its evidence.
- `process/output/llr/LLR-032.md`: an edge (the import forms read, relative resolution with the NodeNext `.js` →
  `.ts` rule, what is not followed and reported).
- `process/output/llr/LLR-033.md`: depends on, used by, reach (transitive dependents), cycles, lower bound.
- `process/output/llr/LLR-034.md`: the command, its plain-text labeled output, unknown never failure, exit 0,
  writes nothing.
- `process/output/findings/F-029.md`: `orient`'s module rule (first path segment) differs from LLR-031's; the
  builder's dependency slice (`packs.md` `depgraph --around <Files>`) is in no task.

Checks:

1. Baseline facts for the live oracles. EXECUTED. Command: the shell and grep script whose sections are headed
   in the output (git ls-files of TS/JS files by directory; `@module` tags; single-line relative imports of non-test
   `.ts` files resolved to directories; non-relative names; `import(`/`require(`; `moduleOf`), then a python3
   closure over the edges for reach. Expected: facts independent of any depgraph code, to serve as the oracles of
   LLR-031 to LLR-033. Actual: 15 directories holding a source file (14 under `src/` plus `.` for
   `jest.config.mjs`); 14 `@module` values equal to those 14 directories relative to `src/`; 39 edges; the only
   non-relative or `require(` texts in non-test files are inside template literals; `src/core` reaches 13 of 14.
   Output: `process/verification/outputs/T-023/specify-baseline.txt`.

Observations behind the LLRs (OBSERVED, read from source; no output stored):

- `src/cli/asdlc.ts`: the tools take `--root` by `flag`, ignore other words, and exit 2 only on a missing
  required argument; LLR-034 follows that.
- `jest.config.mjs`: the JSDoc `import('jest')` in a comment, a counterexample in this repository (LLR-032).
- `process/prompts/packs.md` line 25: `depslice` is `tools/depgraph --around <Files>`; not asked by T-023's task
  record (F-029).

NOT RUN: `npm test` and `npm run typecheck`: no source file changed in this run.

Open for the manager: F-029 (one module rule; who delivers `--around` and the `depslice` selector), best settled
before the design note.

## Run T-023-builder-2 (purpose specify), 2026-12-01

Baseline: HEAD 63ff30e. Pre-existing change, not mine: `process/output/tasks/T-023/runs/T-023-builder-2.md` (the
run record, untracked). The task record's disposition of F-029 (2026-12-01) adds the dependency slice: "One more
LLR, by the builder".

Deliverable of this run (no product file changed):

- `process/output/llr/LLR-035.md`: `asdlc depgraph --around <path>…` (which modules a path names: a directory
  names the modules at or below it, any other path the module of its directory, existing or not; the touched modules
  with their direct dependents; paths that name no module) and `orient`'s `depslice` selector, delivered as one
  generated pack item as the `diff` selector does, or reported with its reason. It names the two test expectations
  that change (`src/tools/run-role.test.ts` line 120, `src/tools/orientation.test.ts` line 63).

LLR-034 (published in round 1) says the command reads `--root` and ignores other words; LLR-035 adds `--around`.
LLR-034's "Not in this rule: `orient`'s `depslice` selector … F-029" stays true: LLR-035 is that rule.

Observations behind the LLR (OBSERVED, read from source; no output stored):

- `src/tools/orient.ts` lines 163–186: the `diff` selector delivers generated text through `add(selector, label,
  text)`, which puts it in the accounting (size, sha256) like a file; line 201: the `depslice` notice.
- `grep -rn "depgraph not built\|depslice" src template process/PROCESS.md`: the notice is expected by
  `src/tools/run-role.test.ts` line 120; `src/tools/orientation.test.ts` line 63 expects `depslice` among the
  missing selectors; `src/core/packs.test.ts` line 18 reads the selector word only (unchanged).
- `process/prompts/packs.md` lines 25, 41, 51 (and the same in `template/`): which packs hold `depslice`; not
  changed by this LLR.
- The live oracle's dependents of `src/core` and `src/core/lexmap` are read from
  `process/verification/outputs/T-023/specify-baseline.txt` §3 (round 1).

NOT RUN: `npm test` and `npm run typecheck`: no source file changed in this run.

## Run T-023-builder-3 (purpose specify), 2026-12-01 — corrections after V-req-T-023-1

Baseline: HEAD 062d667. Pre-existing change, not mine: `process/output/tasks/T-023/runs/T-023-builder-3.md` (the
run record, untracked). Input: `process/verification/reviews/V-req-T-023-1.md` (Result: findings; REQ-1 on LLR-032,
REQ-2 on LLR-033, carried to LLR-034 and LLR-035).

The rule that closes the class (written in LLR-032's correction, referred to by the other three): a dependency
depgraph cannot establish is never absent in silence: it is an edge, or it is reported, and every list it could
change says that it may be incomplete.

Deliverable: a dated correction appended to each published LLR (records are append-only; nothing above the
corrections was changed):

- LLR-032 (REQ-1): the import forms are read inside template substitutions `${…}`, at any depth; only a template's
  text parts are excluded. Four unit oracles added (literal import and require in a substitution, non-literal import
  in a substitution, import-shaped text in the text part, nested template).
- LLR-033 (REQ-2): the lists are exact over the resolved graph and do not establish complete impact; an unresolved
  relative specifier, a non-literal `import(…)`/`require(…)` or an unreadable file anywhere makes every used by and
  reaches a lower bound (and the depends on of the module holding it). Oracle added: all files readable plus one
  non-literal import.
- LLR-034: the opening line always states the scope; an incompleteness line before the first module block, with the
  count, when such an item exists. Three unit oracles and a live expectation (no incompleteness line on this
  repository) added.
- LLR-035: in the slice, items that can hide a dependent are never filtered (all unresolved relative specifiers and
  non-literal imports of the repository); non-relative names stay restricted to the touched modules; the scope
  statement and the incompleteness line are computed over the whole repository; the `depslice` item carries them.
  Oracles: the verifier's incoming-dependency counterexample, for the command and for `orient`.

Observations behind the corrections (OBSERVED, read from source; no output stored):

- `grep -rnE '\$\{[^}]*(import|require)\(' src jest.config.mjs`, non-test files: no line (no import inside a
  substitution in this repository; the live edge count of LLR-032 is unchanged).
- `grep -rnE "(^|[^.a-zA-Z_])(import|require)\(" src jest.config.mjs`, non-test lines: `src/tools/test-fixtures.ts`
  56–57 (inside `FAKE_REPLAY`'s template text) and `jest.config.mjs` 14 (a JSDoc comment) only.

NOT RUN: `npm test` and `npm run typecheck`: no source file changed in this run.

## Run T-023-builder-4 (purpose design), 2026-12-01

Baseline: HEAD 3c1f836. Pre-existing change, not mine: `process/output/tasks/T-023/runs/T-023-builder-4.md` (the
run record, untracked). Requirements: LLR-031 to LLR-035 with their corrections, verified
(`process/verification/reviews/V-req-T-023-2.md`).

Deliverable (no product file changed): `process/output/design/DDD-001-depgraph.md`: consumers, ownership and flow,
four decisions (D-1 the parser: the TypeScript compiler API with `typescript` moved to `dependencies`; D-2 policy in
`core/depgraph`, reading in `tools/depgraph`, no new folder, so the graph of `src/` keeps its 15 modules and 39
edges; D-3 a file parsed with syntax errors is reported and counts as an incompleteness item; D-4 the plain facts
handed from tools to core), the must-not-change list and the verification.

Checks:

1. Parser probe. EXECUTED. Command: `node <tmp>/T-023-probe/probe.cjs <repo>/node_modules/typescript` (temporary
   directory removed afterwards; the script is copied into the output). Expected: the forms of LLR-032 and its
   correction come out with their lines, and the counterexamples do not. Actual: template substitution and nested
   template imports found, template-text import not found; JSX text with an apostrophe and a regex holding `'` do
   not hide the next import; the JSDoc `import('…')` not found; `import type`, `export *`, `import = require`, a
   type-position `import('…')` and a non-literal `import(…)` found with lines; a file with one syntax error gives 1
   syntactic diagnostic and keeps both imports; typescript 5.9.3; exit 0. Output:
   `process/verification/outputs/T-023/design-probe.txt`.

Observations behind the note (OBSERVED, read from source; no output stored):

- `package.json`: no `dependencies` field; `typescript` is a devDependency. `package-lock.json` line 4170: the
  `typescript` entry has `"dev": true`. Both files are outside `Files: src/` (D-1 needs them).
- `README.md` lines 26–27: the install runs `npm ci` and `npm run build` (devDependencies installed).
- `src/tools/candidate.ts` line 35: the `git ls-files -z --cached --others --exclude-standard` form reused.

NOT RUN: `npm test` and `npm run typecheck`: no source file changed in this run.

Open for the manager: D-1 needs `package.json` and `package-lock.json` added to the task's `Files` (DECISION_REQUIRED
in this run's final message).

## Run T-023-builder-5 (purpose implement), 2026-12-01

Baseline: HEAD f23b88d. Pre-existing change, not mine: `process/output/tasks/T-023/runs/T-023-builder-5.md` (the run
record, untracked). Contract: LLR-031 to LLR-035 with their corrections (verified, V-req-T-023-2); DDD-001 with
B-T-023-1's correction of D-1 (task.md, "the design after challenge and rebuttal").

### Files changed and why

| File | Hunk | Serves |
|---|---|---|
| `src/core/depgraph.ts` (new) | modules, resolution, edges, dependents, reach, around-selection, incompleteness, rendering; pure | LLR-031 … LLR-035; DDD-001 D-2, D-3, D-4 |
| `src/tools/depgraph.ts` (new) | git listing, file reads, TypeScript parse (`importFactsOf`, plain-string-literal rule), syntax-error check, `--around` stat | LLR-031, LLR-032, LLR-034, LLR-035; D-1 (as corrected), D-3 |
| `src/cli/asdlc.ts` | `depgraph [--around <path>…]` case; two usage lines | LLR-034, LLR-035 |
| `src/tools/orient.ts` | `depslice` selector runs the slice over `Files`, delivers it with `add`, or reports why not | LLR-035 |
| `src/core/run-record.ts` | `accountingInputs` leaves out the `depslice` row | preservation of LLR-008 / invariant 12 (DDD-001 entry of 2026-12-01, point 2) |
| `src/tools/orientation.test.ts`, `src/tools/run-role.test.ts` | the two expectations LLR-035 names, changed as its correction says | LLR-035 |
| `src/core/depgraph.test.ts`, `src/tools/depgraph.test.ts` (new) | the oracles | LLR-031 … LLR-035 |
| `package.json`, `package-lock.json` | `typescript` from devDependencies to dependencies (root entry lists, the `dev` flag) | D-1; task.md, Files extended for it |

Records: DDD-001 entry (B-T-023-1 correction; the accounting consequence), LLR-035 correction (fixture facts, the live
count with the extended Files), ledger `src.md` entry.

### Checks

1. Full suite. EXECUTED. `npm test`. Expected: every suite passes, only the two named expectations changed. Actual:
   29 suites, 351 tests passed, exit 0. Output: `process/verification/outputs/T-023/npm-test.txt`.
2. Types. EXECUTED. `npm run typecheck`. Expected: exit 0. Actual: exit 0. Output:
   `process/verification/outputs/T-023/typecheck.txt`.
3. Live whole graph against the baseline. EXECUTED. `npm run -s asdlc -- depgraph`, then the comparison script in the
   check output. Expected: the 15 modules of LLR-031, the 39 edges of baseline §3, the reach of every module as in
   baseline §7, the scope line, no incompleteness line, exit 0, git status unchanged, the same bytes on a second run.
   Actual: all as expected (15 modules, 39 = 39 edges, reach equal for every module, `src/core` 13 of 14, no
   incompleteness line, exit 0, status same, cmp byte-identical). Outputs:
   `process/verification/outputs/T-023/live-depgraph.txt`, `process/verification/outputs/T-023/live-check.txt`.
4. Live slices. EXECUTED. `npm run -s asdlc -- depgraph --around` with `src/tools/orient.ts`, `src/core/`, `process/`.
   Expected (LLR-035 oracle): `src/tools` used by `src/cli`; `src/core` and `src/core/lexmap` touched, used by the 11
   and the 3 modules; `process/` names no module; exit 0 each. Actual: as expected. Output:
   `process/verification/outputs/T-023/live-around.txt`.
5. Live pack. EXECUTED. `npm run -s asdlc -- orient --role builder --task T-023 --purpose implement`. Expected: one
   `depslice` row in the accounting; no "not built yet" notice. Actual: the row
   `depslice,(asdlc depgraph --around src/ package.json package-lock.json: facts)`, 15 touched modules (`.` named by
   `package.json`; see LLR-035's correction), no such notice. Output:
   `process/verification/outputs/T-023/live-orient-depslice.txt`.
6. D-1 with production dependencies only. EXECUTED. A copy of the tree in a temporary `T-023-omitdev-*` directory
   (removed): `npm ci --offline`, `npm run build`, `rm -rf node_modules`, `npm ci --omit=dev --offline`, then
   `node dist/cli/asdlc.js depgraph --around src/core/depgraph.ts --root <repo>`. Expected: no jest, no tsx; the
   command runs. Actual: jest and tsx absent, typescript present; the slice of `src/core` printed; exit 0. Output:
   `process/verification/outputs/T-023/omit-dev-run.txt`.

### Requirement results (each by the unit tests in check 1, unless named)

| Obligation | Result | Evidence |
|---|---|---|
| LLR-031 files, test files, modules | PASS | `src/core/depgraph.test.ts` (LLR-031 block); `src/tools/depgraph.test.ts` (fixture of LLR-031: 6 modules, 3 test files); check 3 |
| LLR-032 forms, resolution, counterexamples, template substitutions, non-literal reports | PASS | `src/core/depgraph.test.ts` (resolution table); `src/tools/depgraph.test.ts` (each form, templates, JSX, regex, JSDoc, backtick, bad.ts); check 3 (39 edges, `${sessionId}`/`FAKE_REPLAY`/JSDoc not reported) |
| LLR-033 chain, cycle, diamond, lower bound | PASS | `src/core/depgraph.test.ts`; check 3 (reach equal to baseline §7) |
| LLR-034 output, order, scope and incompleteness lines, unknown, empty, unreadable, idempotent, exit 0 | PASS | both test files; check 3 |
| LLR-035 path naming, slice, outside dependents, incoming non-literal, orient delivery and notices | PASS | both test files; checks 4, 5 |
| D-1 as corrected (plain string literal only) | PASS | `src/tools/depgraph.test.ts` (`a/backtick.ts`: three `null`, three reports); check 6 |
| D-3 syntax errors reported and counted | PASS | `src/tools/depgraph.test.ts` ("D-3") |
| Preservation: other suites, run-role's "already completed" for a repeated builder request | PASS | check 1 (`run-role-restart.test.ts` passes unchanged); `src/tools/depgraph.test.ts` (accounting test) |

Coverage of changed lines (level B) is NOT RUN: no coverage tool runs in this repository yet (T-028). Unreadable-file
test is skipped when the tests run as root (they did not here).

Not in this run: `README.md` and `template/process/tools/README.md` do not mention `depgraph`; neither is in `Files`.
