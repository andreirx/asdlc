Task: T-022

Run record: `process/output/tasks/T-022/runs/T-022-builder-2.md`

Role: builder. Provider: claude. Model: claude-opus-5-5. Started 2026-12-01T12:49:34.548Z; ended 2026-12-01T12:50:55.416Z; ended completed.

What was done: The run changed `template/AGENTS.md`, both tools READMEs, and the template ledger. It recorded the checks and outcomes in `process/output/tasks/T-022/build-progress.md`, then committed the changes as `4ddd885` on `main`. The run record remains uncommitted.

Checks the run says it ran:
- Fresh-target install, searches, and `doctor`: PASS. Evidence: `process/verification/outputs/T-022/implement-install.txt`.
- Scope inspection: PASS. No evidence path named.
- `npm run typecheck`: PASS. Evidence: `process/verification/outputs/T-022/implement-typecheck.txt`.
- `npm test`: PASS; 27 suites and 306 tests. Evidence: `process/verification/outputs/T-022/implement-test.txt`.

Open items and stop conditions:
- “NOT RUN: `input/procedure.md` test phase — this repository's `procedure.md` is still the skeleton (no command defined); `npm test` and `npm run typecheck` stand for it, as in earlier tasks. Gate: the manager's step.”
- “For the manager: `README.md` line 137 (Limits) names T-022 and is no longer true after this change; `README.md` is not in T-022's Files. F-028's status line is the manager's to close.”

Claims a reviewer should verify: The run says the scope inspection passed without naming an evidence path. It says the install check found four `npm run` lines, all appropriately identified; verify this against the stored install output.
