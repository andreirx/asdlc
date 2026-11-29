Task: process
Status: open — the owner moves adopted drafts into process/input/hlr/ (each becomes human-written by that act) and closes this finding

# Proposed high-level requirements, derived from the brief (revision 2)

Re-derived in S1r from `HLR-000-asdlc.md` revision 2; the S1 drafts (JSON headers, a `blocked` state, universal
idempotence, a context budget) are superseded by these. Each draft is one file when adopted:
`process/input/hlr/HLR-###-<slug>.md`, prose, no keys. Acceptance is what a reader can check at the system boundary.

---
**HLR-001 — One root.** Every role runs with the target repository's root as its working directory; the process lives
in the target under `process/`. Acceptance: no tool, prompt or pack references a second root; `doctor` reports none.
(§2, §6.1.)

---
**HLR-002 — State is in files; sessions are replaceable.** Every role session begins with `orient` and can be replaced
by a fresh one that reads the files. Within a task a role may continue its provider conversation; between tasks sessions
start fresh; `run-role --fresh` always works. Acceptance: the resume test (a manager stopped mid-task is replaced by one
started with `--fresh`; nothing is lost) and the walk test (a fresh agent told only "read AGENTS.md and report the status
of T-001" reports it correctly). (§6.2, §8, §14.2, §14.5.)

---
**HLR-003 — Human-written and derived material are separate.** `process/input/` is written by humans only;
`process/output/` and `process/verification/` by agents and tools. An agent change under `input/` is a gate finding.
Acceptance: the gate reports a planted agent edit under `input/`; no demo commit shows one. (§5, §6.3, §14.6.)

---
**HLR-004 — Roles with context packs.** Nine roles (manager, builder, reviewer, req-, trace- and coverage-verifier,
challenger, rebutter, bookkeeper), each with a pack per level — what it reads, writes and never sees — written as tables
in `packs.md`. `orient` prints the pack, its size and the legal next transitions; the manager's pack excludes the
tooling's documentation. Roles are invocable as skills and as headless runs. Acceptance: for each role and level the
printed pack equals the table; each pack reports its size; `AGENTS.md` ≤ 120 lines. (§6.9, §7, §14.7.)

---
**HLR-005 — Records are Markdown prose; format never fails work.** No JSON or YAML in anything a role or human reads or
writes. A record may open with a few `Key: value` lines, each listed in `PROCESS.md` with the tool that reads it; reading
is lenient (case, order, unknown keys); a missing or unreadable key reads as `unknown`, which the tool reports and the
bookkeeper fills from the prose; no role is sent back for formatting; no tool fails for format; names carry facts so no
key repeats a file name; JSON exists only inside provider adapters. Acceptance: the format half of the planted suite (a
damaged header, keys in another order or case, extra keys, no header) fails nothing and routes `unknown` to the
bookkeeper; no `.json` or `.yaml` under `process/` or `template/` apart from `.local/`. (§3.5, §4, §6.13, §12, §14.4, §14.8.)

---
**HLR-006 — Assurance level by consequence of failure.** Levels A–D proposed by `level` from failure-mode severity where
a failure-modes file exists, otherwise dependency reach, plus `levels.md`; a human may raise freely, lowering needs a
decision; the highest level touched governs. The activity table of §10 is normative. Acceptance: the gate reports a level
too low for a change that crosses a module boundary. (§10.)

---
**HLR-007 — Independence.** A reviewer or verifier receives the diff, the requirements and the test report, never the
builder's transcript or reasoning; at B a different model or a human; at A an independent reviewer and a human owner;
`independence` checks it from the run records and `assignments.md`. Acceptance: the gate reports a self-review; the
reviewer's pack holds no transcript. (§6.6, §7, §12.)

---
**HLR-008 — Claims need evidence; records are append-only.** "Tests pass" points at a stored output file under
`verification/`; corrections are appended, never rewritten (the task status snapshot excepted). Acceptance: the gate
reports a claim with no evidence file. (§6.7, §6.8.)

---
**HLR-009 — The process never halts.** A gap, mismatch, failed gate or failed test leaves one task unaccepted — it stays
in its state with its findings listed — and opens a fix task; other ready work continues. Only an irreversible action and
a human gate wait for a human, and only the task involved. An agent that cannot proceed writes a finding with a reason and
a proposed fix, filed against the process. Acceptance: in the demo a planted failing gate on one task leaves a second
ready task free to proceed. (§6.10, §6.11, §11.)

---
**HLR-010 — Tools do not sequence and resume from files.** Each tool launches one role or reports state; none chains
steps; rerunning a tool with the same arguments after an interruption yields the same files, and asking for a new run is
a new request; all TypeScript on Node 20+, unit-tested, no model calls, plain-text output. Acceptance: no tool invokes
another role after a role returns; an interrupted run rerun with the same arguments completes with no repair step.
(§6.5, §6.12, §12.)

---
**HLR-011 — The gate is trusted through planted defects.** `gate` evaluates a task against its level and reports
findings with severity; waivers clear findings; `--enforce` fails CI for real findings, never for format. Acceptance: the
ten planted defects of §12 are each reported; the four format cases fail nothing. (§12, §14.4.)

---
**HLR-012 — Impact for the reviewer, facts and hints apart.** `impact` gives the reviewer dependency reach, trace links,
failure modes of touched modules, related findings and lexmap hints, facts and hints in separate sections; `depgraph`
(TypeScript) gives module edges and reach to the product; the gate reports a review that skips an impact-set item.
Acceptance: a hint never appears in a fact list; the planted skipped-item review is reported. (§6.4, §12.)

---
**HLR-013 — Providers are replaceable; deploy is safe.** All providers agent-manager supports; selection and review
read-only, only implementation writes; non-interactive with the `DECISION_REQUIRED` block; the target's procedure (test,
install/deploy, cleanup) is run by the process and an irreversible or production action is never run by an agent.
Acceptance: `run-role --dry-run` prints the exact invocation per provider; an install of class irreversible is never
invoked by a tool. (§3, §16.)

---
**HLR-014 — Run summaries are evidence; raw material is temporary.** Every run writes a run record and a condensed
transcript; the bookkeeper (a cheap model) summarizes each run into `sessions/S-<runId>.md`, committed as task evidence,
and fills missing header lines without changing prose or verdicts; `clean`, run by the manager, removes a task's raw
material once the task is closed and the retention period has passed. Acceptance: every demo run has a run record and a
summary; `.local/` is the only gitignored path. (§7, §9, §16.)

---
**HLR-015 — Failure modes drive the level at B and A.** A human owns `failure-modes/<module>.md`; agents propose entries
as findings; a module's level is the worst severity its failure modes reach; no detection = a finding; detections name
tests so they appear in the trace; common cause is listed; the process gets the same analysis (each planted defect is a
failure mode of a role). Acceptance: the gate reports a failure mode with no detection; `level` uses severity where the
file exists. (§10.)

---
**HLR-016 — Role prompts are trusted through scenarios.** A scenario suite measures how often agents follow each role
prompt and is rerun when a model or provider changes. Acceptance: the suite exists with at least one scenario per role
and its last run is recorded. (§12.)

---
**HLR-017 — Self-hosting.** The asdlc repository runs on its own process: its work is tasks under
`process/output/tasks/` with the artifacts their level requires; the bootstrap before the tools existed is recorded as
such. Acceptance: the asdlc repository passes its own gate. (§13.4.)
