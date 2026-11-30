Task: T-008

What was done: The builder added `renderNotResolved` in `src/tools/orient.ts` and used it in both orientation output and the `run-role` task context. The builder added two provider-request tests for both LLR filename orders. The builder appended a revise-round report to `process/output/tasks/T-008/build-progress.md` and an entry to `process/output/ledger/src.md`, then committed as `ffdbe1d`. The builder did not commit `runs/T-008-builder-3.md`.

Checks the role says it ran:
- New test on baseline `fa0bb5e`: 2 failed at the notice-heading assertion; output: `process/verification/outputs/T-008/revise-run-role-test-on-baseline.txt`.
- `npm test -- src/tools/run-role.test.ts --verbose`: 11 passed; output: `process/verification/outputs/T-008/revise-run-role-tests.txt`.
- `npm run typecheck`: exit 0; output: `process/verification/outputs/T-008/revise-typecheck.txt`.
- `npm test`: 24 suites and 253 tests passed; output: `process/verification/outputs/T-008/revise-test.txt`.
- A live `run-role` launch was not run because it would call a real provider. The builder says the fake-provider test exercises `runRole` up to the provider port.

Open items and stop conditions: “Nothing is waiting on a decision.” The builder states F-017 still reads open and says headless delivery was the last part it was missing, so it can be closed. The builder also notes `task.md` names no `Tests`; it lists `src/tools/gate.test.ts`, `src/tools/orientation.test.ts`, and `src/tools/run-role.test.ts` as the tests.
