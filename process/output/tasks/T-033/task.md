# T-033 — view: the carried viewer reads the asdlc records

HLR: HLR-000
Depends on: T-005
Files: src/
Must not change: process/input/

Cut from T-006. HLR-000 §12: `view` is the read-only viewer, carried over. Today it is in `src/view` and `src/cli/view.ts`. Wanted: it shows the tasks, states and records of a repository that runs asdlc, read-only. Exit: the viewer on this repository shows the task list with states from `status.md`; it writes nothing.
