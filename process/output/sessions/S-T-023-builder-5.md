Task: T-023

What was done: The run inspected the T-023 reviews and source, implemented the dependency graph in `src/core/depgraph.ts` and file-reading support in `src/tools/depgraph.ts`, then added the CLI command and orient’s `depslice` selector. It adjusted the repeated-builder-request comparison so the computed slice does not make an otherwise identical request appear new. It added tests, moved TypeScript to runtime dependencies, and appended entries to the design, requirement, source-ledger, and build-progress records. The run committed these changes as `052bc76`.

Checks the run says it ran:
- `npm test`: 29 suites and 351 tests passed. Evidence: `process/verification/outputs/T-023/npm-test.txt`.
- `npm run typecheck`: exit 0. Evidence: `process/verification/outputs/T-023/typecheck.txt`.
- Live dependency graph, slices, and orient pack checks: reported as matching the baseline and expected results. Evidence: `live-depgraph.txt`, `live-check.txt`, `live-around.txt`, and `live-orient-depslice.txt` under `process/verification/outputs/T-023/`.
- Production-dependency-only run: reported exit 0. Evidence: `process/verification/outputs/T-023/omit-dev-run.txt`.

Open items, stop conditions, and DECISION_REQUIRED blocks: Changed-line coverage was not run; the report says no coverage tool is available yet (T-028). `README.md` and `template/process/tools/README.md` do not mention `depgraph` and were outside the task’s files. The run says `runs/T-023-builder-5.md` remains uncommitted.

Claims for a reviewer to verify: The live graph comparison, production-only run, and test/typecheck results are stated in the transcript with evidence paths. The transcript also says the working tree is clean after commit, but does not name a stored output for that claim.
