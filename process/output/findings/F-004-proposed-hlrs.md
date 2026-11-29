Id: F-004
Task: S0
Filed against: the brief (HLR-000) — it is the only human-written requirement; the owner asked for HLR drafts to adopt
Status: open — the owner moves adopted drafts into process/input/hlr/ (each becomes human-written by that act) and closes this finding
Date: 2026-11-29

# Proposed high-level requirements, derived from the brief (JSON removed per the 2026-11-29 ruling)

Each draft is one file when adopted: `process/input/hlr/HLR-###-<slug>.md` with the header `Id`, `Title`, `Date`,
`Status: adopted`. Acceptance is what a reader can check at the system boundary. Low-level requirements are derived
later by agents under `process/output/llr/`.

---
Id: HLR-001 · Title: One root
Every role runs with the target repository's root as its working directory; the process lives inside the target under
`process/`. Acceptance: no tool, prompt or pack references a second root; `asdlc doctor` reports none.
(Source: brief §2, §6.1. Prevents: the manager's context drifting to the tool's own documentation.)

---
Id: HLR-002 · Title: State is in files; sessions are replaceable
Every role session can be replaced by a fresh one that reads the files. Native conversation continuation is permitted
as an optimization and never required. Acceptance: the resume test — a manager stopped mid-task is replaced by one that
never saw the conversation, started with `run-role --fresh`, and nothing is lost; the walk test — a fresh agent told only
"read AGENTS.md and report the status of T-001" reports it correctly. (Brief §6.2, §6.12, §12.2, §12.5; human 2026-11-29.)

---
Id: HLR-003 · Title: Human-written and derived material are separate
`process/input/` is written by humans only; `process/output/` and `process/verification/` by agents and tools. An
agent change under `input/` is a gate failure. Acceptance: the gate catches a planted agent edit under `input/`; no commit
in the demo shows one. (Brief §5, §6.3, §12.6.)

---
Id: HLR-004 · Title: Roles with context packs
Six roles (manager, builder, reviewer, requirements verifier, traceability verifier, coverage verifier) plus the
bookkeeper, challenger and rebutter, each with a pack: the exact files it reads per level, what it writes, what it never
sees. `orient --role --task` prints the pack and the legal next transitions; packs report their size. Acceptance: for
each role and level the printed pack equals `packs.yaml`; the manager's pack excludes the tool's documentation; `AGENTS.md`
≤ 120 lines. (Brief §7, §12.7.)

---
Id: HLR-005 · Title: Assurance level by consequence of failure
Four levels A–D set by what a failure can reach, proposed by `level` from the dependency graph, `levels.md` and failure
modes; a human may raise freely, lowering needs a decision; the highest level touched governs. The activity table of
PROCESS.md §3 is normative. Acceptance: the gate catches a level set too low for a change that crosses a module
boundary. (Brief §8.)

---
Id: HLR-006 · Title: Reviewer and verifier independence
A reviewer or verifier receives the diff, the requirements and the test report, never the builder's transcript or
reasoning; at B the reviewer is a different model or a human, at A an independent reviewer and a human owner.
`independence` checks it from run records and `assignments.md`. Acceptance: the gate catches a self-review; the
reviewer pack contains no transcript path. (Brief §6.6, §7, §10.)

---
Id: HLR-007 · Title: Claims need evidence; records are Markdown and append-only
"Tests pass" points at a stored output file. Every record is Markdown with a `Key: value` header the tools read; no
JSON records. Corrections are appended, never rewritten. Acceptance: the gate catches a claim with no evidence file;
a rewritten record is detectable in git history as a modification of a published record. (Brief §6.7, §6.8; human
2026-11-29.)

---
Id: HLR-008 · Title: The process never halts
A gap, mismatch, failed gate or failed test leaves one task unaccepted and opens a fix task; other ready work continues.
Only an irreversible action and a human gate wait for a human, and only the task involved waits. An agent that cannot
proceed writes a finding with a reason and a proposed fix, filed against the process. Acceptance: in the demo, a planted
failing gate on one task does not block a second ready task. (Brief §6.10, §6.11.)

---
Id: HLR-009 · Title: Tools do not sequence
Each tool launches one role or reports state; none chains steps; all are idempotent and resume from files; written in
TypeScript on Node 20+, unit-tested, no model calls, printing a human summary. Acceptance: no tool invokes another role
after a role returns; running any tool twice yields the same files. (Brief §6.5, §6.12, §10; human 2026-11-29.)

---
Id: HLR-010 · Title: The gate is trusted through planted defects
`gate` evaluates a task against its level and reports findings with severity; `--enforce` fails for CI; waivers clear
findings. Acceptance: the planted-defect suite — requirement with no test; test with no requirement not flagged derived;
self-review; level too low across a module boundary; agent edit under `input/`; claim with no evidence file; flag
undefined for one product; transition without its exit criteria; failure mode with no detection; review record skipping
an impact-set item — is caught in full. (Brief §10, §12.4.)

---
Id: HLR-011 · Title: Impact for the reviewer, facts and hints separated
`impact` gives the reviewer the union of dependency reach, trace links, failure modes of touched modules, related
findings and lexmap hints, with facts and hints in separate sections and never mixed. `depgraph` (TypeScript) provides
module-to-module edges and reach to the product. Acceptance: the review record addresses every fact item; a hint never
appears in a fact list. (Brief §6.4, §10; human 2026-11-29.)

---
Id: HLR-012 · Title: Providers are replaceable; deploy is safe
Builder and reviewer may be different providers or models (all that agent-manager supports); selection and review
read-only, only implementation writes; non-interactive with the `DECISION_REQUIRED` block; the target's procedure
(test, install/deploy, cleanup) is run by the process and an irreversible or production action is never run by an
agent. Acceptance: `run-role --dry-run` prints the exact invocation per provider; a procedure whose install class is
irreversible is never invoked by a tool. (Brief §3, §4, §14.)

---
Id: HLR-013 · Title: Run records, summaries and retention
Every provider run writes a run record and a condensed transcript; the bookkeeper summarizes each transcript into a
committed session summary kept as task evidence; raw logs and transcripts are local and removed by `clean` after the
task closes and 24 h have passed (provisional). Acceptance: every run in the demo has a run record and a session
summary; `.local/` is gitignored. (Brief §4, §14; human 2026-11-29.)

---
Id: HLR-014 · Title: Failure modes drive the level at B and A
A human owns `failure-modes/<module>.md` for level-B/A modules; agents propose entries as findings; a module's level is
the worst severity its failure modes reach; a failure mode without detection is a finding; detections link to tests so
they appear in the trace; common cause is listed. Acceptance: the gate catches a failure mode with no detection; `level`
uses failure-mode severity where the file exists. (Brief §8.)

---
Id: HLR-015 · Title: Self-hosting
asdlc runs on its own process from S1 on: every slice of asdlc is a task under `process/output/tasks/` at level C or
higher, with the artifacts the level requires. Acceptance: the asdlc repository passes its own gate. (Brief §11.6, §13.)
