# HLR-004 — Roles, each with its context pack

The need. The aim is the right context for the right task. In agent-manager the manager reloaded the tool's
documentation, lost track of what it managed, and the roles drifted apart.

The requirement. The process has nine roles. Each has a pack: what it reads, what it writes and what it never sees.

| Role | Reads | Writes | Never sees |
| --- | --- | --- | --- |
| Manager | `PROCESS.md`, task record, level, open findings, last session summary, gate result | status transitions, findings | source beyond what a decision needs; the tooling's own documentation |
| Builder | task record, linked LLRs, design note, must-not-change list, module ledger, dependency slice, `lexmap` hints | code, tests, test report, ledger entries, findings | other tasks |
| Reviewer | diff, linked HLR and LLRs, must-not-change list, impact set, test report | review record | see HLR-007 |
| Requirements verifier | HLRs and the task's LLRs | verification record | code |
| Trace verifier | trace output, requirements, tests | verification record | see HLR-007 |
| Coverage verifier | coverage output, requirements, tests | verification record | see HLR-007 |
| Challenger | design note and its listed decisions | challenge record | see HLR-007 |
| Rebutter | design note and the challenge | rebuttal record | nothing further |
| Bookkeeper | one run's transcript; records with `unknown` keys | session summary; missing header lines | nothing further |

That no reviewing or verifying role receives the builder's transcript or reasoning is the rule of HLR-007; this
table does not state it a second time.

`process/prompts/packs.md` gives, as tables, the files to load for each role at each level. `process/prompts/` holds
one prompt for each of the nine roles and `system.md`, the shared rules for every role.

`orient --role <r> --task <t>` prints that pack and the legal next transitions. Each role pack reports its size;
there is no context budget. The manager reruns `orient` after every role returns.

Roles are invocable both as skills and as headless runs.

## Acceptance

For each role, `orient` prints the pack that `packs.md` gives for the task's level, the size of the pack, and the
legal next transitions. Each of the nine roles can be started as a skill and as a headless run.

## Sources

HLR-000 §1 (the right context for the right task; which role does what, what each role may read and write); §5
(`prompts/`); §6 invariant 9; §7; §12 (`orient`); §13 item 3 (the prompts and `packs.md`); §14 criterion 7 (each role
pack reports its size). `human-2026-11-29-21-27.txt` (no context budget).
