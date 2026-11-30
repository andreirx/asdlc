Task: T-008

What was done: The reviewer reported that the required `orient` command failed because `tsx` could not create its IPC socket in the sandbox. The reviewer then inspected the supplied pack, source, tests, and stored evidence without changing files. A cache-disabled `orient` command succeeded. The reviewer found that the bounded reporting changes satisfy LLR-020 and LLR-021 at the printed orientation boundary, but that `run-role` does not deliver the new “Not resolved” notices. The review escalated this as a scope decision and recommended deciding whether to defer headless delivery or include notices in supplied role context.

Checks the role says it ran:
- `npm run typecheck` — exit 0.
- Candidate calculation and direct policy assertions — passed, including 18 acceptance combinations, level-D exclusion, token boundaries, and omission of unresolved notices from delivered content.
- `TSX_DISABLE_CACHE=1 node --import tsx src/cli/asdlc.ts orient --role reviewer --task T-008` — exit 0.
- Stored builder evidence inspected: `gate-tests-before-fix.txt`, `orient-tests-on-baseline.txt`, `gate-tests-after-fix.txt`, `test.txt`, `typecheck.txt`, and `live-orient-manager-T-008.txt`, under `process/verification/outputs/T-008/`.
- Filesystem-writing Jest fixtures were not rerun under the read-only posture; those execution claims rely on builder evidence.

Open items and stop conditions:
- “Headless delivery — UNRESOLVED.”
- `DECISION_REQUIRED`: decide whether to defer headless delivery, deliver all unresolved notices through `run-role` (recommended), or deliver only possible-member notices.
- Generated impact coverage remains unverified because `process/verification/trace/T-008-impact.md` is missing.

Claims a reviewer should verify: No additional claims were listed without evidence paths.
