# HLR-029 — Agents run the process: make the state intelligible, do not mechanize every case

The requirement. The process is for agents to run. We do not write brittle scripts that must handle corner cases,
and we do not handle all possible combinations. We make things intelligible for agents, so that an agent can make
such decisions: for example, a session can detect a running session and stop it, or inspect it and let it run to
completion.

## Acceptance

In a rare situation, such as a run that is still in progress or one that was interrupted, a fresh session can learn
what the situation is from the files and from what the tools print, and can stop the run or let it finish. No tool
is required to decide that for the session.

## Sources

`human-2026-11-30-15-32.txt` (no handling of all possible combinations; this is for agents to run the process; not
brittle scripts; make things intelligible for agents to make such decisions; detect and kill, or inspect and let it
run). `human-2026-11-30-15-34.txt` (item 10: AI agents are not deterministic).
