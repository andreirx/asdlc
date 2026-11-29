# AGENTS.md — entry point

This repository runs an in-repo agentic SDLC (asdlc). The process is in `process/`; this file only
routes you. Read `process/PROCESS.md` once for the plan; then read only your pack.

Other tools: CLAUDE.md, .cursorrules and similar files, if present, point here and add nothing.

## Orient first

Every session starts by running `process/tools/orient --role <role> --task <T-###>` (until the tool
ships, open `process/prompts/packs.yaml` and read exactly the files listed for your role and the
task's level). The pack is your context. Do not read the asdlc tool's own documentation unless you are
building asdlc itself.

## Where state is

- A task is `process/output/tasks/T-###/`: `task.md` (acceptance criteria, must-not-change list,
  level), `status.md` (state, owner lock, timestamps, linked records), `runs/` (one record per
  provider run).
- The state of a task is the `State:` line of its `status.md`. Nothing else is authoritative.
- Requirements humans wrote: `process/input/hlr/`. Decisions humans made: `process/input/decisions/`.
- Low-level requirements, design notes, session summaries, findings, ledgers: `process/output/`.
- Evidence: `process/verification/` (reviews, trace, coverage, gate results).
- Raw logs and transcripts: `process/.local/` (gitignored; never fed to a reviewer).

## Routes by role

| You are | Read | Then |
|---|---|---|
| manager | `process/prompts/roles/manager.md` | pick or continue a task; launch roles; write the session summary before stopping |
| builder | `process/prompts/roles/builder.md` | implement the task; write the test report; never edit `process/input/` |
| reviewer | `process/prompts/roles/reviewer.md` | review the diff against requirements and the impact set; write the review record |
| req-verifier / trace-verifier / coverage-verifier | `process/prompts/roles/<role>.md` | write the verification record |
| bookkeeper | `process/prompts/roles/bookkeeper.md` | write the session summary from the transcript |
| challenger / rebutter | `process/prompts/roles/challenger.md` / `rebutter.md` | one round on the design note's decisions |

All roles also load `process/prompts/system.md` (the shared engineering rules).

## Rules that apply to everyone

1. `process/input/` is human-written. Agents read it and never write it.
2. A claim needs an evidence file. "Tests pass" names the stored output.
3. Records are Markdown with a `Key: value` header; records are append-only.
4. Facts and hints are labeled. Dependency and trace data are facts; lexmap results are hints.
5. If you cannot proceed, write a finding (`process/output/findings/F-###.md`) with the reason and a
   proposed fix, filed against the process, and stop only the task involved.
6. No interactive questions. A decision for a human is a `DECISION_REQUIRED` block in your output.
7. Irreversible or production actions are never run by an agent.

## Reporting the status of a task (the walk test)

Open `process/output/tasks/<T-###>/status.md`. Report its header lines (`State`, `Level`, `Owner`,
`Updated`) and the newest linked review, verification and gate records. That is the status; do not
infer it from logs or conversation.
