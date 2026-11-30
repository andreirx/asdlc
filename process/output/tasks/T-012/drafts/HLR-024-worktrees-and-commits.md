# HLR-024 — One role at a time in a worktree; the builder commits its own work

The requirement. Agents never run at the same time on the same worktree. Inside a worktree the process is step by
step: one role works, then stops, then the manager passes control to another role, one at a time. When several
agents run at once (a swarm), each agent gets its own worktree.

The builder commits its own work, including the corrections it makes; the commits are another form of ledger. When
there is one worktree, the commits are on `main`. In a swarm, each agent commits on its own branch and creates a
pull request.

No snapshot of the builder's work is made for a reviewer or a verifier.

## Acceptance

The run records of one worktree show no two role runs that overlap in time. The git history shows a commit by the
builder for each of its rounds, corrections included: on `main` with one worktree, on a branch with a pull request
for each agent of a swarm. A reviewer run works in the worktree itself, and no copy of the candidate is made for it.

## Sources

`human-2026-11-30-15-40.txt` (never several agents on one worktree; a swarm gets one worktree per agent; one role at
a time). `human-2026-11-30-15-42.txt` (remove the snapshot). `human-2026-11-30-16-11.txt` (the builder commits its
own work, corrections included; `main` or its own branch and a pull request).
