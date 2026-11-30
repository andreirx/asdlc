Task: T-004

What was done: The builder wrote the pure gate policy in `src/core/gate.ts`, added file and git access in `src/tools/gate.ts`, and wired `gate` and `trace` into the CLI. The builder added tests, made corrections found during testing, recorded the test report and source ledger, and committed the changes as `bbc3840` and `0457112`.

Checks reported by the builder: `npm run typecheck` passed with 0 errors (`process/verification/outputs/T-004/typecheck.txt`). `npm test` passed with 143 tests (`process/verification/outputs/T-004/test.txt`). The task tests passed with 22 tests (`process/verification/outputs/T-004/test-T-004-cases.txt`). Planted mutations caused the related tests to fail (`process/verification/outputs/T-004/planted-mutations.txt`). The builder also reported successful end-to-end gate and trace runs (`process/verification/outputs/T-004/gate-T-004.txt`, `gate-T-004-after-commit.txt`, and `trace-T-004.txt`).

Open items, stop conditions, and DECISION_REQUIRED blocks: The builder reported that `task.md` has no `Tests:` line, so the trace output is `unknown`; adding `Tests: src/tools/gate.test.ts` is left to the manager. The builder reported that reverse trace, level against reach, config parity, failure modes, and review impact-set coverage are not built because they are not level-C checks. The builder reported no `DECISION_REQUIRED` block.

Claims for reviewer verification: The final report claims five level-C planted defects are reported with `--enforce` exit 1, and four format cases exit 0. It also reports that the committed-tree gate run had no findings and exit 0. The transcript records those commands and outputs under `process/verification/outputs/T-004/`.
