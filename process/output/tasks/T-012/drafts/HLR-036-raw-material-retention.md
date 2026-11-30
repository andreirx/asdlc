# HLR-036 — Raw run material is temporary

The requirement. Raw provider logs and transcripts stay in `process/.local/`. `clean` removes the raw material of a
task once the task is closed and the retention period has passed. The manager runs it. Nothing deletes by itself.
The retention period is a parameter listed in `PROCESS.md`; its current provisional value is 24 hours.

## Acceptance

Raw logs and transcripts are found only under `process/.local/`. `clean` removes the raw material of a closed task
whose retention period has passed and leaves the rest. No raw material goes away unless `clean` is run.

## Sources

HLR-000 §5 (`.local/`); §9 (second, third and fourth points); §12 (`clean`); §16 (raw transcripts are temporary).
`human-2026-11-29-21-08.txt` (keep transcripts for 24 hours).
