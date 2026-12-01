Task: T-035

What was done: The challenger reviewed DDD-004 and recorded assessments for decisions D-1 through D-4. The review found that the untracked-file filter can include a readable, untracked `status.md` inside scope. It recommended reusing `inFilesScope`, explicitly excluding task status files in scoped and fallback modes, adding checks for tracked and untracked status files, and reconciling the design note and P-3 wording. The review also stated that the supplied task context did not identify the candidate revision.

Checks the role says it ran:
- The normal orientation command failed because `tsx` could not create its IPC socket. Retried with `TSX_DISABLE_CACHE=1`; orientation completed and the six-file pack matched the supplied digests. No evidence path was named.
- Inspected source, tests, process records, and the stored design probe. No tests were run. The review record is `process/output/tasks/T-035/runs/T-035-challenger-1.md`.

Open items, stop conditions and DECISION_REQUIRED blocks: The review says implementation acceptance remains unverified. It requests the D-2 correction and related tests; no `DECISION_REQUIRED` block was stated.

Claims a reviewer should verify: The review’s source observations and proposed correction are in `process/output/tasks/T-035/runs/T-035-challenger-1.md`.
