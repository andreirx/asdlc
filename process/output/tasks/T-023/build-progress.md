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
