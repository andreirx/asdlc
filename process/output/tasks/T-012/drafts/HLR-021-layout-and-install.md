# HLR-021 — The layout in a target repository, and its installation

The requirement. `asdlc` gives any working repository an in-repo agentic SDLC: a small `AGENTS.md` plus a
`process/` folder. `init` installs the template into a target; `doctor` checks that a target is ready. The layout
in a target repository is:

```
AGENTS.md                       entry point, at most 120 lines, routes by role
docs/VISION.md                  why this exists
process/
  PROCESS.md                    phases, transitions, level table, header keys
  VERSION                       template version and prompt digests, plain text
  input/                        HUMAN-WRITTEN. Agents read, never write.
    hlr/HLR-###.md              high-level requirements
    decisions/DEC-###.md        human decisions, with date and reason
    conception.md               what the system's parts are and why
    levels.md                   path-to-level rules and human overrides
    assignments.md              which provider and model plays each role
    procedure.md                test / install / cleanup commands, deploy class
    failure-modes/<module>.md   failure modes, effects, detection (levels B, A)
    waivers/W-###.md            human-signed waivers of gate findings
  output/                       DERIVED. Agents write.
    tasks/T-###/task.md         acceptance criteria, must-not-change list, level
    tasks/T-###/status.md       state, lock, conversation ids, timestamps
    llr/LLR-###.md              low-level requirements, each linked to an HLR
    design/DDD-###.md           design notes
    sessions/S-<runId>.md       bookkeeper's summary of one run: task evidence
    findings/F-###.md           derived requirements, discoveries, questions
    ledger/<module>.md          per-module notes that outlive a session
  prompts/
    system.md                   shared rules for every role
    roles/*.md                  manager, builder, reviewer, req-verifier,
                                trace-verifier, coverage-verifier, bookkeeper,
                                challenger, rebutter
    packs.md                    role x level -> files to load, as tables
  verification/
    reviews/                    review records
    trace/                      generated trace matrix
    coverage/                   coverage reports
    gate/T-###.md               gate results
  tools/                        deterministic, tested, no model calls
  .local/                       gitignored: raw provider logs, transcripts, activity
```

Only `process/.local/` is gitignored.

This requirement is where each thing is. What a file must hold, and who may write it, belongs to the requirement
of its concern (for `input/`, HLR-003).

The deliverables that carry it: `template/`, which is this tree; `init` and `doctor`; `PROCESS.md` and `AGENTS.md`;
and a README that covers install, both modes (HLR-023) and the stated limits.

## Acceptance

`init` on a sample repository produces the full tree. `AGENTS.md` is at most 120 lines. Only `process/.local/` is
gitignored. `doctor` on that repository says whether it is ready. The README covers install, both modes and the
stated limits.

## Sources

HLR-000 §1 (first paragraph); §5; §12 (`init`, `doctor`); §13 items 1, 2 (`init`, `doctor`), 3 (`PROCESS.md`,
`AGENTS.md`) and 5; §14 criteria 1 and 7 (`AGENTS.md` is at most 120 lines).
