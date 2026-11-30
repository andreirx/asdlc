# The 38 ideas split from HLR-000, against the 19 LLRs and the tasks

Made by the manager on 2026-11-30, on the owner's word (`process/input/human-2026-11-30-21-41.txt`). Basis: the 38
drafts under `process/output/tasks/T-012/drafts/` (read in full), the titles and tasks of LLR-001…LLR-019, the task
statements of T-000…T-013, and searches of the tasks, findings, `PROCESS.md` and `src/` for the items marked "no
task". The LLR bodies were not read again for this.

Why 19 LLRs for 38 ideas: an LLR is written only when a builder session specifies a task. That happened for five
tasks (T-003, T-004, T-007, T-010, T-013). The other ideas are in one of the groups below.

## A. Carried by an LLR

| Idea | LLR |
|---|---|
| 1 one root | LLR-001 |
| 2 state in files, restart | LLR-003, LLR-008 (the resume test itself is T-005) |
| 3 human input kept apart | LLR-012 |
| 8 claims need evidence | LLR-012 |
| 10 tools do not sequence | LLR-001 |
| 11 gate and planted defects, level C part | LLR-009, LLR-013, LLR-014 |
| 13 providers from assignments.md | LLR-001 |
| 14 run summaries placed | LLR-006 |
| 18 conversation continuation | LLR-003 |
| 22 states and exit criteria, level C part | LLR-009, LLR-010, LLR-013 |
| 24 one role per worktree | LLR-007 (LLR-005 withdrawn) |
| 25 trace, level C part | LLR-011 |
| 27 pack accounting | LLR-002 |
| 31 start commit and candidate | LLR-015…LLR-018 |
| 37 the task lock | LLR-007 |
| 38 provider failure reason | LLR-019 |

## B. Built in the bootstrap, works, no LLR (T-000, T-001, T-002)

4 roles, packs and `orient`; 5 lenient Markdown records; 20 TypeScript tools with tests; 21 layout, `init`, `doctor`;
the code of the viewer (32) and of lexmap (12), carried from agent-manager.

## C. Rules for agents, held as prose in PROCESS.md and the prompts; no tool is asked

9 never halts; 19 append-only records; 23 directed mode; 28 the scope rule; 29 agents decide; 33 the builder
commits; 34 every rule names its failure; 35 findings.

## D. Not built yet, and named in a task

| Idea | Task |
|---|---|
| 6 `level`; 7 `independence` at level B; 11 planted defects 4, 7, 9, 10; 12 `depgraph`, `impact`; 15 failure modes; 25 full trace at B; 26 `config-parity`; 36 `clean`; 32 the viewer as an `asdlc` command; 17 re-verification at B | T-006 (one task that names eight things; to be cut into tasks after T-005) |
| 30 time limit as a check | T-009 |
| 2 resume test; 22 one task end to end | T-005 |

## E. Gaps: in the brief, in no task

1. The scenario suite for the role prompts (idea 16). Only in the old drafts of F-004.
2. Roles invocable as skills (idea 4). Nothing built, no task.
3. The README (idea 21): it must cover install, both modes and the stated limits. It is twelve lines of status text
   from 29 November.
4. lexmap in use (idea 12): the code is carried, but `asdlc` has no `lexmap` command and the builder's pack gets no
   hints. Recorded only as item 3 of finding F-013.
5. Pull mode (idea 37): the lock exists; nothing lists ready tasks, and the mode was never run.
6. The level-B checks are one phrase in T-006 ("B/A checks"): requirements verification, coverage, and the trace
   from HLR to code are not named one by one, so one can be lost when T-006 is cut.
7. Run summaries (idea 14): the manager has launched no bookkeeper since T-010; about 17 runs (T-012, T-013, T-001,
   T-002, T-003's trace verification) have a run record and no `S-<runId>.md`.
