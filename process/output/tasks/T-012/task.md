# T-012 — Split HLR-000 into independent high-level requirements, as drafts for the owner

HLR: HLR-000
Depends on: none
Files: process/output/tasks/T-012/drafts/
Must not change: process/input/, src/, template/, process/PROCESS.md, process/prompts/

The owner's words: `process/input/human-2026-11-30-18-38.txt` — take HLR-000 and split it into its individual component
requirements, orthogonal and independent, so that tasks get separation (a task then names the one or two
requirements it serves, not the whole brief).

Deliverable of the builder (purpose specify; no LLRs and no code in this task): one draft per requirement,
`process/output/tasks/T-012/drafts/HLR-###-<slug>.md`, prose, no header keys, written so that the owner can adopt
each file unchanged into `process/input/hlr/`. Each draft: one concern only; the behaviour or constraint in plain
words; acceptance that a reader can check at the system boundary; the sections of HLR-000 and the human statements
(`process/input/human-*.txt`, decisions, waivers) it comes from.

Rules for the split:
- Orthogonal: no obligation is stated in two drafts; where two drafts touch, one owns the rule and the other names it.
- Independent: each draft can be accepted, changed or dropped without rewriting another.
- Complete against the sources: a table `drafts/COVERAGE.md` lists every section and numbered invariant of HLR-000
  and every human statement that bears on the product, with the draft that carries it, or "superseded by <human
  file>" where the owner has since ruled otherwise (for example: no candidate snapshot, the builder commits, one
  role at a time per worktree, the accounting CSV only in the run record, the scope rule, asdlc at level B), or
  "not carried: <reason>".
- Nothing new: a draft states only what the sources state. A gap or a contradiction between sources goes into
  `drafts/OPEN.md` as a question for the owner, not into a requirement.
- Start from the seventeen drafts of finding F-004 (derived from the brief before today's rulings); keep, merge,
  split or drop each, and say which in COVERAGE.md.

Exit: the drafts, COVERAGE.md and OPEN.md are committed by the builder; a reviewer checks them against HLR-000 and
the human statements for the four rules above; the owner adopts, changes or rejects each draft.

## 2026-11-30 — note by the manager after R-T-012-2 (appended)

R-T-012-2 confirms the five corrections of R-T-012-1 and asks for three more of the same classes (a source detail not
carried; one rule with two owners). This is the second cycle on those classes. The builder closes them by rule, not
by instance: for "carried" it checks every row of COVERAGE.md against the text of the draft it names (the detail is
in the draft's behaviour or acceptance, not only in its citation); for "one owner" it checks every acceptance
section for an obligation another draft owns. It lists what it checked. A third review that finds another instance
of these classes freezes the scope: the drafts go to the owner as they are, with the remaining instances listed.

## 2026-11-30 — the owner's disposition (appended by the manager)

The owner's words: `process/input/human-2026-11-30-20-54.txt`. The 38 drafts are not adopted. `HLR-000-asdlc.md`
stays the requirement. What is wrong with this task, and where: the owner asked for HLR-000 split into its basic
ideas, no more and no less (`human-2026-11-30-18-38.txt`). This task statement added to that: an acceptance section
in every draft, source citations, `COVERAGE.md`, `OPEN.md`, and the seventeen older drafts as a start. Three review
cycles then enforced those additions and the drafts grew to low-level detail. No further builder or reviewer run is
made on this task. The drafts stay under `drafts/` as a record; the owner keeps a copy in `process/proposals/`.
