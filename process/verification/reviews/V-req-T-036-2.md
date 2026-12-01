Result: verified
Verifier: codex/gpt-6.1-sol
Candidate: unknown

## LLR-047 — ok

The dated correction resolves the inconsistency identified in `V-req-T-036-1.md` and matches the manager's disposition in `process/output/tasks/T-036/task.md`.

The corrected contract distinguishes two selections:
- `orient` retains its existing selector for item delivery and the change digest.
- The printed commands use git's selection, with literal paths and the required exclusions.

Exact agreement is required for the retained fixture forms, not for unusual path spellings. The correction explicitly records the consequence: an item can be absent where git would show changes, or the commands can show a different selection from that covered by the digest. This is a documented limitation, not a claim of preserved equivalence.

The requirement serves HLR-000's task-context goal and the owner's recorded request to read the diff directly without putting its text in the pack. Its remaining obligations are specific and have independent expected results: command content and quoting, basis and error handling, exclusions, change-sensitive request identity, prompt parity, and measured pack reduction. No additional decomposition is needed for this bounded change. The requirement does not authorize edits under `process/input/`.

## Verification limits

This verdict assesses the corrected requirements, not implementation or test results. No source, tests, or diff were inspected. `conception.md` supplies no substantive architecture constraints.

The required orientation command was attempted but could not produce output because `tsx` could not create its IPC socket (`listen EPERM`). Assessment used the runner-delivered pack and the referenced task, requirements, human statement, and prior verification record. No candidate digest was supplied.
