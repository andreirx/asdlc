# T-007 — A task's start commit: the reviewer's diff and the candidate baseline after the builder commits

HLR: HLR-000
Depends on: T-003
Files: src/
Must not change: process/input/

The builder commits its work (roles/builder.md; F-015). `run-role` records the task's start commit in `status.md`
at the first builder run of a task; `orient` resolves `diff` from that commit, not from `HEAD`; the candidate's
baseline is that commit. Exit: after a builder commit, the reviewer's pack holds the task's whole diff, and a review
made before the commit still names the current candidate.

## 2026-11-30 — one preservation correction added by the manager (appended)

F-019: `src/tools/run-role.test.ts` fails at `HEAD` since commit 32cc0cb, in which the manager changed the bookkeeper's
model in the template's `assignments.md` on the owner's word. The test reads the template's file and expects the old
model name. The builder of T-007 corrects it in this task, because the whole suite is this task's check: a test that
needs an assignment writes its own `assignments.md` into its temporary repository and does not depend on which
models the owner names. Exit: `npm test` passes whatever models the template names.
