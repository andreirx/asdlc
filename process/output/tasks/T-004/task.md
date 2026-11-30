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

## 2026-11-30 — the owner's disposition of R-T-004-3 (appended by the manager)

Source: `process/input/human-2026-11-30-17-02.txt` ("defer and adopt"), answering the two questions of R-T-004-3.

- **Deferred to T-008:** an unreadable decision beside a readable approval is not listed as `unknown`. T-004's
  acceptance does not include it. T-004 goes on with the candidate R-T-004-3 judged.
- **Waiver adopted:** `process/input/waivers/W-001.md` clears `T-004:input:process/input/assignments.md` (the
  owner-stated correction of assignments.md, commit 32cc0cb).

## 2026-11-30 — why one more review is asked, after T-010 (appended by the manager)

Since T-010 the current candidate of this task is the one its newest builder run recorded:
e62a372fced3be752ea4d95174d574e25f22d31b+a12440431352e895749aa2d6dc4c3717fe9291592d5852425fd266d68915ce69
(run T-004-builder-4). R-T-004-4 approved the same content digest (a1244043…) under another baseline, because at
that time the baseline was `HEAD` and moved with every commit; the gate therefore reads R-T-004-4 as stale (F-021).
No builder work was done on this task since R-T-004-4. The working tree has moved on (T-007 and T-010 changed
`src/`); what this task's builder left is the tree of commit e62a372 (`git show e62a372:<path>`,
`git diff e62a372 HEAD -- src` shows the later tasks' changes). The review asked now is a verdict for the recorded
candidate: does the approval of R-T-004-4, within the owner's disposition above, hold for it.
