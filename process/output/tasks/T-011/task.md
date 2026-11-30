# T-011 — At level C the manager accepts a task on a clean gate

HLR: HLR-000
Depends on: T-010
Files: src/, process/PROCESS.md, template/process/PROCESS.md, template/process/prompts/roles/manager.md
Must not change: process/input/

The owner's words: `process/input/human-2026-11-30-17-52.txt` (the manager should accept, not ask, for a decision
of that size). Wanted, as one change so that the plan and the gate agree: at level C the merge decision is the
manager's, taken when `gate` shows no open finding and recorded where an agent may write (not under
`process/input/`); a human decision can keep the human's merge gate for a repository or a task (as DEC-002 does for
asdlc); levels B and A keep the human gates. Exit: the gate reads `accepted` as satisfied at C from the manager's
record, and still asks for the human decision where a decision keeps that gate.
