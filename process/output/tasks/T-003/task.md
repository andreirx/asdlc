# T-003 — One-role execution

HLR: HLR-000
Depends on: T-002
Files: src/
Must not change: process/input/

run-role with the adapters, session provenance, continuation, candidate identity and snapshot, evidence capture, lock tool with the takeover protocol. Exit: interruption and restart exercised with a fake provider before any live run.

Acceptance cases retained from the fourth external review (2026-11-29), both must be exercised by tests before T-003 is built:
- **Shared-tree contamination.** Task A leaves unaccepted changes in the working tree; task B then builds and tests. B's review snapshot must reproduce the bytes B actually tested, and B's candidate identity must cover those bytes — a separate reviewer worktree alone does not establish this. (The candidate content digest is taken over B's `Files`; the stored patch is taken against B's baseline from the tree as it was when B's run ended; the snapshot is rebuilt from that patch and its digest re-computed and compared before a reviewer runs.)
- **Context accounting.** `run-role` writes the pack's CSV block (`orient --accounting`) into the run record at launch, so the bookkeeper copies it into `S-<runId>.md` (PROCESS.md §8; the human, `input/human-2026-11-30-09-46.txt`).
- **Fresh-session identity.** A fresh run records the conversation identity the provider returned (`Conversation: fresh <id>`), not only the word `fresh`, so a later `continued <id>` run can be compared with it by `independence`.
