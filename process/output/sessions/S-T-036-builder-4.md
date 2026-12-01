Task: T-036

What was done: The run record is `process/output/tasks/T-036/runs/T-036-builder-4.md`; it holds the context accounting. Role: builder; provider and model: claude, claude-opus-5-5. Started 2026-12-01T16:53:27.922Z, ended 2026-12-01T16:59:07.336Z; the run completed. The transcript reports these actions in order:

- Read the prior challenge and rebuttal, then edited tests in `orientation.test.ts`, `start-commit.test.ts`, and `run-role.test.ts`.
- Ran the new tests against the unchanged implementation. The recorded Jest summary was 15 failed and 40 passed; the transcript says the shell did not capture the exit status.
- Changed `src/tools/orient.ts` to deliver the diff item as commands, basis, Files, and digest; updated both copies of the pack and reviewer prompts; appended a correction to DDD-005.
- Ran typecheck, targeted tests, full tests, build, live orientation checks, doctor, and prompt-copy comparisons.
- Appended the test report to `build-progress.md` and an entry to `process/output/ledger/src.md`.
- Committed the changes as `38baf52`. The transcript does not state the number of commands.

Checks the run says it ran:

- Changed tests against unchanged code: 15 failed, 40 passed, for the intended reasons. Evidence: `process/verification/outputs/T-036/baseline-new-tests-fail.txt`. Exit status was not captured.
- Full test suite: 34 suites, 482 tests passed, exit 0. Evidence: `process/verification/outputs/T-036/test-full.txt`.
- Typecheck and build: both exit 0. Evidence: `process/verification/outputs/T-036/build.txt`.
- Prompt copies: both pairs matched, exit 0. Evidence: `process/verification/outputs/T-036/doctor.txt`.
- Live T-024 reviewer pack: reported size reduction from 412,353 to 160,427 bytes; diff item from 252,884 to 831 bytes. The two commands reportedly exited 0. Evidence: `process/verification/outputs/T-036/live-orient-T-024.txt`.
- Targeted tests: the transcript reports the T-035 block and later `start-commit.test.ts` checks passed; the full-suite output is cited in the run report.

Open items and stop conditions:

- `process/VERSION` still has old prompt digests; `doctor` reports “2 of 11 prompts differ.” The transcript says `VERSION` is outside the task’s Files and the manager needs to refresh it.
- Changed-line coverage was not measured.
- The untracked runner record `process/output/tasks/T-036/runs/T-036-builder-4.md` was left for the operator.

Claims for a reviewer to verify: The transcript says the run record is untracked and was left for the operator.
