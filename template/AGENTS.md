# AGENTS.md — entry point

This repository runs an in-repo agentic SDLC (asdlc). The process is in `process/`; this file only
routes you. Read `process/PROCESS.md` once for the plan; then read only your pack.

Other tools: CLAUDE.md, .cursorrules and similar files, if present, point here and add nothing.

## Orient first

Every session starts by running `asdlc orient --role <role> --task <T-###> [--purpose <p>]`
(`process/tools/README.md` says how `asdlc` is installed and called). It prints your pack — the exact files, their size — and the legal
next transitions; `--content` prints the files themselves. The pack is your context. Do not read the asdlc tool's own documentation unless you are
building asdlc itself.

## Where state is

- A task is `process/output/tasks/T-###/`: `task.md` (acceptance criteria, files in scope, must-not-change
  list), `status.md` (state, level, owner, conversation ids, transition log), `runs/` (one record per
  provider run), `build-progress.md` (the builder's test report).
- The state of a task is the `State:` line of its `status.md`. Nothing else is authoritative.
- Requirements humans wrote: `process/input/hlr/`. Decisions humans made: `process/input/decisions/`.
- Low-level requirements, design notes, session summaries, findings, ledgers: `process/output/`.
- Evidence: `process/verification/` (reviews, stored command outputs, trace, coverage, gate results).
- Raw logs and transcripts: `process/.local/` (gitignored; never fed to a reviewer).

## Routes by role

| You are | Read | Then |
|---|---|---|
| manager | `process/prompts/roles/manager.md` | pick or continue a task; launch roles; write the session summary before stopping |
| builder | `process/prompts/roles/builder.md` | implement the task; write the test report; never write under `process/input/` |
| reviewer | `process/prompts/roles/reviewer.md` | review the diff against requirements and the impact set; write the review record |
| req-verifier / trace-verifier / coverage-verifier | `process/prompts/roles/<role>.md` | write the verification record |
| bookkeeper | `process/prompts/roles/bookkeeper.md` | write the session summary from the transcript |
| challenger / rebutter | `process/prompts/roles/challenger.md` / `rebutter.md` | one round on the design note's decisions |

All roles also load `process/prompts/system.md` (the shared engineering rules).

## Rules that apply to everyone

1. `process/input/` holds what the human said. Agents never edit a file there; the one exception:
   a correction the human states for a file there is made by the manager, exactly as stated, in a commit that
   names the `human-*.txt` file with the human's words. The manager adds the
   human's own words verbatim as `process/input/human-YYYY-MM-DD-HH-MM.txt` when the human says something
   about the product or the process (not relayed text, not session chatter), and copies a draft in
   unchanged when the human adopts it.
2. A claim needs an evidence file. "Tests pass" names the stored output.
3. Records are Markdown prose; a few `Key: value` lines may open a record where a tool needs a fact
   (`PROCESS.md` §2 lists them). A missing key is `unknown`, never a failure; the bookkeeper fills it.
   `status.md` is a snapshot that tools rewrite; every other record is published once and corrected by
   a new dated entry.
4. Facts and hints are labeled. Dependency and trace data are facts; lexmap results are hints.
5. If you cannot proceed, write a finding (`process/output/findings/F-###.md`) with the reason and a
   proposed fix, filed against the process; the task stays where it is with the finding listed, nothing
   else stops.
6. No interactive questions. A decision for a human is a `DECISION_REQUIRED` block in your output.
7. Irreversible or production actions are never run by an agent.

## Reporting the status of a task (the walk test)

Open `process/output/tasks/<T-###>/status.md`. Report its `State`, `Level` and `Owner` lines and its
transition log, then the newest `process/verification/reviews/R-<T-###>-*.md` and
`process/verification/gate/<T-###>.md` if they exist. That is the status; do not infer it from logs or
conversation.
