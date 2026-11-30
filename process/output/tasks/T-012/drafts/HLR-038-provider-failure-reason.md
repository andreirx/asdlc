# HLR-038 — A failed provider call shows the provider's reason

The need. `run-role` reported a failed run as "Unknown error" while the provider had given a clear reason; the
reason was only in the raw log, so a session had to open the log to know what to do.

The requirement. When a call to the Codex provider fails and the provider gives a reason, the run record and the
output of `run-role` show that reason, not only "Unknown error".

## Acceptance

For a Codex run that fails with a reason from the provider (for example, a model that the account cannot use), the
run record and what `run-role` prints both hold the provider's reason.

## Sources

`human-2026-11-30-19-16.txt` ("yes I agree on the unknown error fix"). The fix it agrees to is item 2 of finding
F-016, which gives the case and the need.
