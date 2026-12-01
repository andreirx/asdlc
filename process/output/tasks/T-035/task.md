# T-035 — The reviewer's diff covers the task's Files

HLR: HLR-000
Depends on: T-025
Files: src/tools/orient.ts src/tools/orientation.test.ts src/tools/start-commit.test.ts process/prompts/packs.md template/process/prompts/packs.md
Must not change: process/input/
Tests: src/tools/orientation.test.ts src/tools/start-commit.test.ts

Finding F-035. `orient`'s `diff` selector gives the tracked changes of the whole repository since the task's start
commit. For a long task the pack is then larger than the provider accepts (T-024, third review), and it holds the
changes of other tasks. Wanted: the tracked part of the diff is limited to the task's `Files`, as the untracked part
already is; a task with no readable `Files` keeps today's behaviour and says so. `packs.md` says what the diff is.
Exit: a test with a change inside and a change outside `Files`; the reviewer's pack of T-024 is built and is under
the size the provider refused.

2026-12-01, the manager: F-036 — `src/tools/start-commit.test.ts` holds tests that LLR-046 changes; it is added to `Files`.

2026-12-01, the manager: the design after challenge and rebuttal — C-T-035-1 agrees with D-1, D-3, D-4 and challenges one point of D-2; B-T-035-1 concedes it: the untracked half also leaves out task status files. The builder implements DDD-004 with that correction and appends it as a dated entry. Design approval is not asked now (DEC-012).
