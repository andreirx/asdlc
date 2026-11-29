# PROCESS — the plan

This file says how work moves through this repository when agents do it. It is the plan.
The evidence that the plan was followed is under `process/verification/`. The two are separate.

Every rule here names the failure it prevents. A rule without one is removed.

## 1. One root, three kinds of files

Every role runs with this repository's root as its working directory. There is no second root.
(Prevents: a manager that rereads its tool's documentation and forgets the project — the drift
that started this process.)

| Folder | Who writes | What it holds |
|---|---|---|
| `process/input/` | humans only | requirements (`hlr/`), decisions (`decisions/`), the system's parts (`conception.md`), level rules (`levels.md`), failure modes, the test/install/cleanup procedure, waivers, role assignments |
| `process/output/` | agents | tasks, low-level requirements, design notes, session summaries, findings, module ledgers |
| `process/verification/` | agents and tools | review records, trace matrix, coverage reports, gate results |
| `process/prompts/` | installed from the asdlc template, digest-recorded in `VERSION` | the role prompts and the shared rules |
| `process/tools/` | asdlc | deterministic programs: no model calls |
| `process/.local/` | tools, gitignored | raw provider logs, activity streams, condensed transcripts, the lexmap index |

An agent change under `process/input/` is a gate failure. (Prevents: a requirement rewritten to
match what got built.) Records are append-only: a correction is a new dated entry that names what it
corrects. (Prevents: one rewritten record making every record unverifiable.)

Records are Markdown. Each record starts with a header block — `Key: value` lines up to the first
blank line — that the tools read; the rest is prose for people. No JSON records. (Decision of the
human, 2026-11-29: JSON added nothing in this context.)

## 2. Roles

| Role | Reads (its pack) | Writes | Never sees |
|---|---|---|---|
| manager | this file, the task record, its level, open findings, the last session summary, the gate result | state transitions, session summary, findings, task records | source code beyond what a decision needs; the asdlc tool's documentation |
| builder | task record, linked LLRs, design note, must-not-change list, module ledger, dependency slice, lexmap hints | code, tests, test report, ledger entries, findings | other tasks; review history of other tasks |
| reviewer | the diff, linked HLRs and LLRs, must-not-change list, impact set, test report | review record | the builder's transcript or reasoning |
| req-verifier | HLRs and LLRs of the task | verification record | code |
| trace-verifier | trace tool output, requirements, tests | verification record | builder transcript |
| coverage-verifier | coverage output, requirements, tests | verification record | builder transcript |
| bookkeeper | one role's condensed transcript or report | the session summary; a record header the role left out | the repository |
| challenger / rebutter (levels B, A) | the design note's decisions and the cited sources | challenge record / rebuttal record | each other's reasoning beyond the written record |

`packs.yaml` is the exact file list per role and level. `tools/orient --role <r> --task <t>` prints it
with the legal next transitions. Every role session begins with `orient`. (Prevents: a role working
from a stale conversation instead of the files.)

Independence: the reviewer and the verifiers receive the diff, the requirements and the test report —
never the builder's transcript or reasoning. (Prevents: a reviewer that reads the builder's argument
first and agrees with it.) At level C the reviewer is a separate session; at B a different model or a
human; at A an independent reviewer and a human owner. `tools/independence` checks this from the run
records and `input/assignments.md`.

## 3. Assurance levels

The level is set by the consequence of failure, not by how much testing exists. `tools/level` proposes
one from the dependency graph (fan-in, reach across module and product boundaries) and `input/levels.md`;
where a failure-modes file exists for the module, the worst severity any failure mode reaches governs.
A human may raise the level freely; lowering it needs a decision record. The highest level a task
touches governs the task.

| Activity | D: isolated, reversible | C: one module | B: crosses modules | A: crosses products, data, or irreversible |
|---|---|---|---|---|
| Task record with acceptance criteria | yes | yes | yes | yes |
| Link to an HLR | optional | yes | yes | yes |
| LLRs | no | brief | full | full, human-approved |
| Design note | no | no | yes | yes, with rejected alternatives, human-approved |
| Decision challenge and rebuttal (when the design note lists decisions) | no | no | yes | yes |
| Must-not-change list | no | yes | yes | yes |
| Review | sampled | one reviewer, separate session | reviewer on a different model, or a human | independent reviewer and a human owner |
| Requirements verification | no | no | yes | yes, independent |
| Traceability | no | task → test | HLR → LLR → code → test | bidirectional; derived requirements reported upward |
| Test evidence | tests run | requirement-based tests | + coverage of changed lines | + decision coverage of changed code and a run in the real environment |
| Deactivated code and config parity | no | no | yes | yes |
| Human gate | none | at merge | at design and merge | at requirements, design and merge |

Findings are recorded at every level. Most work sits at D and C; that is the point.

## 4. Task states

`proposed → specified → designed → built → reviewed → verified → accepted`, plus `revise` and `blocked`.

| Transition | Exit criterion (what `tools/gate` checks) | Levels that take it |
|---|---|---|
| proposed → specified | task record has acceptance criteria; HLR link (C+); LLRs written (C: brief, B/A: full); A: human approval recorded in a decision | C, B, A (D goes proposed → built) |
| specified → designed | design note exists; B/A: must-not-change list; when decisions are listed: challenge + rebuttal records; A: human approval | B, A |
| → built | the builder's test report exists and points at stored output; every claim has an evidence file; no edit under `input/` | all |
| built → reviewed | review record exists, by an author independent as the level requires, and it addresses every item of the impact set | all (D: sampled — the gate accepts a `sampled` record from the manager) |
| reviewed → verified | verification records: req (B+), trace (C+ to the level's depth), coverage (B+) | C, B, A |
| → accepted | human gate as the level requires; all gate findings closed or waived | all |
| any → revise | a review or verification record with findings; the task returns to `built` after the fix | all |
| any → blocked | a finding states what is missing and the proposed fix; waits for a human | all |

The gate reports; it never stops the process. A failed gate keeps that one task unaccepted and opens a
fix task; other ready work continues. Only two things wait for a human: an irreversible action, and a
human gate the level requires — and only the task involved waits. (Prevents: the chained script that
stalled the whole factory on one odd exit code.)

## 5. Two modes, one set of transitions

- **Pull.** An agent picks a ready task (dependencies accepted, inputs present), takes the lock by
  writing `Owner:` and `Lock expires:` in the task's `status.md`, and works it. A lock older than
  its expiry is stale and may be taken over; the default lock length is 3 hours (provisional).
- **Directed.** A manager session, started by a human, launches roles with `tools/run-role` and
  decides transitions.

## 6. Conversations and files

State is in files; a session is disposable. A role's native conversation may be continued across a
task's cycles when the provider supports it (the id is recorded in `status.md`) — this reuses the
provider's context cache and is the normal path. It is never required: `run-role --fresh` starts from
the files alone, and the resume test proves that nothing is lost that way. (Human decision 2026-11-29.)
A manager pauses at the end of a task rather than ending, when it can.

## 7. Evidence and retention

- A claim ("tests pass") points at a stored output file under `process/verification/` or
  `process/.local/`. A claim without a file is a gate finding.
- Every provider run writes a run record (`output/tasks/T-###/runs/<runId>.md`: role, provider, model,
  prompt digests, started, ended, exit, log path) and a condensed transcript under
  `.local/transcripts/`. The bookkeeper turns the transcript into `output/sessions/S-<runId>.md`,
  which is committed and kept as the task's evidence.
- Raw logs and transcripts are local and are removed by `tools/clean` once the task is closed and at
  least 24 hours have passed (both provisional; human direction 2026-11-29). Nothing deletes
  automatically.

## 8. Deploy safety

`input/procedure.md` names the test, install/deploy and cleanup commands and the deploy class. A safe,
reversible promotion may run on acceptance. A production or otherwise irreversible action is never run
by an agent: it is a human action, and the task waits for it. (Prevents: an unattended push to a live
system.)

## 9. Failure modes (levels B and A)

A human owns `input/failure-modes/<module>.md`; agents propose entries as findings. Each entry: the
failure mode (guide words: omission, commission, wrong value, stale value, early, late, silent loss);
local effect; effect on dependents computed by walking `tools/depgraph` up to the product; severity;
detection (a named test, monitor or check); whether it is silent. A failure mode with no detection is
a finding. A detection links to a test so it appears in the trace. Common cause is listed (a config
flag, a shared library, builder and reviewer on the same model).

## 10. Parameters (provisional starting values; change them in `input/levels.md`)

Lock length 3 h · provider run timeout 20 min (120 for long proofs) · transcript retention 24 h after
task close · `AGENTS.md` ≤ 120 lines · packs report their size in bytes.
