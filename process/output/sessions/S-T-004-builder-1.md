Task: T-004

What was done: The builder wrote six requirements, LLR-009 through LLR-014, for the level-C gate and committed them as `4a40431`. The commit contains only those six LLR files. The builder left the new `process/output/tasks/T-004/runs/` folder uncommitted.

Checks the role says it ran:
- `orient --role reviewer --task T-004` listed LLR-009 through LLR-014. Evidence was not stored.
- No tests ran because the round produced no code.

Open items, stop conditions and DECISION_REQUIRED blocks:
- `T-004/task.md` has no `Tests:` line. The builder states that the manager must add one before implementation.
- The builder states that the next step is to launch the builder with purpose `implement`.
- No `DECISION_REQUIRED` block.

Claims a reviewer should verify: None stated.
