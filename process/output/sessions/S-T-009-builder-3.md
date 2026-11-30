Task: T-009

What was done: The builder revised round 1 of T-009 after review R-T-009-1. The builder changed `stopRun` so it reports what it will stop before sending a signal and reports the run record’s outcome afterward. The builder changed the notice refresh to write a temporary file and rename it into place. The builder removed the adapters’ unused default timeout setting. The builder changed lock renewal handling so in-flight renewals settle before lock release and failures are reported through stderr and the finished run record. Review item 3 was left out, as the disposition directed.

Checks the role says it ran:
- `npm test`: 27 suites and 282 tests passed. Evidence: `process/verification/outputs/T-009/revise1-npm-test.txt`.
- `npm run typecheck` and `npm run build`: both exited 0. Evidence: `process/verification/outputs/T-009/revise1-typecheck-build.txt`.
- The three timing-sensitive test files, repeated five times: 27 tests passed each time. Evidence: `process/verification/outputs/T-009/revise1-repeat-timing.txt`.
- End-to-end stop script: the role reports the stop message appeared before the result, the outcome was `cancelled`, stop exited 0, the provider process ended, and no locks remained. Evidence: `process/verification/outputs/T-009/revise1-e2e-stop.txt`.

Open items, stop conditions and DECISION_REQUIRED blocks:
- Review item 3 remains open, as directed by the disposition.
- F-022 (`PROCESS.md` §11 wording) and F-023 (Codex, Antigravity, and Copilot do not stop a provider’s child process) are unchanged.
- No `DECISION_REQUIRED` block.

Claims a reviewer should verify: The builder reports the end-to-end results listed above; verify them against the named evidence file.
