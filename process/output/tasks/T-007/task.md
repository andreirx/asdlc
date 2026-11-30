# T-007 — A task's start commit: the reviewer's diff and the candidate baseline after the builder commits

HLR: HLR-000
Depends on: T-003
Files: src/
Must not change: process/input/

The builder commits its work (roles/builder.md; F-015). `run-role` records the task's start commit in `status.md`
at the first builder run of a task; `orient` resolves `diff` from that commit, not from `HEAD`; the candidate's
baseline is that commit. Exit: after a builder commit, the reviewer's pack holds the task's whole diff, and a review
made before the commit still names the current candidate.
