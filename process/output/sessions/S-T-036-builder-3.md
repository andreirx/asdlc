Task: T-036

What was done (as the transcript states it, in order; no evaluation).

The run record is `process/output/tasks/T-036/runs/T-036-builder-3.md`. Role: builder. Provider: claude. Model: claude-opus-5-5. Started 2026-12-01T16:44:21.601Z, ended 2026-12-01T16:48:32.749Z. The run ended completed.

The builder inspected repository state, the design note, source symbols, reviewer prompt, and existing tests. The builder ran a probe of planned command lines against a temporary repository. After a harness blocked cleanup within the probe, the builder ran it without that cleanup and removed the temporary repository in a separate step. The builder inspected test line references, wrote `process/output/design/DDD-005-diff-as-commands.md`, appended a report to `process/output/tasks/T-036/build-progress.md`, appended two entries to `process/output/ledger/src.md`, and committed those files plus `process/verification/outputs/T-036/design-probe.txt` as `20ebc77`. No source, test, or prompt files changed.

Checks the role says it ran, each with the result it states and the evidence path it names.

- Probe of planned command lines for six `Files` cases in a temporary repository: all commands exited 0 and produced the expected paths. Evidence: `process/verification/outputs/T-036/design-probe.txt`.
- Inspection of cited test lines: the lines matched those named in DDD-005. The transcript says the lines are quoted in DDD-005; no separate evidence path is named.
- Test suite: not run because no code changed.

Open items, stop conditions and DECISION_REQUIRED blocks, quoted.

“Next: the challenger and rebutter go through D-1 to D-6, then the builder implements.”

Claims a reviewer should verify (a stated pass with no evidence path; a file said edited that the edit list does not show).

The test-line inspection is reported as successful, but no separate evidence path is named. The transcript says the design note was written and the commit includes it.
