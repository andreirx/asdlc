# T-012 — coverage of the sources by the drafts

Thirty-eight drafts, `HLR-001` to `HLR-038` (thirty after round 1; round 2, after review R-T-012-1, split six of
them and added one; round 3, after R-T-012-2, added HLR-038: see the end of section 3). Each line below is one section, invariant, rule or statement of the sources
and the draft that carries it. "Owns" in the text of a draft means: the rule is stated there once; another draft
that touches it names that draft and does not state the rule again.

Sources read: `process/input/hlr/HLR-000-asdlc.md` (sha256 2614fd8d…), every `process/input/human-*.txt` (29
files), `process/input/decisions/DEC-001…004`, `process/input/waivers/W-001…004`, `process/input/assignments.md`
(for the two time limits), and finding F-004 for the seventeen
earlier drafts. Not used as a source of requirements: `PROCESS.md`, the prompts, other findings, task records (they
were read only to learn what question a short answer of the owner replied to).

## 1. HLR-000, section by section

| HLR-000 | Carried by |
|---|---|
| Opening paragraph (instructions to the manager session for revision 2) | not carried: an instruction for the S1r session, not a behaviour of the product |
| §1 first paragraph (what asdlc gives a repository) | HLR-021 (AGENTS.md plus `process/`); the parts it lists: roles and what each reads and writes HLR-004, how much process per level HLR-006 |
| §1 "the right context for the right task" | HLR-004 |
| §1 "every rule, file and check must name the failure it prevents, or it is removed" | HLR-034 |
| §2 two roots; the manager lost track; roles drifted | HLR-001 (the need), HLR-004 (the need) |
| §2 state lived in a long conversation; one root and state in files; any session replaced by a fresh one | HLR-001 (one root), HLR-002 (state in files) |
| §3 no orchestrator, daemon, queue or scheduler | HLR-010 |
| §3 no script that chains roles | HLR-010 |
| §3 no vendor lock-in | HLR-013 |
| §3 no database | HLR-002 |
| §3 no structured-data format for records | HLR-005 |
| §4 opening paragraph (why JSON was a mistake) | HLR-005 (the need) |
| §4 rules 1 to 9 | HLR-005, each rule in the brief's words |
| §5 the tree; "only `process/.local/` is gitignored" | HLR-021: every path, and for each file what it holds, in the brief's words (among them: `VERSION` is plain text; `task.md` holds acceptance criteria, must-not-change list, level; `status.md` holds state, lock, conversation ids, timestamps; `.local/` holds raw provider logs, transcripts, activity). A comment of the tree that states a rule is carried by the draft that owns the rule, which the tree names: `input/` HLR-003, `failure-modes/` HLR-015, `waivers/` HLR-011, `llr/` HLR-025, `sessions/` HLR-014, `findings/` HLR-035, `roles/` and `packs.md` HLR-004, `trace/` HLR-025, `gate/` HLR-011, `tools/` HLR-020 |
| §5 `AGENTS.md` at most 120 lines, routes by role | HLR-021 |
| §5 `docs/VISION.md` | HLR-021 (the place); its content: not carried, the brief says only "why this exists" |
| §5 `conception.md`, `procedure.md`, `ledger/`, `verification/reviews/`, `verification/coverage/` | HLR-021 (the place); the brief gives each only its one layout line (see OPEN 9 for `procedure.md`) |
| §6.1 One root | HLR-001 |
| §6.2 State is in files; every session begins with `orient` | HLR-002 |
| §6.3 Human-written and derived are separate; an agent change under `input/` is a gate finding | HLR-003 |
| §6.4 Facts and hints are labeled | HLR-012 |
| §6.5 Tools do not sequence | HLR-010 |
| §6.6 Independence | the builder's transcript and reasoning are never received: HLR-007. "Receives the diff, the requirements and the test report": for the reviewer, the Reviewer row of HLR-004; for the verifiers §6.6 and §7 differ and no draft decides it (see OPEN 18) |
| §6.7 Claims need evidence | HLR-008 |
| §6.8 Records are append-only | HLR-019 (see OPEN 2) |
| §6.9 "Context has a budget. each role pack reports its size." | the size report: HLR-004. The budget: superseded by `human-2026-11-29-21-27.txt` (no context budget) (see OPEN 1) |
| §6.10 Decline with a path | HLR-035 |
| §6.11 The process never halts | HLR-009 |
| §6.12 Everything pauses and resumes; every tool is idempotent | HLR-002 (see OPEN 3) |
| §6.13 Format never fails work | HLR-005 |
| §7 the table of roles (reads, writes, never sees) | HLR-004; the "never sees the builder's transcript or reasoning" entries: HLR-007 |
| §7 `orient` prints the pack and the legal next transitions; the manager reruns it | HLR-004 |
| §7 the bookkeeper runs on a cheap model and summarizes each run | HLR-014 |
| §7 the bookkeeper fills header lines; never changes prose or a verdict | HLR-005 |
| §7 roles are invocable as skills and as headless runs | HLR-004 |
| §8 a task is the pause point; the human may pause at the end of any task | HLR-002 |
| §8 a role may continue its conversation within a task; ids in `status.md` | HLR-018 |
| §8 continuation is an optimization | HLR-018; `--fresh` starts from files alone and must always work, and the resume test with `--fresh`: HLR-002 |
| §8 between tasks, sessions start fresh | HLR-002 |
| §9 the summary of each run is committed and kept as task evidence | HLR-014 |
| §9 raw logs and transcripts stay in `.local/`; `clean`; the manager runs it; nothing deletes by itself | HLR-036 |
| §9 parameters in `PROCESS.md`: retention 24 hours | HLR-036 |
| §9 parameters: lock expiry 3 hours | HLR-037 |
| §9 parameters: role timeouts 20 and 120 minutes | HLR-030: they are parameters, and the longer one is 120 minutes (the sources agree). The 20 minutes and the file that lists them: not carried, the sources differ (see OPEN 5) |
| §10 level by consequence of failure; `level`; raise freely, lower by decision; highest level governs | HLR-006 |
| §10 the activity table | HLR-006 (whole, unchanged) |
| §10 "findings are recorded at every level" | HLR-035 |
| §10 "Failure modes" (whole subsection) | HLR-015 |
| §11 the states; lower levels skip; each transition has an exit criterion the gate evaluates | HLR-022 |
| §11 a task that cannot advance stays where it is; nothing else stops | HLR-009 |
| §11 pull and directed modes | HLR-023 (directed), HLR-037 (pull) |
| §12 TypeScript on Node 20 or later; unit tests | HLR-020 |
| §12 the list of tools (that each exists) | each tool by the draft that owns it, in the rows below; HLR-020 does not ask for any tool to exist |
| §12 "each follows section 4" | HLR-005 |
| §12 `orient` | HLR-004 |
| §12 `depgraph`, `lexmap`, `impact` | HLR-012 |
| §12 `level` | HLR-006 |
| §12 `trace` | HLR-025 |
| §12 `independence` | HLR-007 |
| §12 `config-parity` | HLR-026 |
| §12 `gate`, waivers, `--enforce` | HLR-011; "never for format": HLR-005 (rule 5); "whether the review record addresses every impact-set item": the rule in HLR-012, the gate's report of a breach in HLR-011 (planted case 10) |
| §12 `run-role` | HLR-013; `--fresh` ignores any stored conversation: HLR-002 |
| §12 `clean` | HLR-036 |
| §12 `view` | HLR-032 (see OPEN 10) |
| §12 `init`, `doctor` | HLR-021 |
| §12 the ten planted defects | HLR-011 (the list; each names the draft that owns the broken rule) |
| §12 the four cases the gate must not fail | HLR-005 |
| §12 the scenario suite for role prompts | HLR-016 |
| §13.1 `template/` | HLR-021 |
| §13.2 `init`, `doctor`, the tools with tests | HLR-021 (`init`, `doctor`); each tool by the draft that owns it; HLR-020 (their tests); both halves of the planted suite: HLR-011 and HLR-005 |
| §13.3 `PROCESS.md`, `AGENTS.md` | HLR-021 |
| §13.3 `system.md`, `packs.md`, the nine role prompts | HLR-004 |
| §13.4 the asdlc repository runs on its own process | HLR-017 |
| §13.5 a README covering install, both modes and stated limits | HLR-021 |
| §14.1 `init` produces the full tree | HLR-021 |
| §14.2 the walk test | HLR-002 |
| §14.3 one level-C task end to end | HLR-022 |
| §14.4 the gate reports every planted defect | HLR-011 |
| §14.4 the gate fails none of the format cases | HLR-005 |
| §14.5 the resume test | HLR-002 |
| §14.6 no agent-authored change under `process/input/` in the demo | HLR-003 |
| §14.7 `AGENTS.md` at most 120 lines | HLR-021 |
| §14.7 each role pack reports its size | HLR-004 |
| §14.8 no JSON or YAML file under `process/` or `template/` | HLR-005 |
| §15 the work plan (S0 to S4) | not carried: a plan of slices, not a behaviour; "the human may pause at the end of any slice" is in HLR-002 |
| §16 personal repository, its address, the Apache license | not carried: facts about the repository, with nothing to accept at the system boundary |
| §16 levels are named A to D | HLR-006 |
| §16 all providers of agent-manager are carried over | HLR-013 |
| §16 `lexmap` and the viewer ship in version one | HLR-012 (`lexmap`), HLR-032 (the viewer) |
| §16 the process never blocks or fails; everything pauses and resumes | HLR-009; HLR-002 |
| §16 conversation continuation, files always sufficient (F-001) | HLR-018 (continuation); HLR-002 (the files are sufficient) |
| §16 challenge and rebuttal are an exit criterion of `designed` at B and A (F-002) | HLR-022 (the exit criterion), HLR-006 (the levels, in the table); whether level B has a condition is not decided by a draft (see OPEN 17) |
| §16 records are Markdown; JSON is dropped; the bookkeeper is kept (F-003) | HLR-005 |
| §16 HLRs are drafted from the brief for the human to adopt (F-004) | HLR-003 |
| §16 `input/assignments.md` holds role assignments (F-005) | HLR-013 |
| §16 all tooling is TypeScript (F-006) | HLR-020 |
| §16 run summaries are task evidence; raw transcripts are temporary | HLR-014; HLR-036 |

## 2. The human statements, decisions and waivers

| Source | What it says | Carried by |
|---|---|---|
| `human-2026-11-29-20-52.txt` | start the work from the brief | not carried: the instruction that started the work |
| same | the summaries can be kept as task evidence | HLR-014 |
| `human-2026-11-29-21-08.txt` | the whole run record is waste; a cheap model summarizes | HLR-014 |
| same | transcripts for 24 hours | HLR-036 |
| same | F-001 keep continuation; pause at the end of a slice; resume from files | HLR-018; HLR-002 |
| same | F002 - b | HLR-006 (table), HLR-022 |
| same | F-003 drop JSON, keep Markdown, keep the bookkeeper | HLR-005 |
| same | F004 draft the HLRs for me to adopt | HLR-003 |
| same | F005 assignments from what works in agent-manager | HLR-013 |
| same | F006 tooling and the dependency mapper in TypeScript | HLR-020 |
| `human-2026-11-29-21-27.txt` | no context budget | HLR-004 (the pack reports its size; no budget) |
| `human-2026-11-30-09-25.txt` | the manager stores the human's product input in `process/input` as `human-date-time.txt`, without ceremony | HLR-003 |
| `human-2026-11-30-09-28.txt` | put my earlier messages there too | HLR-003 (the rule); the one-time act itself: not carried |
| `human-2026-11-30-09-40.txt` | only what is clearly from the human and relevant to the product; not text of another AI | HLR-003 |
| `human-2026-11-30-09-46.txt` | record at each turn what went into the packet, short, links and sizes, like CSV | HLR-027 |
| same | "in the session summaries" | superseded by `human-2026-11-30-15-34.txt` (item 6): the CSV is in the run record only — HLR-027 |
| same | no first-line verbiage in the `human-*.txt` files | HLR-003 |
| `human-2026-11-30-15-12.txt` | the manager sends the packet to a builder session, then calls a reviewer session | HLR-023 |
| `human-2026-11-30-15-13.txt` | keep the LLRs and the code; call a reviewer with gpt-6.1-sol | not carried: a ruling on the T-003 work only |
| `human-2026-11-30-15-32.txt` | not about the vision or goals = not our problem | HLR-028 |
| same | no handling of all combinations; for agents to run; intelligible, not brittle scripts; detect and kill or inspect a running session | HLR-029 |
| `human-2026-11-30-15-34.txt` | items 3, 4, 5, 8 (questions about situations in a review's list) | not carried: the numbered list is not in `process/input/`; the rule the owner applied is HLR-028 and HLR-029 |
| same | item 6: the CSV exists, no second copy | HLR-027 |
| same | item 7 is just ceremony | HLR-028 (as a source of the rule) |
| same | item 9: a session id is valid with a provider | HLR-018 |
| same | item 10: agents are not deterministic | HLR-029 (as a source) |
| `human-2026-11-30-15-40.txt` | the lock race is not realistic | HLR-037 |
| same | never several agents on one worktree; a swarm gets one worktree each; one role at a time | HLR-024 |
| same | item 4 (why would a reviewer and a verifier run at once; "rebuilding a folder") | answered by the one-at-a-time rule, HLR-024 |
| `human-2026-11-30-15-41.txt` | a changed provider must not fail; remove the session id and start new | HLR-018 |
| `human-2026-11-30-15-42.txt` | remove the snapshot | HLR-024 (no snapshot) |
| `human-2026-11-30-16-11.txt` | the builder commits its own work, corrections included; `main`, or a branch and a pull request in a swarm | HLR-033 |
| same | the process is not supposed to block, it is supposed to guide | HLR-009 |
| same | "so yes we start T-004" | not carried: a go-ahead for one task |
| `human-2026-11-30-16-30.txt` | the bookkeeper's model is gpt-6-luna | not carried: a value in `assignments.md` |
| `human-2026-11-30-16-42.txt` | "yes" | not carried: an answer to a session question, with no product statement of its own |
| `human-2026-11-30-17-02.txt` | "defer and adopt" | not carried: the owner's disposition of review R-T-004-3 (and the adoption of W-001) |
| `human-2026-11-30-17-21.txt` | "gpt is codex of course" | not carried: a value for `assignments.md` |
| `human-2026-11-30-17-39.txt` | not required, but warn so it is no loophole (the answer on a `Start commit` line that is present but blank) | HLR-031 |
| same | ignore `.obsidian` | not carried: a separate instruction about a folder of the owner's editor in this repository (it is in `.gitignore`); not a behaviour of the product |
| `human-2026-11-30-17-44.txt` | the time limit does not kill the builder; check progress and decide | HLR-030 |
| `human-2026-11-30-17-48.txt` | keep the watchdog | HLR-030 (see OPEN 6) |
| same | take the task identity from the newest builder run record | HLR-031 (see OPEN 7 for what stays unstated) |
| `human-2026-11-30-17-49.txt` | approve T-007 | not carried: a merge decision (DEC-001) |
| `human-2026-11-30-17-52.txt` | the manager should take a trivial decision itself | not carried by a draft: how far it reaches into the human gate at merge (HLR-006) is for the owner to say (see OPEN 4) |
| `human-2026-11-30-17-56.txt` | asdlc is at level B | HLR-017 |
| `human-2026-11-30-18-16.txt` | "1" | HLR-017 through DEC-002 |
| `human-2026-11-30-18-27.txt` | approve T-010 | not carried: a merge decision (DEC-003) |
| `human-2026-11-30-18-38.txt` | split HLR-0 into orthogonal, independent requirements | not carried: it is the instruction this task carries out |
| `human-2026-11-30-19-16.txt` | leave gpt-6-luna | not carried: a value in `assignments.md` |
| same | "yes I agree on the unknown error fix" (finding F-016, item 2) | HLR-038 |
| same | approve T-004; adopt the waivers for T-003 | not carried: a merge decision (DEC-004) and the adoption of W-002 to W-004 |
| `DEC-001` | the merge approval of T-007 | not carried: a decision on one task, an instance of the human gate at merge of HLR-006 |
| same | what T-007 is: a task's start commit for the reviewer's diff and the candidate baseline | HLR-031 |
| `DEC-002` | asdlc's tasks run at level C, with the owner's merge gate, until T-006; T-006 and later tasks are level B; T-006 re-verifies `run-role`, the gate and the trace tool at level B before asdlc is installed anywhere else | HLR-017 (whole) |
| `DEC-003` | the merge approval of T-010 | not carried: a decision on one task |
| same | what T-010 is: a task's candidate is the one its newest builder run recorded | HLR-031 |
| `DEC-004` | the merge approval of T-004 | not carried: a decision on one task |
| `W-001` | clears the finding `T-004:input:process/input/assignments.md` for commit 32cc0cb, the correction the owner stated and the manager made | not carried as a rule: it clears one finding on one commit. It is an instance of a waiver (HLR-011). Whether such corrections are outside the gate finding by rule is OPEN 8 |
| `W-002`, `W-003`, `W-004` | each clears one gate finding of T-003 | not carried: instances of a waiver (HLR-011) |

## 3. The seventeen drafts of finding F-004

| F-004 draft | Result | Why |
|---|---|---|
| HLR-001 One root | kept as HLR-001 | — |
| HLR-002 State is in files; sessions are replaceable | split: HLR-002 and HLR-018 | continuation is an optimization the owner can change or drop without touching the guarantee that files suffice; HLR-002 also takes §6.12 from the old HLR-010 |
| HLR-003 Human-written and derived are separate | kept as HLR-003, changed | "written by humans only" is superseded by `human-2026-11-30-09-25.txt` and `-09-40.txt`: the manager stores the human's words |
| HLR-004 Roles with context packs | kept as HLR-004 | the `AGENTS.md` line limit moved to HLR-021; the transcript rule is named, not restated (HLR-007) |
| HLR-005 Records are Markdown; format never fails work | kept as HLR-005 | the nine rules are now in the brief's words |
| HLR-006 Assurance level by consequence of failure | kept as HLR-006 | the table is now inside the draft, since the draft must stand without HLR-000 |
| HLR-007 Independence | kept as HLR-007 | the per-level wording is no longer repeated; it names the Review row of HLR-006 |
| HLR-008 Claims need evidence; records are append-only | split: HLR-008 and HLR-019 | two invariants, two concerns; "the task status snapshot excepted" was dropped because no source says it (OPEN 2) |
| HLR-009 The process never halts | split: HLR-009 and HLR-035 | "decline with a path" (findings) is its own invariant and can be kept without the other; the demo case in the acceptance was dropped: not in the sources |
| HLR-010 Tools do not sequence and resume from files | split: HLR-010 (no sequencing), HLR-020 (how tools are made); resume moved into HLR-002 | three concerns; the definition "the same arguments yield the same files" was dropped because no source says it (OPEN 3) |
| HLR-011 The gate is trusted through planted defects | kept as HLR-011 | it now owns the list of ten and names the owner of each broken rule |
| HLR-012 Impact for the reviewer, facts and hints apart | kept as HLR-012 | — |
| HLR-013 Providers are replaceable; deploy is safe | split: HLR-013 keeps providers; the deploy half is dropped | read-only postures, the `DECISION_REQUIRED` block, `--dry-run` and who runs the procedure are not in the sources (OPEN 9); "an irreversible action waits for a human" is in HLR-009 |
| HLR-014 Run summaries are evidence; raw material is temporary | split: HLR-014 (summaries) and HLR-036 (retention of raw material) | "a run record and a condensed transcript" was dropped: not in the sources; the header fill is owned by HLR-005 |
| HLR-015 Failure modes drive the level at B and A | kept as HLR-015 | — |
| HLR-016 Role prompts are trusted through scenarios | kept as HLR-016 | "at least one scenario per role" was dropped: not in the sources |
| HLR-017 Self-hosting | kept as HLR-017, changed | level B and DEC-002 added (`human-2026-11-30-17-56.txt`); the bootstrap sentence was dropped: it comes from finding F-008, not from the owner |

New drafts, which no F-004 draft had: HLR-021 (layout and install: §5 had no draft), HLR-022 (task states), HLR-023
(directed mode) and HLR-037 (pull mode: §11 had no draft), HLR-024 (one role at a time in a worktree), HLR-033 (the
builder commits), HLR-025 (traceability) and HLR-026 (config parity: tools of §12 that had no home), HLR-027 (context
accounting), HLR-028 (the scope rule), HLR-029 (agents decide), HLR-030 (the run time limit), HLR-031 (start commit
and candidate), HLR-032 (the viewer), HLR-034 (every rule names its failure).

Round 2 (after review R-T-012-1). The rule applied to every draft: a draft whose parts the owner could keep one
without the other is split. Splits: HLR-020 → HLR-020 (how tools are made) and HLR-032 (the viewer); HLR-024 →
HLR-024 (one role per worktree) and HLR-033 (builder commits); HLR-009 → HLR-009 and HLR-035; HLR-014 → HLR-014 and
HLR-036; HLR-023 → HLR-023 (directed) and HLR-037 (pull); HLR-028 → HLR-028 (the owner's scope rule) and HLR-034
(§1's rule). Added: HLR-031. Round 3 (after R-T-012-2) added HLR-038 (the provider's reason for a failed call) and took the list
of tool names out of HLR-020. Drafts that still hold more than one sentence of rule, and why they stay whole: HLR-003
(the manager's storing of the human's words is the qualification of "agents do not change input"; apart, the first
would read as forbidding the second); HLR-021 (`init` installs exactly this tree); HLR-030 (the watchdog sentence is
the owner's ruling on the same question, what ends a run); HLR-031 (the candidate's baseline is the start commit).

## 4. Where two drafts touch, and which one owns the rule

A draft that names another draft's rule gives the id and the topic, not the content of the rule. No acceptance
section asks for something that another draft owns. No draft's acceptance repeats a planted case: the list is in
HLR-011 alone.

| Rule | Owner | Named by |
|---|---|---|
| what each role reads and writes (the pack table) | HLR-004 | HLR-007 |
| no reviewer, verifier or challenger gets the builder's transcript or reasoning | HLR-007 | HLR-004 (the "see HLR-007" cells) |
| who must review at each level (the Review row) | HLR-006 | HLR-007 |
| the files are always enough; `--fresh` | HLR-002 | HLR-018 |
| the list of planted defects the gate must report | HLR-011 | no other draft; HLR-011 names, for each case, the draft whose rule the case breaks |
| the format cases the gate must not fail; no tool fails for format | HLR-005 | HLR-011 |
| `level` proposes from failure-mode severity | HLR-006 | HLR-015 states only the module's level |
| that a tool exists, and what it does | the draft of the tool's concern | HLR-020 (states only how tools are made) |
| the bookkeeper fills header lines | HLR-005 | HLR-004 (the pack table) |
| the bookkeeper's run summary | HLR-014 | HLR-004 (the pack table), HLR-021 (the path) |
| a task that cannot advance stays where it is | HLR-009 | HLR-022 |
| findings | HLR-035 | HLR-009, HLR-021 (the path) |
| the states a level skips; where challenge and rebuttal are asked | HLR-006 | HLR-022 |
| the transitions | HLR-022 | HLR-023, HLR-037 |
| who may write under `process/input/` | HLR-003 | HLR-021 (the path) |
| the rules for `tools/`, `prompts/`, `failure-modes/`, `waivers/`, `llr/`, `trace/`, `gate/` | HLR-020, 004, 015, 011, 025, 025, 011 | HLR-021 (the paths) |
| what `status.md`, `task.md`, `VERSION` and `.local/` hold | HLR-021 | none; the rules for the state, the lock, the conversation ids and the retention are in HLR-022, 037, 018, 036 |
| the review record addresses every impact-set item | HLR-012 | HLR-011 (planted case 10) |
| raw run material | HLR-036 | HLR-014 |
