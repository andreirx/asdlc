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

## Run T-023-builder-6 (purpose revise), 2026-12-01 — after R-T-023-1

Baseline: HEAD e2658cf. Pre-existing change, not mine: `process/output/tasks/T-023/runs/T-023-builder-6.md` (the run
record, untracked). Input: `process/verification/reviews/R-T-023-1.md` (Result: revise, six changes, all taken whole;
task.md, disposition of R-T-023-1).

The rule that closes the class of the six changes: **every output of depgraph states only what was established, about
the repository root, and says what it could not establish.** That is: files are read only inside the repository
(1); facts are given only for a repository root (2); a path or specifier keeps its meaning (directory, `..`) while it
is matched (3); a count says what it counts (4); an exception to "the same request" is as narrow as its reason and
the notice names it (5); every output, early returns included, carries the scope statement and what applies (6).

### Changes, each with where it is and its test

| # | Change | Where | Test |
|---|---|---|---|
| 1 | a listed file read only through a real path inside the repository; otherwise "it resolves outside the repository; not read", module kept, counted as incomplete | `src/tools/depgraph.ts` `readSourceFacts` | `src/tools/depgraph.test.ts` "R-T-023-1 change 1" (a symbolic link to a temporary file outside; graph and slice) |
| 2 | the root compared with `git rev-parse --show-toplevel` (real paths); otherwise `not-root`, no module listed, exit 0, both forms | `src/tools/depgraph.ts`; `SourceFacts` kind `not-root` in `src/core/depgraph.ts` | `src/tools/depgraph.test.ts` "change 2" (`--root <repo>/src`, whole and `--around`); `src/core/depgraph.test.ts` |
| 3 | a specifier ending in `/` (or `.`, `..`, `/.`, `/..`) has only directory candidates; `--around` folds `.`/`..`, a path leaving the root names nothing, shown as given | `resolveRelative`, `modulesNamedBy` in `src/core/depgraph.ts` | `src/core/depgraph.test.ts` (`../pkg/` → `pkg/index.ts`, `../pkg` → `pkg.ts` unchanged; six path cases); `src/tools/depgraph.test.ts` (`src/d/../a/x.ts`, `../outside.ts`) |
| 4 | "N source files read" is the number of files read (`readFileCount` = the facts' read files) | `buildGraph`, `counts` | both test files: three listed, one unreadable → "2 source files read", in the graph and the slice |
| 5 | the `depslice` row left out of "the same request" for a builder only; the notice says when it changed | `accountingInputs`, `builderSliceRows` in `src/core/run-record.ts`; `src/tools/run-role.ts` | `src/tools/depgraph.test.ts` accounting test (builder equal, reviewer different); `src/tools/run-role.test.ts` new case; `run-role-restart.test.ts` unchanged and passing |
| 6 | `SCOPE` in the opening line of every output; no path given wins over every other early return; an empty source list names every path as naming no module; an unknown list judges none | `renderDepgraph`, `renderAround` | `src/core/depgraph.test.ts` "change 6" and the unknown/not-root/no-source texts; `src/tools/depgraph.test.ts` (no git with no path; empty repo with `docs/`) |

Also: `orient` passes the `unknown` reason as it is (it now covers the not-root case); `src/tools/orient.ts` one line.
Test expectations changed in this round, each because of the change named: the opening-line and line-index
expectations of my own T-023 tests (change 6: the scope moved into the opening line); the git message in the no-git
tests (change 2: `rev-parse` runs first). No expectation outside the T-023 test files changed; one test was added to
`src/tools/run-role.test.ts`.

Records: LLR-008 correction (the builder-only exception and its notice), LLR-034 correction (not-root, the read
count, the scope on every opening line), LLR-035 correction (path folding, early returns, the directory rule of
resolution), DDD-001 entry (flow steps 1–2), ledger `src.md` entry.

### Checks

1. Full suite. EXECUTED. `npm test`. Expected: all pass. Actual: 29 suites, 361 tests passed, exit 0. Output:
   `process/verification/outputs/T-023/npm-test-r6.txt`.
2. Types. EXECUTED. `npm run typecheck`. Expected: exit 0. Actual: exit 0. Output:
   `process/verification/outputs/T-023/typecheck-r6.txt`.
3. Live whole graph against the baseline. EXECUTED. `npm run -s asdlc -- depgraph`, then
   `python3 -I process/verification/outputs/T-023/compare-baseline-r6.py <output>`. Expected: 15 modules, the 39
   edges of baseline §3, reach as in §7, the scope in the opening line, no incompleteness line, git status unchanged,
   a second run byte-identical. Actual: all as expected. Outputs: `process/verification/outputs/T-023/live-depgraph-r6.txt`,
   `process/verification/outputs/T-023/live-check-r6.txt`, `process/verification/outputs/T-023/compare-baseline-r6.py`.
4. The review's reproductions, live. EXECUTED. `npm run -s asdlc -- depgraph --root src/core`; the same with
   `--around a/x.ts`; `--around src/tools/../core/depgraph.ts`; `--around ../outside.ts`; and the slices of round 5
   (`src/tools/orient.ts`, `src/core/`, `process/`, no path). Expected: not-root said, nothing listed (both forms);
   `src/core` touched; `../outside.ts` names no module; the round-5 slices unchanged; no path given said; exit 0 each.
   Actual: as expected. Output: `process/verification/outputs/T-023/live-around-r6.txt`. (A first attempt passed the
   words as one argument in zsh and got the usage text, exit 2; the stored output is the second attempt with the
   words split.)
5. Live pack. EXECUTED. `npm run -s asdlc -- orient --role builder --task T-023 --purpose revise`. Expected: the
   `depslice` row; no "not built yet". Actual: as expected, exit 0. Output:
   `process/verification/outputs/T-023/live-orient-depslice-r6.txt`.

NOT RUN: coverage of changed lines (level B): no coverage tool yet (T-028). The production-only install (round 5,
`omit-dev-run.txt`) was not repeated: this round changes no dependency.

## Run T-023-builder-7 (purpose revise), 2026-12-01 — after R-T-023-2

Baseline: HEAD 584a9ec. Pre-existing change, not mine: `process/output/tasks/T-023/runs/T-023-builder-7.md` (the run
record, untracked). Input: `process/verification/reviews/R-T-023-2.md` (Result: revise; changes 3 to 6 of R-T-023-1
confirmed; two corrections, both taken; scope frozen, task.md).

The rule that closes the class (path checks that judge text instead of meaning): **a path is judged by its
components and kept as given; each step of the check that fails names itself.**

| # | Correction | Where | Test |
|---|---|---|---|
| 1 | outside = an absolute relative path, or `..` as the first component; `..shared` is inside | `inside`, `src/tools/depgraph.ts` | `src/tools/depgraph.test.ts` "R-T-023-2 … correction 1": six unit cases of `inside`; a repository with `..shared/x.ts` importing `b`: the edge is in the graph and in the slice, no "outside", no incompleteness |
| 2 | the root's real path, git's root (only the line end removed), and the real path of git's root are three steps with three reasons | `readSourceFacts`, `src/tools/depgraph.ts` | "correction 2": a repository at `…/repo ` (trailing space) gives its graph; a missing root says "the root … cannot be resolved (ENOENT …)" and not git; a subdirectory still gives no graph |

Checks:

1. The new tests fail before the fix. EXECUTED. A temporary worktree of HEAD (`/tmp/T-023-base`, removed), the round-7
   test file copied in, `inside` exported there with its logic unchanged, `jest … -t 'R-T-023-2'`. Expected: both
   fail, for the reviewer's reasons. Actual: correction 1 fails at `inside('/repo', '/repo/..shared/x.ts')` (false);
   correction 2 fails with "git rev-parse --show-toplevel failed: ENOENT … realpath '…/repo'" (the space dropped, the
   step mislabeled). Output: `process/verification/outputs/T-023/before-fix-r7.txt`.
2. Full suite. EXECUTED. `npm test`. Expected: all pass. Actual: 29 suites, 363 tests, exit 0. Output:
   `process/verification/outputs/T-023/npm-test-r7.txt`.
3. Types. EXECUTED. `npm run typecheck`. Expected: exit 0. Actual: exit 0. Output:
   `process/verification/outputs/T-023/typecheck-r7.txt`.
4. Live graph against the baseline. EXECUTED. `npm run -s asdlc -- depgraph`, then the stored comparison script.
   Expected: 15 modules, 39 edges, reach as in §7, no incompleteness line, git status unchanged. Actual: as expected.
   Outputs: `process/verification/outputs/T-023/live-depgraph-r7.txt`, `process/verification/outputs/T-023/live-check-r7.txt`.
5. The review's root cases, live. EXECUTED. `npm run -s asdlc -- depgraph --root ./T-023-no-such-directory`;
   `--root src/core`, whole and `--around`. Expected: "cannot be resolved (ENOENT …)" for the first; "not the root"
   for the others; exit 0 each. Actual: as expected. Output: `process/verification/outputs/T-023/live-root-r7.txt`.

NOT RUN: coverage of changed lines (no coverage tool yet, T-028). `orient`'s own `within` has the same text-prefix
test (`src/tools/orient.ts` line 52); the review says changing it is not required here, and the scope is frozen, so it
is noted in the ledger and not changed.
