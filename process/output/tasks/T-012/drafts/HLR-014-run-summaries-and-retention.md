# HLR-014 — Run summaries are evidence; raw material is temporary

The need. A run record kept whole is too much and accumulates as waste.

The requirement. The bookkeeper runs on a cheap model. It summarizes each run into
`process/output/sessions/S-<runId>.md`. The summary of each run is committed and kept as task evidence.

Raw provider logs and transcripts stay in `process/.local/`. `clean` removes the raw material of a task once the
task is closed and the retention period has passed. The manager runs it. Nothing deletes by itself. The retention
period is a parameter listed in `PROCESS.md`; its current provisional value is 24 hours.

## Acceptance

Each run has a committed summary `S-<runId>.md`. Raw logs and transcripts are found only under `process/.local/`.
`clean` removes the raw material of a closed task whose retention period has passed and leaves the rest. No raw
material goes away unless `clean` is run.

## Sources

HLR-000 §5 (`sessions/`, `.local/`); §7 (the bookkeeper paragraph, for the summary); §9; §12 (`clean`); §16 (run
summaries are kept as task evidence; raw transcripts are temporary). `human-2026-11-29-20-52.txt` (the summaries can
be kept as task evidence). `human-2026-11-29-21-08.txt` (the run record kept whole is waste; a cheap model
summarizes each transcript; keep transcripts for 24 hours).
