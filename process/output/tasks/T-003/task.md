# T-003 — One-role execution

HLR: HLR-000
Depends on: T-002
Files: src/
Tests: src/tools/run-role.test.ts src/tools/run-role-restart.test.ts src/tools/lock.test.ts src/core/assignments.test.ts
Must not change: process/input/

run-role with the adapters, session provenance, continuation, candidate identity and snapshot, evidence capture, lock tool with the takeover protocol. Exit: interruption and restart exercised with a fake provider before any live run.

Acceptance cases retained from the fourth external review (2026-11-29), both must be exercised by tests before T-003 is built:
- **Shared-tree contamination.** Task A leaves unaccepted changes in the working tree; task B then builds and tests. B's review snapshot must reproduce the bytes B actually tested, and B's candidate identity must cover those bytes — a separate reviewer worktree alone does not establish this. (The candidate content digest is taken over B's `Files`; the stored patch is taken against B's baseline from the tree as it was when B's run ended; the snapshot is rebuilt from that patch and its digest re-computed and compared before a reviewer runs.)
- **Context accounting.** `run-role` writes the pack's CSV block (`orient --accounting`) into the run record at launch, so the bookkeeper copies it into `S-<runId>.md` (PROCESS.md §8; the human, `input/human-2026-11-30-09-46.txt`).
- **Fresh-session identity.** A fresh run records the conversation identity the provider returned (`Conversation: fresh <id>`), not only the word `fresh`, so a later `continued <id>` run can be compared with it by `independence`.

## 2026-11-30 — disposition of review R-T-003-1, by the owner (appended by the manager)

Source: `process/input/human-2026-11-30-15-32.txt`, `human-2026-11-30-15-34.txt`; the rule at the head of §7 of
`process/prompts/system.md`. This entry governs the revise round and the re-review.

- **Required: correction 1 only.** A `Candidate` value from a record, a lock name, a run id or a task id must not
  make a delete or a rename leave its folder. Validate the identifier before any filesystem effect; add tests with
  an escaping value that show the neighbouring files survive.
- **Not required: corrections 2, 3, 4, 5, 8, 9 and 10.** No code for them. The builder adds one line each to
  `process/output/ledger/src.md` that states the situation and what a session does when it sees it (inspect, stop
  or let finish, `--again`, `--fresh`). The process is run by agents; they decide.
- **Correction 6 is withdrawn by a changed rule:** the accounting CSV lives in the run record and is not copied
  into the bookkeeper's summary (PROCESS.md §8 and the bookkeeper prompt are changed to say so). The "Context
  accounting" acceptance case above therefore ends at "writes the pack's CSV block into the run record at launch".
- **Correction 7 is not required.**
- The reviewer's DECISION_REQUIRED (binding the tested tree) is answered: nothing is added.

## 2026-11-30 — correction 9 of R-T-003-1 is required after all, by the owner (appended by the manager)

Source: `process/input/human-2026-11-30-15-41.txt`. This entry replaces the line on correction 9 in the disposition above.

- **Required: a changed provider must not fail the run.** When the conversation id stored in `status.md` for the
  role came from a provider other than the one the assignment names now, `run-role` does not send it: it starts a
  fresh conversation and the stored id is replaced (or removed when the new run returns none). The run record reads
  `Conversation: fresh <id>`. The provider of a stored id is the `Provider` of the run record that recorded it.
  Oracle: builder run on provider A records id a-1; the assignment then names provider B; the next builder run
  sends B a fresh request, completes, and `status.md` no longer holds a-1.

## 2026-11-30 — the candidate snapshot is removed, by the owner (appended by the manager)

Source: `process/input/human-2026-11-30-15-40.txt` (one role at a time in a worktree; several agents means one
worktree each) and `process/input/human-2026-11-30-15-42.txt` ("remove the snapshot"). PROCESS.md §2 and §6 are changed to match.
This entry replaces the "Shared-tree contamination" acceptance case above and LLR-005; the builder appends a dated
correction to LLR-005 and to LLR-001's sentence on working directories, and to the ledger lines that describe the
snapshot.

- Remove: the stored patch, the snapshot worktree, the digest comparison against it, the snapshot cleanup, and the
  "changed paths outside Files" line of the builder run record. `process/.local/candidates/` is no longer used.
- Every role runs at the repository root; the reviewer and the verifiers read-only. Their pack is resolved at the root.
- The candidate identity (LLR-004) stays. `run-role` computes it from the tree at the end of a builder run and when
  it launches a reviewer or a trace or coverage verifier, writes it into that run's record and states it in the
  role's task context. When the newest builder run of the task recorded a different candidate, the task context and
  the run record say so in one line; the role is still launched (the session decides what that means).
- A task with no builder run record (built in the bootstrap) can therefore be reviewed through `run-role`.
- Oracle: a reviewer run has the repository root as working directory and the tree's candidate in its context and
  run record; no file appears under `process/.local/candidates/`; `git worktree list` shows one worktree; after an
  in-scope edit made since the builder's run, the reviewer's context names both candidates.
