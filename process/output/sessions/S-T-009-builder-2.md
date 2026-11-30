Task: T-009

What was done: The builder implemented the run time limit as a notice rather than a kill, added `asdlc stop <runId>`, and added tests and evidence. The builder committed the changes as `46fcc4f` on `main`, not pushed. The builder also recorded finding F-023 and updated the T-009 build report and source ledger.

Checks the builder says it ran:
- Baseline `npm test`: 253 tests passed; the output was not stored.
- Full `npm test`: 278 tests passed; `process/verification/outputs/T-009/implement-npm-test.txt`.
- An earlier full-suite run had one lock-renewal race failure; `process/verification/outputs/T-009/implement-npm-test-run1-renewal-race.txt`.
- `npm run typecheck` and `npm run build`: both exited 0; `process/verification/outputs/T-009/implement-typecheck-build.txt`.
- Three timing-sensitive test files, repeated five times: 23 tests passed on each repeat; `process/verification/outputs/T-009/implement-repeat-timing.txt`.
- End-to-end run through the real CLI and Claude adapter with a fake provider: the builder reports the notice, successful stop, cancelled outcome, stopped provider, and released locks; `process/verification/outputs/T-009/implement-e2e-stop.txt`, script at `process/verification/outputs/T-009/implement-e2e-stop.sh`.
- Codex adapter stop test with a child process: the call did not end within 20 seconds; `process/verification/outputs/T-009/adapter-stop-grandchild.txt`.

Open items and stop conditions:
- F-023: Codex, Antigravity, and Copilot adapters signal only their direct child. A running child can keep a stopped provider call open; the proposed fix is a separate task.
- F-022: `PROCESS.md` §11 still says “role timeout 20 min” and needs the manager’s edit.
- The builder reports no `DECISION_REQUIRED` block.

Claims a reviewer should verify: The builder reports that lock-renewal failures are now caught and that `run-role` imports the activity-log reader from an adapter module. The builder notes that SIGTERM before the provider call and a run longer than the old five-minute deadline were checked by inspection, not by tests.
