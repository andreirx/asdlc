Task: T-004

What was done: The builder revised the gate after review R-T-004-1. The builder added rules for newest-record judgment and for unreadable prerequisites, added tests, appended dated corrections to LLR-009 through LLR-014, and updated the task report and source ledger. The builder committed the changes in `e407756` and `1b1d0dc`.

Checks the builder says it ran:
- `npm run typecheck`: 0 errors, exit 0. Evidence: `process/verification/outputs/T-004/revise-1-typecheck.txt`.
- `npm test`: 19 suites and 183 tests passed, exit 0. Evidence: `process/verification/outputs/T-004/revise-1-test.txt`.
- `npm test -- src/tools/gate.test.ts --verbose`: 62 tests passed. Evidence: `process/verification/outputs/T-004/revise-1-test-T-004-cases.txt`.
- Mutation checks: each correction’s tests failed when that correction was undone; the source file was restored byte-for-byte. Evidence: `process/verification/outputs/T-004/revise-1-mutations.txt`.
- `npm run asdlc -- trace --task T-004`: all six LLRs linked, exit 0. Evidence: `process/verification/outputs/T-004/revise-1-trace-T-004.txt`.
- `npm run -s asdlc -- gate --task T-004 --enforce`: no findings, exit 0; R-T-004-1 listed as stale. Evidence: `process/verification/outputs/T-004/revise-1-gate-T-004.txt`.

Open items and limits, as stated: LLR-013’s waiver rule changed; the reviewer should confirm this change. A decision with no header is treated as possibly applying to this task only when its text names the task ID. R-T-004-1 is stale because this round changed the candidate. The builder reports that `process/input/human-2026-11-30-16-30.txt` and `runs/T-004-builder-3.md` were untracked and not theirs. No `DECISION_REQUIRED` was reported.

Run record: `process/.local/transcripts/T-004-builder-3.md`. Role: bookkeeper. Provider and model: unknown in the supplied context. Start: unknown. End: unknown. How the run ended: the supplied builder transcript says it completed; bookkeeper run details are unknown. Files read and edited: the supplied transcript describes reads of `src/core/gate.ts` and changes to `src/core/gate.ts`, `src/tools/gate.ts`, `src/tools/gate.test.ts`, LLR-009 through LLR-014, `build-progress.md`, and `ledger/src.md`, plus stored verification outputs. Number of commands: unknown.
