# PROCESS — the plan

This file says how work moves through this repository when agents do it. It is the plan. The evidence that
the plan was followed is under `process/verification/`. The two are separate. Every rule here names the
failure it prevents; a rule without one is removed.

## 1. One root, three kinds of files

Every role runs with this repository's root as its working directory. There is no second root. (Prevents: a
manager that rereads its tool's documentation and forgets the project.)

| Folder | Who writes | What it holds |
|---|---|---|
| `process/input/` | humans; the manager transcribes the human's words | requirements (`hlr/`), decisions, the system's parts (`conception.md`), level rules, role assignments, the test/install/cleanup procedure, failure modes, waivers, the human's words from sessions (`human-<date>-<time>.txt`) |
| `process/output/` | agents | tasks, low-level requirements, design notes, session summaries, findings, module ledgers |
| `process/proposals/` | the manager | copies of what waits for the human's word, one folder per subject; removed after the human rules |
| `process/verification/` | agents and tools | review and verification records, stored command outputs, trace matrix, coverage, gate results |
| `process/prompts/` | installed from the asdlc template; digests in `VERSION` | the role prompts, the shared rules, the packs |
| `process/tools/` | asdlc | deterministic programs: no model calls |
| `process/.local/` | tools; gitignored | raw provider logs, activity streams, condensed transcripts, the lexmap index, locks |

`process/input/` tracks who said it, not who typed it. When the human says something in a session that bears
on the product or the process — a requirement, a ruling, a rejected idea, a changed rule — the manager writes
the words verbatim to
`process/input/human-YYYY-MM-DD-HH-MM.txt` (one file per statement, written once, never edited) and points
records at it. When the human adopts an agent draft (an HLR in a finding, a conception or procedure draft),
the manager copies it into its place under `input/` unchanged and the adopting words go into that day's
`human-` file. Only the human's own words qualify: not text the human relays from another model or a document, not
operational questions ("when can I start", "what is running"), not instructions to the manager about the
session at hand. An agent edit or deletion of any existing file under `process/input/` is a gate finding; a
new `human-*.txt` is not, and neither is a correction the human stated, made by the manager outside any run, in a
commit that names the `human-*.txt` file. (Prevents: a requirement rewritten to match what got built; a human who must
garden text files to get their own words recorded.)

**Mutable and append-only.** `status.md` of a task is a snapshot: tools and the manager rewrite its header;
its transition log at the bottom only grows. A finding's `Status` line is the same kind of snapshot: the
manager rewrites it (`open` → `closed by <record>`) and appends the dated closing entry naming the record
that resolved it; `orient` and the gate read the line, never the prose. Every other record — a review, a
verification, a session summary, a finding's text, a design note, an LLR — is published once and never
rewritten; a correction is a new dated entry that names what it corrects. (Prevents: one rewritten record making every record unverifiable.)

## 2. Records: prose first, Markdown only

No JSON and no YAML in anything a role or a human reads or writes. A record is prose; it may open with a
few `Key: value` lines where a named tool needs a fact. Reading is lenient: case and order do not matter,
unknown keys are ignored, a missing or unreadable key reads as `unknown`. `unknown` is never an error: the
tool reports it, the bookkeeper fills it from the prose, and only when the bookkeeper cannot does it become
a finding. No role is ever sent back to fix formatting, and no tool exits with a failure because of a format
problem. Where a folder or file name already states a fact, no key repeats it: a file under
`tasks/T-001/` is about T-001; `reviews/R-T-001-2.md` is the second review of T-001; the newest record of a
kind is the one with the highest number. (Prevents: correct work rejected because its record did not parse.)

### Header keys — every key a tool reads, and the tool

| Record | Key | Read by | Meaning |
|---|---|---|---|
| `tasks/T-###/status.md` | `State` | orient, gate, run-role | the task's state; the only authoritative state |
| | `Level` | orient, gate, level, impact | A–D; set by the manager from `level`'s proposal or a human |
| | `Owner` | orient | who holds the task (informational; the lock itself is the lock file) |
| | `Builder conversation`, `Reviewer conversation` | run-role | provider conversation ids to continue within the task |
| | `Start commit` | run-role, orient, gate | the commit the task's work started from: written once by `run-role` when it launches the task's first builder run, never changed after; the reviewer's diff and the candidate's baseline start there |
| `tasks/T-###/task.md` | `HLR` | trace, gate | the HLR ids the task implements |
| | `Depends on` | orient | task ids that must be accepted first (readiness) |
| | `Files` | gate, impact, run-role | the paths the task may change (scope); the candidate content digest is taken over them |
| | `Tests` | trace, coverage-verifier pack | the test files that prove the task |
| | `Must not change` | reviewer pack, gate | paths or behaviours the task must preserve |
| `tasks/T-###/runs/<runId>.md` | `Role`, `Provider`, `Model` | independence, clean | who ran |
| | `Candidate` | gate | the candidate identity the run saw or produced |
| | `Conversation` | independence, run-role | `fresh <id>` (the id the provider returned; `fresh unknown` when it returned none), or `continued <id>`: the provider conversation this run used |
| | `Outcome` | run-role | `completed`, `failed`, `timeout` (the Claude adapter's stall watchdog: no output for 15 min) or `cancelled` (stopped by `asdlc stop`): how the provider call ended; a record with no `Ended` line is a run that did not finish |
| | `Started`, `Ended` | clean | retention clock |
| `llr/LLR-###.md` | `Parent` | trace | the HLR this LLR refines |
| | `Task` | trace, orient | the task that derived it |
| `design/DDD-###.md` | `Task` | orient, gate | the task it designs; decisions are lines `Decision D-n: …` in the prose |
| `findings/F-###.md` | `Task`, `Status` | orient, gate | the task it concerns (or `process`); `Status` is the mutable line (§1): `open …` selects it, anything else is closed |
| | `Status` | orient, gate | `open`, or `closed by <record>` |
| `sessions/S-<runId>.md` | `Task` | orient, clean | the task the run served |
| `verification/reviews/*.md` | `Result` | gate | review: `approved`, `revise`, `escalate`; verification: `verified`, `findings`; challenge: per decision `agree`/`challenge`; rebuttal: `concede`/`rebut` |
| | `Candidate`, `Requirements`, `Design` | gate | the identity the record judged (code candidate; LLR/HLR set; design note); a record naming an identity that is no longer current is stale |
| | `Reviewer` / `Verifier` | a reader; no tool (the gate's `independence` check reads the model from the run record) | `<provider>/<model>` |
| `verification/gate/T-###.md` | written by `gate`; no key read | | |
| `input/decisions/DEC-###.md` | `Rules` | level, gate | e.g. `level T-012 = C` (a lowered level), `gate T-012 human design approved` |
| `input/waivers/W-###.md` | `Finding` | gate | the gate finding it clears |
| `input/assignments.md` | the role table | run-role, independence | provider and model per role |
| `input/failure-modes/<module>.md` | `Severity` | level, gate | A–D; each failure mode opens with a heading (`##` or deeper) and its section holds one `Severity` line; the worst counts |
| `verification/trace/T-###-impact.md` | `Candidate`, `Items` | gate, orient, run-role | the candidate the impact set was computed for; the ids of its items (`I-n`) |

**Candidate identity.** `Candidate` = `<baseline>+<content>`: the baseline is the task's `Start commit`
(`HEAD` itself for a task that has none); the content digest is sha256 over the current contents of the files in the task's `Files`
scope (tracked or untracked), in path order — never over `process/output/`, `process/verification/` or
`process/.local/`, so bookkeeping, status changes and the builder's own commits do not move it
(the builder commits its work; human 2026-11-30). `run-role` computes it at the end of a builder run and before a
reviewer or verifier runs, writes it to the run record and into the role's task context; the role copies it
into its record. Requirements and design records bind to what they assessed instead: `Requirements` =
sha256 over the LLR and HLR files the req-verifier read; `Design` = sha256 over the design note the
challenger and rebutter read. Implementing code therefore does not invalidate an unchanged requirements
review. The gate accepts a record only for the identity it names when it is the current one; otherwise the
record is `stale` (reported, not a failure). Transitions need a successful `Result`, not the existence of a
record. (Prevents: evidence for an earlier candidate carrying a later one through the gate; a status edit
invalidating its own review.)

**The reviewed candidate is the working tree.** One role works in a worktree at a time: a role works, stops, and
the manager passes control to the next; when several agents work at once, each has its own worktree (human
2026-11-30). A reviewer or verifier therefore reads the working tree itself, read-only. `run-role` computes the
candidate from the tree when it launches them and states it in the role's task context, so a record names exactly
what was judged, and a tree changed since the builder's run shows as a different candidate. There is no stored
patch and no snapshot worktree. (Prevents: machinery kept for a parallel case the process does not have.)

## 3. Roles

| Role | Reads (its pack) | Writes | Never sees |
|---|---|---|---|
| manager | this file, the task record, its level, open findings, the last session summary, the gate result | status transitions, findings, task records | source beyond what a decision needs; the tooling's own documentation |
| builder | task record, linked LLRs, design note, must-not-change list, module ledger, dependency slice, lexmap hints | code, tests, test report, LLRs and the design note when the task needs them, ledger entries, findings | other tasks |
| reviewer | the diff, linked HLRs and LLRs, must-not-change list, impact set, test report | review record | the builder's transcript or reasoning |
| req-verifier | HLRs and the task's LLRs | verification record | code |
| trace-verifier | trace output, requirements, tests | verification record | builder transcript |
| coverage-verifier | coverage output, requirements, tests | verification record | builder transcript |
| challenger | the design note and its listed decisions | challenge record | builder transcript |
| rebutter | the design note and the challenge | rebuttal record | nothing further |
| bookkeeper | one run's transcript; records with `unknown` keys | session summary; missing header lines | nothing further |

`packs.md` is the exact file list per role and level; `tools/orient --role <r> --task <t>` prints it with its
size and the legal next transitions. Every role session begins with `orient`. (Prevents: a role working from
a stale conversation instead of the files.)

**Who authors what.** The builder authors the LLRs (`specified`) and the design note (`designed`) as separate
runs before it implements; at B and A the req-verifier reviews the LLRs and the challenger and rebutter work
the design note's decisions before any implementation; at C the reviewer checks the brief LLRs at review.
(Prevents: a builder implementing a requirement nobody read.)

**Independence.** A reviewer or verifier receives the diff, the requirements and the test report — never the
builder's transcript or reasoning. At C the reviewer is a separate session; at B a different model or a
human; at A an independent reviewer and a human owner. `tools/independence` checks this from the run records
and `input/assignments.md`. (Prevents: a reviewer that reads the builder's argument first and agrees with it.)

**Each pack reports its size.** `orient` prints the size of what it loads, so a pack that has grown is seen,
not felt. There is no budget (human 2026-11-29). (Prevents: the manual handed to the pilot on final
approach, unnoticed.)

## 4. Assurance levels

The level is set by the consequence of failure, not by how much testing exists. `tools/level` proposes one
from failure-mode severity where a failure-modes file exists, otherwise from dependency reach (fan-in, reach
across module and product boundaries), plus `input/levels.md`. A human may raise freely; lowering needs a
decision record. The highest level a task touches governs the task.

| Activity | D: isolated, reversible | C: one module | B: crosses modules | A: crosses products, data, or irreversible |
|---|---|---|---|---|
| Task record with acceptance criteria | yes | yes | yes | yes |
| Link to an HLR | optional | yes | yes | yes |
| LLRs | no | brief | full | full, human-approved |
| Design note | no | no | yes | yes, with rejected alternatives, human-approved |
| Challenge and rebuttal of design decisions | no | no | yes, when the note lists decisions | yes |
| Must-not-change list | no | yes | yes | yes |
| Review | sampled | one reviewer, separate session | reviewer on a different model, or a human | independent reviewer and a human owner |
| Requirements verification | no | no | yes | yes, independent |
| Traceability | no | task → test | HLR → LLR → code → test | both directions; derived requirements reported upward |
| Test evidence | tests run | requirement-based tests | + coverage of changed lines | + decision coverage of changed code and a run in the real environment |
| Deactivated code and config parity | no | no | yes | yes |
| Human gate | none | at merge | at design and merge | at requirements, design and merge |

Findings are recorded at every level. Most work sits at D and C; that is the point.

## 5. Task states

`proposed → specified → designed → built → reviewed → verified → accepted`, plus `revise`. A task that
cannot advance stays where it is with its findings listed; nothing else stops.

| Transition | Exit criterion (`tools/gate`) | Authored by | Levels |
|---|---|---|---|
| proposed → specified | task record has acceptance criteria and, C+, an HLR link; LLRs exist (C: brief; B/A: full); B/A: req-verifier `Result: verified` for these LLRs; A: a decision records human approval of the LLRs | builder (LLRs); manager (task record) | C, B, A (D goes proposed → built) |
| specified → designed | design note exists with the must-not-change list; when it lists decisions: challenge and rebuttal records for every decision; B and A: a decision records human approval of the design | builder (note); challenger; rebutter | B, A |
| → built | the builder's test report exists; every claim points at a stored output under `verification/outputs/`; no change under `input/`; candidate digest recorded | builder | all |
| built → reviewed | review record for the current candidate with `Result: approved`, by an author independent as the level requires, addressing every item of the impact set (D: a `sampled` note by the manager counts) | reviewer | all |
| reviewed → verified | verification records for the current candidate with `Result: verified`: trace (C+ to the level's depth), req (B+), coverage (B+) | verifiers | C, B, A |
| → accepted | the human gate the level requires, as a decision record; all gate findings closed or waived | human; manager records | all |
| → revise | a review or verification record with `revise`/`findings`; after the fix the task returns to `built` with a new candidate | | all |

The gate reports; it never stops the process. A failed gate keeps that one task unaccepted and opens a fix
task; other ready work continues. Only two things wait for a human: an irreversible action, and a human gate
the level requires — and only the task involved waits. (Prevents: the chained script that stalled the whole
factory on one odd exit code.)

## 6. Two modes, one set of transitions

- **Pull.** An agent picks a ready task (dependencies accepted, inputs present) and takes its lock. The
  agent that picked the task coordinates it: it runs the builder role (itself, or through `run-role`) and
  launches the reviewer, the verifiers and the bookkeeper through `run-role`, reading the gate after each,
  exactly as a manager would for that one task. It is never its own reviewer. (Prevents: a task built and
  left with nobody to carry it through review.)
- **Directed.** A manager session, started by a human, launches roles and decides transitions.

**Locks** (`tools/lock`, used by `run-role` and `orient`). A lock is a directory created atomically
(`mkdir` fails if it exists): `process/.local/locks/T-###/` for a task, `process/.local/locks/worktree/` for
the working tree. Inside, `owner.md` holds `Owner`, `Token` (random, known only to the holder), `Pid` and
`Expires`. Release and renewal are the holder's only: the token in `owner.md` must match; otherwise the call
reports and does nothing. The task lock is taken on pickup and held to `accepted`. The working-tree lock is
held for the whole of a builder run — one process, one writer; reviewers and verifiers do not take it:
they do not write, and one role runs at a time. Takeover of an expired lock: read `owner.md` (token t0, pid p0); if p0
is still alive on this machine, do not take over — report "expired but running" and leave it; otherwise
rename the directory to `<name>.expired.<t0>` (one contender succeeds; the name carries t0), re-read the
renamed `owner.md` and, if its token is not t0, rename it back and start again (it was a newer lock);
then create the lock afresh and log the takeover in the task's status log. An old owner whose token no
longer matches can neither release nor renew. Default lock length 3 h (provisional); a running role renews
its lock. `status.md`'s `Owner` line mirrors the lock for readers. (Prevents: two builders in one tree, two
owners of one task, a stale owner releasing its successor's lock.)

## 7. Conversations and files

State is in files; a session is disposable. Within a task a role may continue its provider conversation to
reuse the context cache; the ids are in `status.md`. Continuation is an optimization: `run-role --fresh`
starts from the files alone and must always work; the resume test runs with it. Between tasks, sessions start
fresh. A task is the natural pause point; the human may pause the process at the end of any task.

**Idempotence.** Rerunning a tool with the same arguments after an interruption produces the same files
(an interrupted `run-role` resumes or repeats that run; a completed run is not repeated unless `--again`).
Asking for a new run is a new request, not a rerun. (Prevents: a restart that needs a repair step.)

## 8. Evidence and retention

- A claim ("tests pass") points at a stored output file under `process/verification/outputs/T-###/`. A path
  under `.local/` is not evidence: `.local/` is temporary. A claim without a durable file is a gate finding.
- Every provider run writes a run record and a condensed transcript under `.local/transcripts/`. The
  bookkeeper (a cheap model) summarizes each run into `output/sessions/S-<runId>.md` — committed, kept as
  the task's evidence — and fills header lines a role left out. It never changes a record's prose or a verdict.
  The coordinating agent launches it as its own `run-role` call after the role it summarizes; `run-role`
  never launches a second role. Bookkeeper runs are terminal: they have a run record and no summary.
- **Context accounting.** What a role read is recorded every time, in short: `orient` prints the pack as CSV
  (`role,task,purpose,selector,path,bytes,sha256`, one row per file, a `total` row). `run-role` stores that block
  in the run record at launch, in a ```csv fence, and that is its one place: the bookkeeper's `S-<runId>.md` names
  the run record and does not copy the block (human 2026-11-30). The manager's `S-<date>-manager.md` carries the
  block of its own pack, because a manager session has no run record. So what went into a context can be grepped later. (Prevents: a result nobody can tie to what the role was shown.)
- `tools/clean` removes a task's raw logs and transcripts once the task is closed, the retention period has
  passed, and every non-bookkeeper run of the task has its session summary. The manager runs it; nothing
  deletes by itself. (Prevents: a cited log deleted before anyone read it.)

## 9. Deploy safety

`input/procedure.md` names the test, install/deploy and cleanup commands and the deploy class. A reversible
promotion may run on acceptance. A production or otherwise irreversible action is never run by an agent: it
is a human action, and the task waits for it. (Prevents: an unattended push to a live system.)

## 10. Failure modes (levels B and A)

A human owns `input/failure-modes/<module>.md`; agents propose entries as findings. Each entry, in prose: the
failure mode (guide words: omission, commission, wrong value, stale value, early, late, silent loss); local
effect; effect on dependents found by walking `tools/depgraph` up to the product; severity; detection (a named
test, so it appears in the trace); whether it is silent; common cause (a config flag, a shared library,
builder and reviewer on the same model). A failure mode with no detection is a finding. The process gets the
same analysis: each planted defect of the gate suite corresponds to a failure mode of a role.

## 11. Parameters (provisional; override in `input/levels.md`)

Retention 24 h after task close · lock length 3 h · role time limit: the `Timeouts`
sentence of `input/assignments.md` (20 min when it cannot be read); a run past it is not stopped — the run record and
`asdlc lock status` say so, and `asdlc stop <runId>` stops it ·
`AGENTS.md` ≤ 120 lines.
