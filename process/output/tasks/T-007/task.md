# T-007 — A task's start commit: the reviewer's diff and the candidate baseline after the builder commits

HLR: HLR-000
Depends on: T-003
Files: src/
Tests: src/tools/start-commit.test.ts src/core/task.test.ts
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

## 2026-11-30 — a second preservation correction added by the manager (appended)

`run-role` launches nothing since commit 38396c6: "assignments.md has no role table". The owner's editor saved
`process/input/assignments.md` with its table columns padded with spaces (`| Role                | Default  …`), and
`tableWithHeader` in `src/core/packs.ts` finds a table by the literal text `| Role |`. That is a format problem
failing work (brief §4: reading is lenient). The same literal search finds the three tables of `packs.md`.
The builder of T-007 corrects it with one rule: a table is found by the cells of its header row, whatever the
spacing inside the cells and the width of the separator row. Exit: the reader gives the same result for a table and
for the same table with padded cells, for `assignments.md` and for `packs.md`; `asdlc run-role … --dry-run` on this
repository resolves the builder again. Until then the manager launches the builder by hand with its pack.

## 2026-11-30 — the owner's disposition of R-T-007-1 (appended by the manager)

Source: `process/input/human-2026-11-30-17-39.txt`: "not required, but do warn about it so it doesn't become a loophole".

- **Not required:** treating a `Start commit:` line with an empty value as unreadable. An empty value means "not
  recorded yet": `run-role` fills it and the other tools fall back to `HEAD`, as built. The builder appends this as
  a dated correction to LLR-015 (it replaces "never changes a line that is there" for the empty-value case only).
- **Required: a warning, so that blanking the line cannot pass unseen.** When a tool meets a `Start commit` line that
  is there with an empty value, it says so in plain words: `run-role` in its printed output and in the run record
  when it fills the line (the id it wrote, and that the line was empty before); `orient` in the pack's "Not
  resolved" notes and `gate` in its result when they fall back to `HEAD` for it. A line that is absent gives no
  warning (tasks from before T-007). Oracle: a test for each of the three tools with an empty-value line shows the
  warning text; the same test with no line shows none.
