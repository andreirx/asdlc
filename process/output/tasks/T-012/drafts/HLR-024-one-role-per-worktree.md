# HLR-024 — One role at a time in a worktree

The requirement. Agents never run at the same time on the same worktree. Inside a worktree the process is step by
step: one role works, then stops, then the manager passes control to another role, one at a time. When several
agents run at once (a swarm), each agent gets its own worktree.

No snapshot of the builder's work is made for a reviewer or a verifier.

## Acceptance

The run records of one worktree show no two role runs that overlap in time. In a swarm, each agent has its own
worktree. No snapshot of the builder's work is made when a reviewer or a verifier is launched.

## Sources

`human-2026-11-30-15-40.txt` (never several agents on one worktree; a swarm gets one worktree per agent; one role at
a time). `human-2026-11-30-15-42.txt` (remove the snapshot).
