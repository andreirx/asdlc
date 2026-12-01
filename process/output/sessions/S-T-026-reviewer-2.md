Task: T-026

What was done: The reviewer re-checked the T-026 revision, ran `npm run -s typecheck`, inspected stored revision evidence, and used read-only probes to test gate behavior for unreadable run records. The reviewer returned two required corrections in `src/core/gate.ts`: report an unreadable placing run as unknown rather than as no placer, and list an unreadable builder conversation even when no placing run exists.

Checks the reviewer says it ran:
- `npm run -s typecheck` — exit 0. No evidence path was named.
- Read-only independence checks for T-023, T-024, T-025, T-035, and T-036 — passed. No evidence path was named.
- Read-only probes for T-026 and simulated read failures — findings described in the review record; no evidence path was named.
- The reviewer inspected stored evidence: `process/verification/outputs/T-026/revise-1-baseline.txt`, `revise-1-test-full.txt`, and `revise-1-live-gate.txt`. The reviewer reports eight baseline failures and one preservation pass, 511 passing tests in 34 suites, and successful builder CLI checks. These are stored builder evidence, not checks run by the reviewer.

Open items and stop conditions: The reviewer requires the two corrections above and side-by-side tests for unreadable versus absent placing runs, plus an assertion that the no-placer case lists both builder `Model` and `Conversation` once while retaining the finding. Changed-line coverage remains unverified. The full suite and writing CLI were not rerun in the read-only checkout.

Claims for reviewer verification: The transcript says `process/verification/outputs/T-026/revise-1-typecheck.txt` exists, but does not name it as evidence for the reported independent typecheck result. The reviewer’s other independent check and probe results also have no named evidence paths.
