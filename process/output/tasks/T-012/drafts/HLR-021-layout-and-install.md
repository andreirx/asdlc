# HLR-021 — The layout in a target repository, and its installation

The requirement. `asdlc` gives any working repository an in-repo agentic SDLC: a small `AGENTS.md` plus a
`process/` folder. `init` installs the template into a target; `doctor` checks that a target is ready. The layout
in a target repository is:

```
AGENTS.md                       entry point, at most 120 lines, routes by role
docs/VISION.md                  why this exists
process/
  PROCESS.md                    phases, transitions, level table, header keys
  VERSION                       template version and prompt digests
  input/                        what the human said (HLR-003)
    hlr/HLR-###.md              high-level requirements
    decisions/DEC-###.md        human decisions, with date and reason
    conception.md               what the system's parts are and why
    levels.md                   path-to-level rules and human overrides (HLR-006)
    assignments.md              provider and model for each role (HLR-013)
    procedure.md                test / install / cleanup commands, deploy class
    failure-modes/<module>.md   failure modes (HLR-015)
    waivers/W-###.md            waivers of gate findings (HLR-011)
  output/                       what agents derive
    tasks/T-###/task.md         the task record
    tasks/T-###/status.md       the task's state (HLR-022)
    llr/LLR-###.md              low-level requirements
    design/DDD-###.md           design notes
    sessions/S-<runId>.md       run summaries (HLR-014)
    findings/F-###.md           findings (HLR-035)
    ledger/<module>.md          per-module notes that outlive a session
  prompts/
    system.md                   shared rules for every role
    roles/*.md                  one prompt for each role (HLR-004)
    packs.md                    the packs (HLR-004)
  verification/
    reviews/                    review records
    trace/                      the trace matrix (HLR-025)
    coverage/                   coverage reports
    gate/T-###.md               gate results (HLR-011)
  tools/                        the tools (HLR-020)
  .local/                       gitignored: raw run material (HLR-036)
```

Only `process/.local/` is gitignored.

This requirement is where each thing is. Where a line names another requirement, what the file must hold and who
may write it is stated there and not here.

The deliverables that carry it are `template/`, which is this tree; `init` and `doctor`; `PROCESS.md` and
`AGENTS.md`; and a README that covers install, both modes and the stated limits.

## Acceptance

`init` on a sample repository produces the full tree. `AGENTS.md` is at most 120 lines. Only `process/.local/` is
gitignored. `doctor` on that repository says whether it is ready. The README covers install, both modes and the
stated limits.

## Sources

HLR-000 §1 (first paragraph); §5 (the paths; the lines for files that no other requirement owns); §12 (`init`,
`doctor`); §13 items 1, 2 (`init`, `doctor`), 3 (`PROCESS.md`, `AGENTS.md`) and 5; §14 criteria 1 and 7 (`AGENTS.md`
is at most 120 lines).
