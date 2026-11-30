# T-004 — Minimum level-C gate

HLR: HLR-000
Depends on: T-003
Files: src/
Tests: src/tools/gate.test.ts
Must not change: process/input/

gate checks candidate identity, independent review, task-to-test trace, durable outputs, human acceptance. Exit: the C-level planted defects are reported and the four format cases fail nothing.

## 2026-11-30 — note by the manager after R-T-004-2 (appended)

R-T-004-2 found one more instance of the class "an unreadable key must stay unknown" (R-T-004-1 correction 2): an LLR
whose `Task` key cannot be read is dropped when other LLRs of the task are readable. This is the second cycle on that
class. The builder closes it with one rule for every place the gate or the trace gathers a set of records by a key
(a member whose key cannot be read is reported and makes the result `unknown`, unless readable facts already give a
finding), and lists in its report every such place it checked. A third review that finds another instance of this
class freezes the scope: the rest goes to a follow-up task and the owner is asked.
