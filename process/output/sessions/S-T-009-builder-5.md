Task: T-009

What was done: The run record says the builder revised T-009 for round 3 after R-T-009-3, with scope frozen to option 1. `asdlc stop` now prints the run record path and recorded outcome for outcomes other than `cancelled`. Exit codes and process control are unchanged. The builder updated related comments, tests, the task build report, and the source ledger, then committed the changes as `6bfe720` on `main`, not pushed.

Checks the run says it ran:
- `npm test`: 27 suites and 282 tests passed. Evidence: `process/verification/outputs/T-009/revise3-npm-test.txt`.
- `npm run typecheck` and `npm run build`: both exited 0. Evidence: `process/verification/outputs/T-009/revise3-typecheck-build.txt`.
- End-to-end stop script: reported as expected. Evidence: `process/verification/outputs/T-009/revise3-e2e-stop.txt`.

Open items, stop conditions, and decisions quoted:
- “The path the review traced from the code — the Codex adapter stops its provider, then fails to write its log, and `run-role` records `failed` — has no test.”
- “F-022: the `PROCESS.md` §11 wording.”
- “F-023: Codex, Antigravity and Copilot do not stop a provider's child process.”
- “Review R-T-009-1 item 3, which the manager left out.”
- “The disposition says no further builder round runs on this task for this class of wording; anything a later review finds in it goes to a follow-up finding.”
- “No `DECISION_REQUIRED`.”

Claims a reviewer should verify: None stated without an evidence path.
