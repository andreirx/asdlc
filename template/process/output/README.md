# process/output — derived, written by agents, committed

| Folder | Record | Header |
|---|---|---|
| `tasks/T-###/task.md` | acceptance criteria, must-not-change list, files in scope, level, checks | `Id`, `Title`, `Level`, `HLR`, `Depends on` |
| `tasks/T-###/status.md` | the state of the task; the only authoritative state | `State`, `Level`, `Owner`, `Lock expires`, `Updated`, `Builder conversation`, `Reviewer conversation`, `Review`, `Verification`, `Gate` |
| `tasks/T-###/runs/<runId>.md` | one provider run | `Run`, `Role`, `Provider`, `Model`, `Prompts` (path sha256 …), `Started`, `Ended`, `Exit`, `Log` |
| `llr/LLR-###.md` | a low-level requirement | `Id`, `Parent: HLR-###`, `Task`, `Status`; body: the rule, its acceptance oracle, verification method |
| `design/DDD-###.md` | a design note | `Id`, `Task`, `Status`; body: consumers, ownership, flow, decisions (each `Decision: <id>` with options and a recommendation), rejected alternatives |
| `sessions/S-<runId>.md` | the bookkeeper's summary of one role run — kept as task evidence | see the bookkeeper prompt |
| `findings/F-###.md` | a derived requirement, a discovery, a decision needed, a gap | `Id`, `Task`, `Filed against: <record or rule>`, `Status: open | closed by <DEC/record>`; body: what is missing, evidence, proposed fix |
| `ledger/<module>.md` | notes about a module that outlive a session | appended entries dated |

States: `proposed, specified, designed, built, reviewed, verified, accepted, revise, blocked`.
