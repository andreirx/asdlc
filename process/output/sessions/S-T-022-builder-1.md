Task: T-022

What was done: The builder checked the template and task records, wrote `process/output/llr/LLR-030.md` and `process/output/findings/F-028.md`, added a template ledger entry, stored baseline install output, and wrote the T-022 test report. The builder committed these changes as `db31609` on `main` and reported that no product file changed.

Checks the builder says it ran:
- Fresh-target baseline install and search. The builder reports `init` exited 0, installed 38 files, and the target’s `AGENTS.md` contains the repository-only `npm run asdlc -- orient …` instruction. Evidence: `process/verification/outputs/T-022/specify-baseline.txt`.
- Source inspection found `AGENTS.md` and `template/AGENTS.md` identical, `AGENTS.md` marked as owner-owned in `src/tools/init.ts:33`, and no test that reads the parenthesis.
- Tests, typecheck, and gate were not run because no code changed.

Open items and stop conditions:
- `F-028` reports another target command-text issue in `template/process/tools/README.md:17`; that file is outside T-022’s Files list. The finding proposes adding it to T-022 or assigning a separate task.
- The builder reports that `README.md:137` lists the defect as a limit and is outside this task’s scope.

Claims a reviewer should verify: The builder reports the commit and changed-file list; this transcript does not independently verify them.
