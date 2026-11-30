# T-019 — Run summaries for the runs that have none

HLR: HLR-000
Depends on: T-006
Files: process/output/sessions/
Must not change: process/input/

HLR-000 §7, §9: the bookkeeper summarizes each run into `process/output/sessions/S-<runId>.md`. No bookkeeper was launched after T-010: the runs of T-012, T-013, T-001, T-002 and the trace verification of T-003 have a run record and no summary. The manager launches the bookkeeper for each (`run-role --role bookkeeper --task <T> --run <runId>`); no builder is needed. Raw transcripts under `process/.local/` are temporary: a run whose transcript is gone by then is listed, not summarized.
