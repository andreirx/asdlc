Task: T-014

What was done: The builder rewrote `README.md` to cover installation, directed mode, pull mode, and limits. It committed the README in commits `839c3d8` and `78e770d`. It then added the test report, stored outputs, and finding F-025 in commit `7ec70c4`. The builder reported that the changes are on `main` and were not pushed. The only untracked file was the runner’s record, `process/output/tasks/T-014/runs/T-014-builder-2.md`.

Checks the builder says it ran:
- Installation end to end: PASS. Evidence: `process/verification/outputs/T-014/install-end-to-end.txt`.
- README commands and flags against usage text: PASS. Evidence: `process/verification/outputs/T-014/usage.txt` and `process/verification/outputs/T-014/commands-in-usage.txt`.
- Modes against `PROCESS.md` §6: PASS by inspection. Evidence: `process/output/tasks/T-014/build-progress.md`.
- Task limits against task states at the implementing commit: PASS. Evidence: `process/verification/outputs/T-014/limits-task-states.txt`.
- Old README counterexample: the builder says `git show 8968cd8:README.md` had no installation, mode, or limits sections. No evidence path was named.
- `npm run build`: the builder says it passed in the clone. Evidence: `process/verification/outputs/T-014/install-end-to-end.txt`.

Open items and stop conditions:
- The test phase in `process/input/procedure.md` was not run because it is a blank skeleton with no test command.
- Finding F-025 records an adjacent template defect: `AGENTS.md` tells target repositories to run `npm run asdlc -- orient …`, but the builder says that script exists only in the asdlc repository. The template was left unchanged because it is outside T-014’s scope.
- The builder says F-017 and F-016 item 2 are fixed by accepted tasks but their status lines remain open.
- No `DECISION_REQUIRED` block was stated.

Claims a reviewer should verify: The builder reported the three commits and their contents, the test outcomes and evidence paths, that F-025 was filed, and that only the run record remained untracked.
