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
