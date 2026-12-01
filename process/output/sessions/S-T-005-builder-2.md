Task: T-005

What was done: The manager prompt and its template copy were updated with the “Around each role run” section and the bookkeeper command form. The builder report and two stored check outputs were written. A correction to the report was appended. The work was committed as `8c91970`, followed by correction commit `3d62c26`.

Checks the role says it ran:
- The prompt copies matched; both had digest `3d42e173…13bd10`. Evidence: `process/verification/outputs/T-005/implement-check.txt`.
- Diff inspection showed the expected prompt changes. Evidence: `process/verification/outputs/T-005/implement-check.txt`.
- The new section had eight list items. Evidence: `process/verification/outputs/T-005/implement-check.txt`.
- Inspection against LLR-027 found the eight points present. Evidence: `process/verification/outputs/T-005/implement-check.txt`.
- `asdlc doctor` reported one prompt digest gap for `manager.md`. Evidence: `process/verification/outputs/T-005/implement-check.txt`.
- The line-width correction says the baseline’s widest line was 239 characters and the new section’s widest lines were 120 and 121 characters. Evidence: `process/verification/outputs/T-005/implement-line-width.txt`.

Open items, stop conditions and DECISION_REQUIRED blocks, quoted:
- “Open point for the manager: `process/VERSION` still records the old digest of `manager.md`, so `doctor` reports it as a gap. That is a report, not a failure. `VERSION` is not in this task's Files, so I did not touch it.”
- “`runs/T-005-builder-2.md` is left untracked; `run-role` wrote it and the manager commits it.”
- “There is no `DECISION_REQUIRED` block.”
