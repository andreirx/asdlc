Task: T-004

What was done: The builder inspected the tree and trace code, then updated `src/core/gate.ts` so unreadable LLR records are always listed as unknown and make the trace check unknown unless readable evidence already gives a finding. The trace output now retains known links and shows unreadable LLRs as possible members. The builder added three regression tests, verified that each fails when its corresponding fix is reverted, and restored the source. The builder audited key-based set gathering in the gate and trace, filed F-017 for the similar `orient` behavior, appended dated corrections to LLR-009 and LLR-011, updated the task build report and source ledger, stored validation outputs, and committed the change in `102d424` and `e62a372`.

Checks the role says it ran:
- `npm run typecheck`: 0 errors; output `process/verification/outputs/T-004/revise-2-typecheck.txt`.
- `npm test`: 19 suites and 186 tests pass; output `process/verification/outputs/T-004/revise-2-test.txt`.
- `npm test -- src/tools/gate.test.ts --verbose`: 65 tests pass; output `process/verification/outputs/T-004/revise-2-test-T-004-cases.txt`.
- Mutation checks: each new test fails when its corresponding fix is undone; source restored and compared identical; output `process/verification/outputs/T-004/revise-2-mutations.txt`.
- `npm run asdlc -- trace --task T-004`: six LLRs linked; output `process/verification/outputs/T-004/revise-2-trace-T-004.txt`.
- `npm run asdlc -- gate --task T-004 --enforce`: no findings, exit 0; output `process/verification/outputs/T-004/revise-2-gate-T-004.txt`.

Open items and stop conditions: F-017 proposes a follow-up task for `orient`, whose selectors omit records with unreadable selecting keys. No `DECISION_REQUIRED` block.

Claims a reviewer should verify: The transcript reports that the gate audit covered every `headerValue`, `headerList`, and `roleOf` call in `src/core/gate.ts` and `src/tools/gate.ts`; that the mutation runs each failed for the intended regression; and that the gate command reported no findings and exited 0. The transcript says `process/input/human-2026-11-30-16-42.txt` and `runs/T-004-builder-4.md` were pre-existing and left untracked.
