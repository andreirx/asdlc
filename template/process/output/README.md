# process/output — derived, written by agents, committed

Records are prose. The keys a tool reads are listed in `PROCESS.md` §2; nothing else is required, and a
missing key is `unknown` until the bookkeeper fills it. File and folder names carry what they can: a file
under `tasks/T-001/` needs no `Task:` line; `LLR-007.md` needs no `Id:` line.

| Folder | Record | Keys a tool reads |
|---|---|---|
| `tasks/T-###/task.md` | acceptance criteria, files in scope, must-not-change list, checks to run | `HLR`, `Depends on`, `Files`, `Must not change` |
| `tasks/T-###/status.md` | the state of the task — the one snapshot tools rewrite; its transition log only grows | `State`, `Level`, `Owner`, `Builder conversation`, `Reviewer conversation` |
| `tasks/T-###/runs/<runId>.md` | one provider run (written by `run-role`) | `Role`, `Provider`, `Model`, `Candidate`, `Started`, `Ended` |
| `tasks/T-###/build-progress.md` | the builder's test report, written as it goes | — |
| `llr/LLR-###.md` | a low-level requirement: the rule, its acceptance oracle, verification method | `Parent`, `Task` |
| `design/DDD-###.md` | a design note: consumers, ownership, flow, `Decision D-n: …` lines, rejected alternatives | `Task` |
| `sessions/S-<runId>.md` | the bookkeeper's summary of one run — task evidence | `Task` |
| `findings/F-###.md` | a derived requirement, a discovery, a question, a gap: what is missing, evidence, proposed fix | `Task`, `Status` |
| `ledger/<module>.md` | dated entries about a module that outlive a session | — |

States: `proposed, specified, designed, built, reviewed, verified, accepted, revise`.
