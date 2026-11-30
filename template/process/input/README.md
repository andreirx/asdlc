# process/input — human-written

This folder tracks who said it, not who typed it. Agents never edit a file here (a gate finding); the
manager adds the human's session words as new `human-*.txt` files and adopted drafts unchanged. Each file says what it
is for. Fill in what applies; a missing file is a gap the gate reports, not a stop. Everything is prose;
the few keys a tool reads are in `PROCESS.md` §2 (`Rules` in a decision, `Finding` in a waiver, the table
in `assignments.md`).

| File | Purpose |
|---|---|
| `hlr/HLR-###-<slug>.md` | a high-level requirement: what the software must do, for whom, acceptance at the system boundary |
| `decisions/DEC-###-<slug>.md` | a human decision: date, the question, the ruling, the reason; `Rules:` when it lowers a level or records a human gate |
| `conception.md` | what the system's parts are and why (the module map `level` and `impact` rely on) |
| `levels.md` | path-to-level rules, human overrides, the process parameters |
| `assignments.md` | provider and model per role (and per level when they differ) |
| `procedure.md` | the test, install/deploy and cleanup commands, and the deploy class |
| `failure-modes/<module>.md` | failure modes of a level-B/A module (PROCESS.md §10) |
| `waivers/W-###.md` | a human-signed waiver of one gate finding |
| `human-YYYY-MM-DD-HH-MM.txt` | the human's own words about the product or the process, verbatim, written once by the manager; one file per statement; never relayed text or session chatter |
