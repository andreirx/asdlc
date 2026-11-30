Task: T-007

What was done: The builder completed the specify run and committed `6c0c8bd` with LLR-015–LLR-017, a dated correction to LLR-004, and finding F-018. The run record is `process/output/tasks/T-007/runs/T-007-builder-1.md`; it contains the context accounting.

Checks stated in the transcript: No tests were run because this was a specify run with no code changes. The builder reported the commit and a clean working tree.

Open item, quoted from the run: “Before the build run, three things for the manager (all in F-018):” the manager’s response is recorded in T-007’s status log, including the `PROCESS.md` edits and the manually recorded start commit. The transcript also notes that `/api/diff` and lexmap hints still compare against `HEAD`; that behavior is outside T-007’s stated exit criterion.

The orient command could not run in this environment: `tsx` failed to create its IPC socket (`listen EPERM`).
