# process/input — human-written

Agents read these files and never write them; an agent edit here is a gate failure. Each file says
what it is for. Fill in what applies; a missing file is a gap the gate reports, not a stop.

| File | Purpose |
|---|---|
| `hlr/HLR-###-<slug>.md` | a high-level requirement: what the software must do, for whom, acceptance at the system boundary |
| `decisions/DEC-###-<slug>.md` | a human decision: date, the question, the ruling, the reason |
| `conception.md` | what the system's parts are and why (the module map the level and impact tools rely on) |
| `levels.md` | path-to-level rules and human overrides |
| `failure-modes/<module>.md` | failure modes of a level-B/A module (see PROCESS.md §9) |
| `procedure.md` | the test, install/deploy and cleanup commands, and the deploy class |
| `assignments.md` | provider and model per role (and per level when they differ) |
| `waivers/W-###.md` | a human-signed waiver of one gate finding |

Record header (the lines before the first blank line) for HLR and DEC files:

```
Id: HLR-001            # or DEC-001
Title: …
Date: 2026-11-29
Status: proposed | adopted | superseded by <id>
```
