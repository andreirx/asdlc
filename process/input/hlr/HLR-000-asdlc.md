# Brief, revision 2: `asdlc`

You are the manager session. This revision replaces the first brief as `process/input/hlr/HLR-000-asdlc.md`. The human places it there; you do not edit it. S0 and S1 are done. Where their output conflicts with this revision, this revision governs: list each conflict as a finding, fix it, and continue. Where this brief is silent or contradicts itself, write a finding and ask.

## 1. Goal

`asdlc` gives any working repository an in-repo agentic SDLC: a small `AGENTS.md` plus a `process/` folder that tells agents how to work, which role does what, what each role may read and write, and how much process a task needs for its assurance level.

The aim is the right context for the right task. Every rule, file and check must name the failure it prevents, or it is removed.

## 2. The problem being fixed

agent-manager ran from two roots. The manager reloaded the tool's documentation while builder and reviewer read the target's, so the manager lost track of what it managed and the roles drifted apart. State lived partly in a long conversation, which diluted.

`asdlc` uses one root and state held in files. The process lives in the target repo, every role runs there, and any session can be replaced by a fresh one that reads the files.

## 3. Non-goals

- No orchestrator, daemon, queue or scheduler.
- No script that chains roles.
- No vendor lock-in.
- No database.
- No structured-data format for records. See section 4.

## 4. Records and formats

The first brief asked for JSON records and JSON tool output. That was a mistake. A strict format where none is needed adds friction and produces fake errors: correct work rejected because its record did not parse. These rules replace it.

1. **One format: Markdown.** No JSON and no YAML in anything a role or a human writes or reads.
2. **A record is prose first.** It may open with a few `Key: value` lines where a tool needs a fact.
3. **Headers are few.** A key exists only if a named tool reads it. `PROCESS.md` lists every key and the tool that reads it. A key no tool reads is removed.
4. **Reading is lenient.** Case and order do not matter. Unknown keys are ignored. A missing or unreadable key reads as `unknown`.
5. **`unknown` is never an error.** The tool reports it. The bookkeeper fills it from the prose. If the bookkeeper cannot, it becomes a finding. No tool exits with a failure because of a format problem.
6. **No role writes for a parser.** If a tool needs a fact a role left out, the bookkeeper adds it. A role is never sent back to fix formatting.
7. **Names carry facts.** Where a folder or file name already states something, no header repeats it.
8. **Tools print plain text** that a person can read. A tool that leaves a record writes Markdown.
9. **JSON stays inside provider adapters,** where a provider CLI emits it. Nothing outside an adapter sees it.

## 5. Layout in a target repo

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

## 6. Invariants

1. **One root.** Every role runs with the target repo root as working directory.
2. **State is in files.** Every role session begins by running `tools/orient`.
3. **Human-written and derived are separate.** An agent change under `process/input/` is a gate finding.
4. **Facts and hints are labeled.** Dependency and trace data are facts. `lexmap` results are hints and never appear in a fact list.
5. **Tools do not sequence.** A tool launches one role or reports state.
6. **Independence.** A reviewer or verifier receives the diff, the requirements and the test report. It never receives the builder's transcript or reasoning.
7. **Claims need evidence.** "Tests pass" points to a stored output file.
8. **Records are append-only.** Corrections are appended.
9. **Context has a budget.** each role pack reports its size.
10. **Decline with a path.** An agent that cannot proceed writes a finding with a reason and a proposed fix. Findings are filed against the process, not against an agent.
11. **The process never halts.** A gap, a mismatch, a failed gate or a failed test leaves that one task unaccepted and opens a fix task. Other ready work continues. Two things wait for a human, and only the task involved waits: an irreversible action, and a human gate its level requires.
12. **Everything pauses and resumes.** Every tool is idempotent. A stopped run restarts from files with no repair step.
13. **Format never fails work.** Section 4 applies to every tool.

## 7. Roles and context packs

| Role | Reads | Writes | Never sees |
| --- | --- | --- | --- |
| Manager | `PROCESS.md`, task record, level, open findings, last session summary, gate result | status transitions, findings | source beyond what a decision needs; the tooling's own documentation |
| Builder | task record, linked LLRs, design note, must-not-change list, module ledger, dependency slice, `lexmap` hints | code, tests, test report, ledger entries, findings | other tasks |
| Reviewer | diff, linked HLR and LLRs, must-not-change list, impact set, test report | review record | builder transcript or reasoning |
| Requirements verifier | HLRs and the task's LLRs | verification record | code |
| Trace verifier | trace output, requirements, tests | verification record | builder transcript |
| Coverage verifier | coverage output, requirements, tests | verification record | builder transcript |
| Challenger | design note and its listed decisions | challenge record | builder transcript |
| Rebutter | design note and the challenge | rebuttal record | nothing further |
| Bookkeeper | one run's transcript; records with `unknown` keys | session summary; missing header lines | nothing further |

`tools/orient --role <r> --task <t>` prints that pack and the legal next transitions. The manager reruns it after every role returns.

The bookkeeper runs on a cheap model. It summarizes each run into `output/sessions/S-<runId>.md` and fills header lines a role left out. It never changes a record's prose and never changes a verdict.

Roles are invocable both as skills and as headless runs.

## 8. Conversations and files

- A task is the natural pause point. The human may pause the process at the end of any task.
- Within a task, a role may continue its provider conversation to reuse the context cache. Conversation ids are recorded in `status.md`.
- Continuation is an optimization. `run-role --fresh` starts from files alone and must always work. The resume test runs with `--fresh`.
- Between tasks, sessions start fresh.

## 9. Evidence and retention

- The bookkeeper's summary of each run is committed and kept as task evidence.
- Raw provider logs and transcripts stay in `process/.local/`.
- `tools/clean` removes raw material for a task once the task is closed and the retention period has passed. The manager runs it. Nothing deletes by itself.
- Retention period, lock expiry and role timeouts are parameters listed in `PROCESS.md`. Current provisional values: 24 hours, 3 hours, 20 and 120 minutes.

## 10. Assurance levels

Level is set by the consequence of failure. `tools/level` proposes it from failure-mode severity where a failure-modes file exists, otherwise from dependency reach, plus the rules in `input/levels.md`. A human may raise it freely. Lowering it needs a recorded decision. The highest level touched governs the task.

| Activity | D: isolated, reversible | C: one module | B: crosses modules | A: crosses products, data, or irreversible |
| --- | --- | --- | --- | --- |
| Task record with acceptance criteria | yes | yes | yes | yes |
| Link to an HLR | optional | yes | yes | yes |
| LLRs | no | brief | full | full, human-approved |
| Design note | no | no | yes | yes, with rejected alternatives, human-approved |
| Challenge and rebuttal of design decisions | no | no | yes, when the note lists decisions | yes |
| Must-not-change list | no | yes | yes | yes |
| Review | sampled | one reviewer, separate session | reviewer on a different model, or a human | independent reviewer and a human owner |
| Requirements verification | no | no | yes | yes, independent |
| Traceability | no | task to test | HLR to LLR to code to test | both directions, derived requirements reported upward |
| Test evidence | tests run | requirement-based tests | plus coverage of changed lines | plus decision coverage of changed code and a run in the real environment |
| Deactivated code and config parity | no | no | yes | yes |
| Human gate | none | at merge | at design and merge | at requirements, design and merge |

Findings are recorded at every level.

### Failure modes

For modules at levels B and A, a human owns `process/input/failure-modes/<module>.md`. Agents propose entries as findings.

Each entry records, in prose: the failure mode; its local effect; its effect on dependents, found by walking `depgraph` up to the product; severity; how it is detected; and whether it is silent.

Guide words: omission, commission, wrong value, stale value, early, late, and silent loss (a function gone with nothing reporting it).

- A module's level is the worst severity any of its failure modes reaches.
- A failure mode with no detection is a finding.
- A detection names a test, so it appears in the trace.
- Common cause is listed: anything shared that defeats two checks at once, such as a config flag, a shared library, or a builder and reviewer on the same model.

The process gets the same analysis. Each planted defect in the gate suite corresponds to a failure mode of a role.

## 11. Task states and modes

States: `proposed`, `specified`, `designed`, `built`, `reviewed`, `verified`, `accepted`, plus `revise`. Lower levels skip states per the table. Each transition has an exit criterion that `tools/gate` evaluates. A task that cannot advance stays where it is with its findings listed; nothing else stops.

Two modes use the same transitions:

- **Pull.** An agent picks a ready task (dependencies accepted, inputs present), takes the lock in `status.md`, and works it. Stale locks expire.
- **Directed.** A manager session, started by a human, launches roles and decides transitions.

## 12. Tools

All in TypeScript on Node 20 or later, including the dependency mapper. Each has unit tests. Each follows section 4.

- `orient`: prints a role's pack and legal next transitions.
- `depgraph`: module dependencies and each module's reach to the whole system.
- `lexmap`: carried over; output labeled as hints.
- `level`: proposes an assurance level with reasons.
- `impact`: for a change, the union of dependency reach, trace links, failure modes of touched modules, related findings and `lexmap` hints, with facts and hints separated. This is the reviewer's impact set.
- `trace`: requirement, code and test links; lists anything unlinked as derived.
- `independence`: checks author and reviewer differ as the level requires, using `input/assignments.md` and the run records.
- `config-parity`: per-product diff of enabled flags or options against a reference.
- `gate`: evaluates a task against its level, including whether the review record addresses every impact-set item. Reports findings with severity. A waiver clears a finding. `--enforce` gives CI a failing exit code for real findings at the task's level, never for format.
- `run-role`: launches one role headless through a provider adapter, with its pack. `--fresh` ignores any stored conversation.
- `clean`: removes expired raw material from `.local/`.
- `view`: the read-only viewer, carried over.
- `init`, `doctor`: install the template; check a target is ready.

The gate is trusted through a planted-defect suite. It must report each of these: a requirement with no test; a test with no requirement that is not flagged as derived; a self-review; a level too low for a change that crosses a module boundary; an agent edit under `input/`; a claim with no evidence file; a flag undefined for one product; a transition taken without its exit criterion; a failure mode with no detection; a review record that skips an impact-set item.

The suite also holds cases the gate must not fail: a record with a damaged header, a record with keys in another order or case, a record with extra keys, and a record with no header at all. Each must read as `unknown` where needed and go to the bookkeeper.

Role prompts are trusted through a scenario suite that measures how often agents follow them. It is rerun when a model or provider changes.

## 13. Deliverables

1. `template/`: the tree in section 5.
2. `init`, `doctor`, and the tools in section 12, with tests and both halves of the planted suite.
3. `PROCESS.md`, `AGENTS.md`, `system.md`, `packs.md` and the nine role prompts.
4. The `asdlc` repo running on its own process.
5. A README covering install, both modes, and stated limits.

## 14. Acceptance criteria

1. `init` on a sample repo produces the full tree.
2. **Walk test.** A fresh headless agent told only "read AGENTS.md and report the status of T-001" reports it correctly from files.
3. One level-C task runs end to end on the sample repo, with every artifact in its place.
4. The gate reports every planted defect and fails none of the format cases.
5. **Resume test.** A manager session is stopped mid-task. A new one resumes with `--fresh` and nothing is lost.
6. No commit in the demo shows an agent-authored change under `process/input/`.
7. `AGENTS.md` is at most 120 lines, and each role pack reports its size.
8. No JSON or YAML file exists under `process/` or `template/`, apart from what a provider writes into `.local/`.

## 15. Work plan

- **S0, S1.** Done.
- **S1r.** Reconcile S1 with this revision. Known items: `packs.yaml` becomes `packs.md`; any wording that requires a header or treats a malformed one as a finding against the role is rewritten to section 4; the header-key list is added to `PROCESS.md` with the tool that reads each key; the drafted HLR-001 to HLR-015 are re-derived from this revision. Report the changes; no stop.
- **S2.** Tools, tests, planted suite.
- **S3.** Demo run on a sample repo; walk test and resume test.
- **S4.** Report: what was built, what was not, known gaps, measured pack sizes.

The human may pause at the end of any slice.

## 16. Decisions on record

- `asdlc` is a personal repository, https://github.com/andreirx/asdlc.git, under the Apache license.
- Levels are named A to D.
- All providers agent-manager supports are carried over. `lexmap` and the viewer ship in version one.
- The process never blocks or fails; it continues with fixes. Everything pauses and resumes.
- Conversation continuation is kept for cache reuse, with files always sufficient (F-001).
- Challenge and rebuttal are an exit criterion of `designed` at B and A (F-002).
- Records are Markdown. JSON is dropped. The bookkeeper is kept (F-003).
- HLRs are drafted from this brief for the human to adopt (F-004).
- `input/assignments.md` holds role assignments (F-005).
- All tooling, including the dependency mapper, is TypeScript (F-006).
- Run summaries are kept as task evidence; raw transcripts are temporary.
