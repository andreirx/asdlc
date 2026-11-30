# HLR-033 — The builder commits its own work

The requirement. The builder commits its own work, including the corrections it makes; the commits are another
form of ledger. When there is one worktree, the commits are on `main`. When agents run as a swarm, each commits on
its own branch and creates a pull request.

## Acceptance

The builder's work on a task, corrections included, is in commits that the builder made: on `main` when there is one
worktree; on the agent's own branch, with a pull request, in a swarm.

## Sources

`human-2026-11-30-16-11.txt`.
