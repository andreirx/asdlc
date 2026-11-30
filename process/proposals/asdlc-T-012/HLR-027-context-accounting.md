# HLR-027 — Accounting of what went into each pack

The need. It must be easy to dig, later, through what a role was given.

The requirement. At each turn, what went into the packet is recorded as accounting, in short: the links and the
sizes, formatted like CSV. It is recorded once, in the run record. It is not copied again into the bookkeeper's
summary.

## Acceptance

The record of each run holds a CSV block with one line for each file the role was given, with its path and its
size. The session summary of that run does not repeat the block.

## Sources

`human-2026-11-30-09-46.txt` (record at each turn what went into the packet, in short; links and sizes, like CSV).
`human-2026-11-30-15-34.txt` (item 6: the CSV exists by then and that is enough; it is not copied again) — this
replaces "in the session summaries" of the first statement.
