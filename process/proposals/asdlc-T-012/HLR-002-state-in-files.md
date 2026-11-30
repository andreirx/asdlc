# HLR-002 — State is in files; any session can be replaced

The need. In agent-manager the state lived partly in a long conversation, and it diluted.

The requirement. The state of the work is held in files in the repository, not in a conversation and not in a
database. Every role session begins by running `orient`. Any session can be replaced by a fresh one that reads the
files. Everything pauses and resumes: every tool is idempotent, and a stopped run restarts from the files with no
repair step. `run-role --fresh` ignores any stored conversation, starts from the files alone and must always work.

A task is the natural pause point: the human may pause the process at the end of any task. Between tasks, sessions
start fresh.

What a role may do with its provider conversation inside one task is HLR-018; this requirement is the guarantee that
the files are always enough.

## Acceptance

The walk test: a fresh headless agent that is told only "read AGENTS.md and report the status of T-001" reports it
correctly from the files.

The resume test: a manager session is stopped in the middle of a task; a new one resumes with `--fresh`, and nothing
is lost.

## Sources

HLR-000 §2; §3 (no database); §6 invariants 2 and 12; §8 (first, third and fourth points); §14 criteria 2 and 5; §15
(the human may pause at the end of any slice); §16 (everything pauses and resumes). `human-2026-11-29-21-08.txt`
(pause at the end of a slice; resume from files only, if a session was interrupted or lost).
