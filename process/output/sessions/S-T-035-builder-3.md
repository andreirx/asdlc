Task: T-035

What was done: The builder implemented LLR-046 in `src/tools/orient.ts`. The diff now includes tracked and untracked changes within the task’s `Files`, excludes task `status.md` files, and reports when no usable `Files` path means the diff covers the whole repository. The builder added tests, updated both `packs.md` copies, and appended dated entries to DDD-004 and LLR-046. The builder recorded the test report and verification outputs. The builder committed the changes as `4a73de3` and left the run record uncommitted.

Checks the builder says it ran:
- New tests against the old code: 6 new cases failed for the intended reasons; 19 existing cases passed. Evidence: `process/verification/outputs/T-035/baseline-new-tests-fail.txt`.
- `npm test`: 34 suites and 479 tests passed, exit 0. Evidence: `process/verification/outputs/T-035/test-full.txt`.
- `npm run build` and `npx tsc --noEmit -p .`: both exit 0. Evidence: `process/verification/outputs/T-035/build.txt`.
- Live reviewer pack for T-024: diff was 252,884 bytes; pack was 410,811 bytes; delivered text was 411,656 characters. Evidence: `process/verification/outputs/T-035/live-orient-T-024.txt`.
- The two `packs.md` copies matched. Evidence: `process/verification/outputs/T-035/packs-diff.txt`.
- `asdlc doctor` reported “1 of 11 prompts differ from their recorded digests.” Evidence: `process/verification/outputs/T-035/doctor.txt`.

Open items and stop conditions:
- “`process/VERSION` is stale. It records the old digest of `packs.md`, which is why `doctor` reports the mismatch. The file is not in `Files`, so I did not refresh it.”
- “LLR-046 has a second correction. P-3 now says an untracked `status.md` is never delivered. That narrows the text the req-verifier passed in V-req-T-035-1, and the rebuttal (B-T-035-1) asks for it to be checked again.”
- “One part of F-035 is not done. The second point, where `run-role` warns before it sends a pack that is too large, is not part of T-035.”
- “No `DECISION_REQUIRED`.”

Claims for reviewer verification:
- The transcript states that 40 tests pass, but names no evidence path for that specific result.
- The transcript states that the run record `T-035-builder-3.md` is uncommitted.
