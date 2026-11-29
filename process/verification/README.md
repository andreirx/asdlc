# process/verification — the evidence

| Folder | Record | Written by |
|---|---|---|
| `reviews/R-<task>-<n>.md` | review record | reviewer |
| `reviews/V-{req,trace,cov}-<task>-<n>.md` | verification records | the verifiers |
| `reviews/C-<task>-<n>.md`, `B-<task>-<n>.md` | challenge and rebuttal records | challenger, rebutter |
| `trace/<task>.md`, `trace/<task>-impact.md` | generated trace matrix; the impact set (facts, then hints) | `tools/trace`, `tools/impact` |
| `coverage/<task>/…` | coverage output, as the project's tool emits it, plus `summary.md` | the builder's run of the procedure's test phase |
| `gate/<task>.md` | gate result: every check, its result, findings with severity, waivers applied | `tools/gate` |
| `outputs/<task>/<check>.txt` | stored command output a claim points at — the only place a claim may point; `.local/` is temporary | builder, reviewer |

The plan (`PROCESS.md`) and this evidence are separate on purpose: the plan says how we work; this
folder shows that we did.
