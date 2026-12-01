# Packs — what each role loads, per level

`tools/orient --role <r> --task <T>` resolves the rows below into exact files, prints them as the context-accounting
CSV (`role,task,purpose,selector,path,bytes,sha256`; `--accounting` prints only that) and lists the legal next transitions. Every pack starts with `AGENTS.md` and `process/prompts/system.md`
and the role's own prompt; the size printed covers all of it.

Selector words, resolved by `orient` (no other words are used):

| Word | Resolves to |
|---|---|
| `task` | `process/output/tasks/<T>/task.md` and `status.md` |
| `llrs` | every `process/output/llr/*.md` whose `Task` is `<T>` |
| `design` | the newest `process/output/design/*.md` whose `Task` is `<T>` |
| `hlrs` | the HLR files `task.md` names in `HLR` |
| `report` | `process/output/tasks/<T>/build-progress.md` (the builder's test report) |
| `diff` | not the change itself: the basis (the task's `Start commit`, `HEAD` when `status.md` has none), the task's `Files`, a digest of the change, and two commands the role runs at the repository root — the tracked changes since the basis, committed or not, and the untracked files, of the paths in `task.md`'s `Files`; when `Files` gives no path, of the whole repository, and the pack says so. Session summaries, `process/.local/` and every task's `status.md` are left out |
| `impact` | `process/verification/trace/<T>-impact.md` produced by `tools/impact` |
| `review`, `challenge` | the newest `R-<T>-n.md` / `C-<T>-n.md` under `verification/reviews/` |
| `trace`, `coverage` | the newest `verification/trace/<T>.md` / `verification/coverage/<T>/summary.md` |
| `tests` | the files `task.md` names in `Tests` |
| `gate` | `process/verification/gate/<T>.md` |
| `findings` | every `process/output/findings/*.md` with `Status: open` and `Task` = `<T>` or `process` |
| `summary` | the newest `process/output/sessions/S-*.md` with `Task` = `<T>` |
| `ledger` | `process/output/ledger/<module>.md` for each module `task.md` lists in `Files` |
| `depslice` | `tools/depgraph --around <Files>`: the touched modules and their direct dependents |
| `hints` | `tools/lexmap hunk-neighbors`, labeled hints |
| `failure-modes` | `process/input/failure-modes/<module>.md` for the touched modules |
| `decisions` | the `process/input/decisions/*.md` whose `Rules` name `<T>` |
| `procedure`, `conception`, `levels`, `assignments` | that file under `process/input/` |
| `human` | every `process/input/human-*.txt` (the human's session words), oldest first |
| `transcript` | one condensed transcript under `process/.local/transcripts/` named by `--run <runId>`, or one record named by `--record <path>` whose keys read `unknown` (bookkeeper only) |

A missing file resolves to nothing and is reported, not an error. A row's set at a level includes the sets of
the lower levels of the same role.

A run also has a purpose, given to `orient` and `run-role` as `--purpose`; it adds to the role's row:

| Role, purpose | Adds |
|---|---|
| builder, `specify` (write the LLRs) | hlrs, conception, human |
| builder, `design` (write the design note) | hlrs, llrs, depslice, failure-modes |
| builder, `implement` | nothing beyond the row |
| builder, `revise` | review, findings |
| reviewer, `re-review` | review (its own previous record of this task) |
| coverage-verifier (always) | tests |
| trace-verifier (always) | tests |

| Role | D | C | B | A | Never |
|---|---|---|---|---|---|
| manager | PROCESS.md, task, findings, summary, gate, human | llrs, review | design, challenge, trace, coverage | decisions | source code beyond what a decision needs; the tooling's documentation |
| builder | task, ledger, procedure | llrs, depslice, hints | design, failure-modes | decisions | other tasks |
| reviewer | diff, report, task | hlrs, llrs, impact | design, failure-modes | decisions | the builder's transcript or reasoning; the build run's summary |
| req-verifier | — | — | hlrs, llrs, conception | same | code, diff |
| trace-verifier | — | trace, task | hlrs, llrs | findings | builder transcript |
| coverage-verifier | — | — | coverage, llrs, task | same | builder transcript |
| challenger | — | — | design, task | same | builder transcript |
| rebutter | — | — | design, challenge | same | nothing further |
| bookkeeper | transcript | same | same | same | the repository; task files; other transcripts |

The must-not-change list and the files in scope are inside `task.md`, so `task` carries them.
