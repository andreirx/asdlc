Id: DDD-000
Title: Migration map agent-manager → asdlc (S0)
Task: S0
Status: approved with the human's answers of 2026-11-29 (appended at the end; the S0 text above them is kept as presented)
Date: 2026-11-29

# S0 — migration map: agent-manager → asdlc

Basis: `git ls-files` of agent-manager at commit 9314030 (248 tracked files, 51,701 lines), classified by this script; every file matched exactly one rule (the script fails otherwise). Headers, function maps and tests were read for every source module; docs by heading. Generated 2026-11-29.

Classes: **KEEP** = moves with at most path/name changes; **ADAPT** = the mechanism survives, its shape changes as stated; **DROP** = not carried (stays in agent-manager's history); **HOLD** = needs a human answer (a finding below).

## Totals

| Class | Files | Lines |
|---|---:|---:|
| KEEP | 45 | 9,522 |
| ADAPT | 38 | 10,702 |
| DROP | 153 | 30,089 |
| HOLD | 12 | 1,388 |

Of the ~15,600 lines of TypeScript source (tests excluded), the two files that carry the relay state machine and the assurance grammars — `relay-target.ts` (4,607) and `assurance.ts` (2,265) — are dropped with ≈ 600 lines salvaged; the provider adapters (2,449), lexmap (1,550), activity/transcript (520) and the viewer (930) are kept whole.

## The map

Rows are grouped by rule; "lines" is the sum over the files the rule matched.

| Files | Lines | Class | Goes to | Reason |
|---|---:|---|---|---|
| `.gitignore` | 44 | ADAPT | template .gitignore | today it ignores sessions/ and transcripts/ globally, which would hide process/output/sessions; the template ignores only process/.local/ (and node_modules) |
| `CLAUDE.md` | 522 | DROP | AGENTS.md (≤120 lines) + manager pack + input/ per target | the 522-line manual is the leak the blog describes; standing assignments are per-target human input (F-006); operator rules survive only with a cited failure |
| `README.md` | 459 | ADAPT | README.md | provider CLI prerequisites, permission posture, non-interactive operation, end-of-slice procedure (→ input/procedure.md template), shell install kept; relay launching dropped |
| `SYSTEM.txt` | 438 | KEEP | process/prompts/system.md (installed, digest in VERSION) | the shared rules brief §4 lists; stage-3 references removed; base.md merged in |
| `docs/ARCHITECTURE.md` | 669 | ADAPT | docs/ARCHITECTURE.md | layers and dependency rule kept; domain model → task/level/role/record; storage → §5 layout |
| `docs/MANAGER.md` | 300 | ADAPT | manager pack checklist | §4 "observe evidence, not activity theater" and §7 "restartable handoff" (→ session summary) kept; relay-specific closeout dropped |
| `docs/OPERATOR-LESSONS-ARCHIVE.md` | 434 | DROP | — | append-only history; stays here |
| `docs/PROCESS.md` | 197 | DROP | process/PROCESS.md is new (brief §5, §8, §9) |  |
| `docs/ROADMAP.md` | 74 | DROP | — | the ASSURANCE-4/5 plan is superseded by the brief |
| `docs/TECH-DEBT.md` | 1,011 | ADAPT | docs/TECH-DEBT.md (new register) | carry only debts of kept code: TD-012, 013, 016, 017, 035, 036, 037, 038, 039; TD-018..034 go with the assurance machinery |
| `docs/VISION.md` | 270 | ADAPT | docs/VISION.md | rewritten from process-is-context.md; the role/provider separation and "files are the record" kept |
| `docs/assurance/` (87 files: `ASSURANCE-0/approved-draft-identities.json`, `ASSURANCE-0/build-final.md`, `ASSURANCE-0/human-authorization.md`, `ASSURANCE-0/manager-acceptance.md`, …) | 7,021 | DROP | — | agent-manager's own historical records; stay in its history |
| `docs/contracts/` (4 files: `artifact-naming.md`, `first-slice-definition.md`, `slice-directory.md`, `target-owned-relay.md`) | 1,036 | DROP | — | replaced by the §5 layout and PROCESS.md |
| `docs/contracts/log-naming.md` | 148 | KEEP | process/.local/logs naming | unchanged pattern |
| `docs/contracts/prompt-assets.md` | 162 | ADAPT | process/VERSION + docs | digest pinning kept, root becomes process/prompts |
| `docs/contracts/provider-adapter.md` | 198 | ADAPT | docs/contracts/provider-adapter.md | minus reference delivery and sessions |
| `docs/contracts/` (2 files: `requirements-assurance-v1.md`, `requirements-assurance-v2.md`) | 1,796 | DROP | salvage: the H/L requirement shape and the sources list → HLR/LLR format and trace | 1,796 lines of record grammar replaced by files + gate |
| `docs/requirements/` (6 files: `README.md`, `baselines/ASSURANCE-1-INPUT-1.json`, `baselines/ASSURANCE-1-INPUT-2.json`, `baselines/ASSURANCE-1-INPUT-3.json`, …) | 725 | DROP | — | baseline pinning records |
| `docs/requirements/` (9 files: `am-req-001-target-owned-requirements.md`, `am-req-002-requirements-and-design-review.md`, `am-req-003-traceable-delivery-planning.md`, `am-req-004-baseline-bound-execution.md`, …) | 1,186 | HOLD | see F-004 | nine H requirements of agent-manager; candidates for asdlc HLRs if the human adopts them |
| `docs/research.txt` | 449 | DROP | — | 2026-04 discussion notes; the vision absorbed them |
| `docs/slices/` (11 files: `activity-1.md`, `lexmap-1.md`, `lexmap-eval-1.md`, `review-uninspected-1.md`, …) | 613 | ADAPT | docs/tools/<tool>.md | one doc per kept tool, rewritten from these |
| `docs/slices/` (9 files: `assurance-0-bootstrap.md`, `assurance-1-baseline-admission.md`, `assurance-1-conscious-recovery-amendment.md`, `assurance-1-diagnostics-amendment.md`, …) | 2,883 | DROP | — | history of the dropped machinery |
| `docs/slices/decision-review-mode-1.md` | 103 | HOLD | see F-002 |  |
| `fixtures/lexmap-eval/` (6 files: `amodx.md`, `django.md`, `glamCRM.md`, `leveldb.md`, …) | 1,198 | KEEP | fixtures/lexmap-eval/ | brief §4: lexmap and its evaluation fixtures |
| `` (4 files: `jest.config.mjs`, `package-lock.json`, `package.json`, `tsconfig.json`) | 4,482 | ADAPT | same files | name asdlc, bin "asdlc", scripts per tool; same TS strictness and jest ESM setup |
| `prompts/roles/bookkeeper.md` | 18 | DROP | see F-003 | roles write their own record files; the gate parses a header, transcribes nothing |
| `prompts/roles/builder-target.md` | 177 | ADAPT | process/prompts/roles/builder.md | relay mechanics (status.json phases, build-n.md) → pack file names; end-of-slice procedure → input/procedure.md |
| `prompts/roles/` (2 files: `builder.md`, `reviewer.md`) | 50 | DROP | — | self-host prompts |
| `prompts/roles/` (2 files: `decision-challenger.md`, `decision-rebutter.md`) | 99 | HOLD | see F-002 | adversarial decision review is not in the brief |
| `prompts/roles/manager.md` | 99 | ADAPT | process/prompts/roles/manager.md | pack excludes tool documentation (brief §7); keeps only rules that cite a failure (inv. 9) |
| `prompts/roles/reviewer-target.md` | 135 | ADAPT | process/prompts/roles/reviewer.md | the "what to inspect / how to judge" sections kept; verdict → review record; impact set replaces the relay context |
| `prompts/roles/supervisor-select.md` | 49 | DROP | — | selection becomes readiness (pull mode) or the manager's choice (directed mode) |
| `prompts/standalone-review.md` | 62 | ADAPT | pattern for the three verifier prompts | self-contained, evidence inlined, read-only — the independence posture of inv. 6 |
| `prompts/system/base.md` | 27 | KEEP | merged into process/prompts/system.md | non-interactive operation + DECISION_REQUIRED block |
| `scripts/` (21 files: `audit18-grader-judge.md`, `audit18-grader-matrix.md`, `audit18-supplemental.sh`, `audit19-grader-judge.md`, …) | 1,271 | DROP | — | target-specific operator scripts; they belong to those targets' operation, not to the process tool |
| `scripts/` (2 files: `lexmap-1-prechange-reviewer-context.mts`, `validate-allocation.ts`) | 103 | DROP | — | allocation grammar / one-off measurement |
| `slices/AM-001/` (3 files: `brief.md`, `design/design.md`, `status.json`) | 263 | DROP | — | self-host slice never completed |
| `src/adapters/activity/` (4 files: `capture.test.ts`, `capture.ts`, `ndjson-log.test.ts`, `ndjson-log.ts`) | 256 | KEEP | tools/run-role → .local/activity | live event log + transcript write at run end |
| `src/adapters/clock/index.ts` | 21 | KEEP | tools: clock adapter |  |
| `src/adapters/filesystem/` (2 files: `artifact-store.ts`, `index.ts`) | 155 | ADAPT | tools: fs adapter | with the port |
| `src/adapters/lexmap/` (2 files: `git-working-tree.test.ts`, `git-working-tree.ts`) | 360 | KEEP | tools/lexmap + tools/impact (hints section) | git working-tree enumeration; candidateLexicalHints → the hints half of impact |
| `src/adapters/providers/antigravity/` (3 files: `adapter.test.ts`, `adapter.ts`, `index.ts`) | 867 | KEEP | tools/run-role: provider adapter (PROTOTYPE) | same; TD-035 (read-only posture unverified) carried |
| `src/adapters/providers/claude-code/` (2 files: `adapter.ts`, `index.ts`) | 759 | KEEP | tools/run-role: provider adapter | human §14: every provider agent-manager has; permission posture, stream-json parse, activity capture kept; reference delivery removed; sessions per F-001 |
| `src/adapters/providers/codex/` (2 files: `adapter.ts`, `index.ts`) | 574 | KEEP | tools/run-role: provider adapter | same; sandbox read-only / workspace-write posture kept |
| `src/adapters/providers/copilot/` (2 files: `adapter.ts`, `index.ts`) | 542 | KEEP | tools/run-role: provider adapter (PROTOTYPE) | same; TD-016 (argv grounded in docs, not probed) carried into the new register |
| `src/application/ports/artifact-store.ts` | 108 | ADAPT | tools: file I/O port | keep read/write + prompt-with-digest; drop the snapshot/closure parts that served assurance |
| `src/application/ports/` (2 files: `clock.ts`, `index.ts`) | 43 | KEEP | tools: clock port | test seam for timestamps |
| `src/application/ports/provider-runner.ts` | 273 | ADAPT | tools/run-role: ProviderRunnerPort | keep RunRequest/RunResult/mode/permission/model/effort; drop reviewed-input reference delivery (RunInputReferenceReason, PreparedRunDelivery, RunDeliveryReceipt); native sessions pending F-001 |
| `src/application/use-cases/fixtures/lexmap-1-prechange-reviewer-context.txt` | 42 | DROP | — | one-off LEXMAP-1 measurement fixture |
| `src/application/use-cases/relay-shared.ts` | 46 | ADAPT | tools/gate: review record header | STATUS-line verdict parsing (TD-017) → the reviewer writes a record file with a small header the gate parses |
| `src/application/use-cases/relay-target.test.ts` | 5,273 | DROP | port the tests of salvaged functions only | retry classifier, context builders, LEXMAP-1 injection, review-only resume; the assurance/interpretation/session suites go with their code |
| `src/application/use-cases/relay-target.ts` | 4,607 | DROP | salvage ≈ 600 of 4,607 lines → tools/run-role + asdlc init | the sequencing loop is the chained script the brief forbids (inv. 5); salvage: buildBuilderContext/buildReviewerContext (1070–1183), makeRunRecord/writeRunRecord, runWithRetry + isTransientFailure (1938–1992), continuationNote (resume note), ensureScaffold → init, blockSlice → finding, sessionRequestFor; drop: stage-3 admission/evidence (308–1008), bookkeeping (1606–1835), manager interpretation + clarification (1836–3186), decision review (3187–3998, F-002), targetRelayLoop (3999–4607) |
| `src/application/use-cases/` (2 files: `relay.ts`, `run-builder.ts`) | 664 | DROP | — | self-host relay path, UNPROVEN (AM-001 never completed; human ruling 2026-09-03: leave as-is, unproven) |
| `src/cli/human-input.ts` | 94 | DROP | — | a human decision is a file the human writes under input/decisions (inv. 3); no tool writes it |
| `src/cli/` (4 files: `lexmap-eval.ts`, `lexmap.ts`, `transcript.ts`, `view.ts`) | 358 | KEEP | asdlc lexmap | lexmap-eval | view | transcript | command names only |
| `src/cli/relay-target.ts` | 972 | ADAPT | asdlc run-role + asdlc init/doctor (salvage ≈ 350 of 972) | providerDefaults, parseProvider, makeAdapter, printDryRun, gitChangedPaths kept; candidate-tree digests (observeCandidateTree, readGitBlobThroughBatch) dropped with assurance |
| `src/cli/` (2 files: `relay.ts`, `run-am-001.ts`) | 215 | DROP | — | self-host path |
| `src/core/` (2 files: `activity.test.ts`, `activity.ts`) | 314 | KEEP | tools/run-role → .local/activity | provider-neutral event model; source of "uninspected neighbors" for impact |
| `src/core/artifact-ref.ts` | 38 | DROP | — | open artifact-type string; the §5 layout fixes every artifact kind by path |
| `src/core/assurance.ts` | 2,265 | DROP | salvage: extractProviderResultJson, ContentRef/digest types, renderAssuranceError → tools/gate | stage-1..3 record grammars (baseline manifests, approval records, allocations, evidence, review records) are replaced by input/ + output/ files and the gate; the rollout cost 14 document cycles for a fix that never failed a check (ROADMAP 2026-09-14) |
| `src/core/index.ts` | 52 | ADAPT | core/index.ts | regenerated from what survives |
| `src/core/lexmap/` (7 files: `diff-view.test.ts`, `diff-view.ts`, `eval.test.ts`, `eval.ts`, …) | 2,120 | KEEP | tools/lexmap (core) | hints map; human: lexmap and the viewer ship in v1; output labeled hints (inv. 4) |
| `src/core/role.ts` | 61 | ADAPT | core/role.ts | six roles of brief §7 instead of an open slug |
| `src/core/run-record.ts` | 155 | ADAPT | tools/run-role: run record | kept on disk with prompt digests (brief §4); gains role, task, level; the record is the evidence pointer of inv. 7 |
| `src/core/` (2 files: `slice.ts`, `workflow-phase.ts`) | 199 | ADAPT | core/task.ts + state machine | slice → task; phases → proposed…accepted + revise/blocked (brief §9); "only the supervisor advances" → "gate evaluates exit criteria" |
| `src/core/` (2 files: `transcript.test.ts`, `transcript.ts`) | 376 | KEEP | tools/transcript → .local/transcripts | condensed transcript per run, local only (human §14); never fed to a reviewer (inv. 6) |
| `src/view/` (3 files: `server.test.ts`, `server.ts`, `static/index.html`) | 1,121 | KEEP | asdlc view | human §14; paths move to process/output/tasks and process/.local |

## What the kept code becomes (the tool boundary)

| asdlc tool (brief §10) | Built from | New |
|---|---|---|
| `run-role` | provider adapters, ProviderRunnerPort, run record, retry classifier, context builders, activity capture, DECISION_REQUIRED passthrough | packs.yaml loading, role × level posture |
| `lexmap`, `lexmap-eval`, `transcript`, `view` | kept whole | paths |
| `impact` | `candidateLexicalHints` + uninspected neighbors (hints half) | facts half: depgraph reach, trace links, failure modes, findings |
| `gate` | `extractProviderResultJson`, digest types, error rendering | everything else; the planted-defect suite |
| `init`, `doctor` | `ensureScaffold`, `printDryRun`, provider defaults | template install, VERSION digests |
| `orient`, `depgraph`, `level`, `trace`, `independence`, `config-parity` | — | new |

## Findings — the brief is silent or contradicts existing work here; each needs an answer before S1

Each finding is self-contained. Answer with the option letter, or write your own.

**F-001 Native conversation continuation.** agent-manager can resume a provider's own conversation across a slice's cycles (SLICE-PROVIDER-SESSIONS-1, accepted 2026-09-18, in all four adapters: a builder's revise round continues the conversation that built the first attempt, so it does not re-read the repository). The brief's invariant 2 says a conversation is disposable and every session begins from files; it does not mention continuation. The two are compatible only if the files alone always suffice. Options: **(a) drop it** — every role run is a fresh conversation; simplest (≈ 70 lines per adapter and the session request types go away); cost: a revise round re-reads what the first attempt read, measurable in tokens. **(b) keep it for the builder's revise rounds only**, reviewer and verifiers always fresh (independence), with the resume test (acceptance 5) run with continuation disabled so the files are proven sufficient; cost: the mechanism stays in four adapters and must stay correct. Recommendation: **(a)** for version one; re-add under (b) when a measured token cost justifies it.

**F-002 Adversarial decision review.** agent-manager has a phase where, when a spec surfaces decisions, a second model challenges each recommendation and the builder rebuts once, and the packet halts for the human (decision-review-mode-1; it caught a cross-store split-brain before code). The brief has human gates at design for levels B and A but no such challenge step; it is ≈ 800 lines of use case + two prompts. Options: **(a) drop** — the human design gate reads the design note's "rejected alternatives" section alone. **(b) keep as a level-B/A exit criterion of `designed`**: when the design note lists decisions, a challenger session (different model) writes a challenge record and the builder a rebuttal before the human gate; a human reads two opinions, not one. **(c) defer**: not in S1–S3; file it as the first task after the demo. Recommendation: **(c)** — the mechanism is valuable but is not needed to pass the four acceptance tests, and porting it before the gate exists would be building on sand.

**F-003 Who writes the machine-readable records.** Human ruling 2026-09-26: agent prose is never hand-converted to JSON; a bookkeeper role transcribes it. In the brief every role writes its own files (review record, verification record, session summary) and the gate reads them. Options: **(a) records are Markdown with a small header block** (status, task, author identity, evidence paths) that the role writes itself; the gate parses only the header; a malformed header is a gate finding on that task, nothing is transcribed or policed beyond that. **(b) keep a bookkeeper run** that turns each role's prose into the record. Recommendation: **(a)** — one fewer model call per step, and the record is what the author meant; it honours the ruling's intent (no hand conversion) because no one converts.

**F-004 agent-manager's requirement catalog.** `docs/requirements/am-req-001…009` are nine high-level requirements (target-owned requirements, review, traceable planning, baseline-bound execution, verification, controlled change, project-aware engineering, self-hosting, in-place manager), written by a manager session and approved by you. The brief says `input/hlr/` is human-written and names only HLR-000 (the brief). Options: **(a) HLR-000 is the only HLR in version one**; the catalog stays in agent-manager. **(b) I draft HLR-001… from the catalog as findings**, you adopt the ones you want into `input/` (they become human-written by your act of placing them). Recommendation: **(a)** for S1; (b) can happen any time later without touching the tools.

**F-005 Per-target provider and model assignment.** Today the provider and model for each role live in CLAUDE.md standing assignments and CLI flags ("glamCRM: claude-opus-5-5 builder, gpt-6.1-sol reviewer; big slices: claude-fable-5-2"). The §5 layout has no file for this, yet invariant 2 (resume from files) and the independence check need it on disk. Options: **(a) add `process/input/assignments.md`** (human-written: provider + model per role, optionally per level; the reviewer-independence rule reads it) — one file added to the layout. **(b) flags only**, as today — a resumed session does not know which model reviewed. Recommendation: **(a)**.

**F-006 The checker's language.** Your idea list says "a small separate checker in a language you can read, built by another scaffold, so humans can certify it"; brief §10 says the tools, gate included, are TypeScript in `tools/` with the planted-defect suite. Options: **(a) the gate is TypeScript in this repo**; its certification is the planted-defect suite (ten defects, each must be caught). **(b) the gate is a separate program in another language and repository**, built by a different scaffold, reading the same files; cost: two implementations of the record formats to keep aligned. Recommendation: **(a)** for version one; the planted-defect suite is the certification either way, and (b) can be added as an independent second checker later without changing the files.

**F-007 (no question — recorded).** agent-manager's `.gitignore` ignores `sessions/`, `transcripts/`, `runs/` and `logs/` at any depth. Copied as-is it would hide `process/output/sessions/` and the committed run records. The template's ignore file lists only `process/.local/`.

**F-008 (no question — recorded).** The brief says the human places it at `process/input/hlr/HLR-000-asdlc.md`. On approval this map is committed as the first derived record, `process/output/design/DDD-000-migration-map.md`, and the open findings above as `process/output/findings/F-001…F-006.md`, each closed by a `DEC-###` you write.

## S1 preview (what is written after approval, nothing before)

`template/` with the §5 tree; `process/PROCESS.md` (levels table §8, state machine §9, exit criteria per transition); `AGENTS.md` ≤ 120 lines routing by role; six role prompts (builder and reviewer adapted from the target prompts, manager from the playbook's evidence rules, three verifiers new from the standalone-review pattern); `packs.yaml` role × level → files; `process/prompts/system.md` from SYSTEM.txt. Then STOP for review.


## Human answers (2026-11-29, verbatim) and the resulting changes to the map

> "I think the run record kept whole is too much and accumulates as waste - we could use a gpt-6.1-luna codex session to
> summarize each transcript in asdlc. MAYBE keep transcripts for 24h or until a slice is closed." … "and the summaries can
> be kept as task evidence"

Read as: the raw provider log and the condensed transcript are the waste (1.1 GB of logs on glamCRM); the run record
itself is a few lines. Change: every run's transcript is summarized by the bookkeeper (codex / gpt-6.1-luna) into
`output/sessions/S-<runId>.md`, committed as task evidence; raw logs and transcripts stay under `.local/` and are removed
by `tools/clean` once the task is closed and 24 h have passed (provisional parameters; nothing deletes automatically).
`src/core/transcript.ts` stays KEEP (it produces what the bookkeeper reads).

> F-001: "the conversation continuation was an optional thing I introduced to reuse context cache and I want to keep that
> mechanism - ideally I would pause the process at the end of a slice to keep things in this vein. of course we should be
> able to resume from files only if a session was interrupted or lost."

Change: SLICE-PROVIDER-SESSIONS-1's native continuation moves from DROP to KEEP in all four adapters and in the port
(`ProviderSessionRequest`); `status.md` records the conversation ids; `run-role --fresh` is the files-only path and the
resume test runs with it. PROCESS.md §6.

> F-002: "b"

Change: `decision-challenger.md` / `decision-rebutter.md` and the parse/classify functions of decision review move from
HOLD to ADAPT: challenge + rebuttal records are an exit criterion of `designed` at levels B and A when the design note
lists decisions (PROCESS.md §3, §4; prompts `challenger.md`, `rebutter.md`).

> F-003: "one thing the brief introduced was that bad idea of sticking to JSON in this context where it adds NOTHING
> useful. so drop json keep it in markdown, and keep the bookkeeper we had in agent-manager."

Change: no JSON records anywhere: `status.json` → `status.md`, `gate/T-###.json` → `gate/T-###.md`, run records as
Markdown; every record is Markdown with a `Key: value` header the tools read. `bookkeeper.md` moves from DROP to ADAPT:
it writes the session summaries and fills a record header a role left out; it transcribes nothing into JSON.
`extractProviderResultJson` is no longer salvaged.

> F-004: "draft the HLRs for me to adopt, deriving from the brief (except JSON)"

Change: `process/output/findings/F-004-proposed-hlrs.md` holds HLR-001…HLR-014 drafted from the brief; the owner moves
the ones adopted into `process/input/hlr/`. The AM-REQ catalog stays DROP.

> F-005: "add assignments from what we know that works in agent-manager and I will fill in the rest"

Change: `process/input/assignments.md` added to the layout; the template ships it as a DRAFT from agent-manager's
standing assignments (builder claude-opus-5-5 / reviewer gpt-6.1-sol; straightforward: gpt-6.1-sol / gemini-4-hydrogen
or gpt-6.1-terra; big: claude-fable-5-2; bookkeeper gpt-6.1-luna; fallbacks). The verifiers' models are left for the owner.

> F-006: "keep things in typescript like agent-manager for the tooling and I also want the graph dependency mapper in
> typescript"

Change: all tools, `gate` and `depgraph` included, are TypeScript in `process/tools/`; the planted-defect suite is the
gate's certification.

## Correction (S1r, 2026-11-29) — references the sections above

`packs.yaml` is now `packs.md` (revision 2 forbids YAML); every mention of `status.json`, `gate/T-###.json` or a
required record header above reads as Markdown with optional keys per PROCESS.md §2; the `blocked` state is gone; the
drafted HLRs are HLR-001…017 in F-004 as re-derived from revision 2. The S0 and S1 text above is kept as written.
