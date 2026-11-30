# T-008 — builder report

## Round: implement (run T-008-builder-2)

Baseline: `357376d` (start commit of the task: `b87e481`). The working tree held only `runs/T-008-builder-2.md`
(run-role's record), not touched here.

Contract: LLR-020 (gate) and LLR-021 (orient), as written in the specify round (run T-008-builder-1, commit `d3bd46b`). LLR-021's "Open point" (whether
`run-role` gives a headless role the "Not resolved" list) has no decision on record: not implemented; the
DECISION_REQUIRED of run T-008-builder-1 stands.

Progress (written as it goes):

### Changes, each to its requirement

| File | Hunk | Serves |
|---|---|---|
| `src/core/gate.ts` | the acceptance check lists every decision with no readable `Rules` that names the task before it picks the result; the result logic is unchanged | LLR-020 |
| `src/core/gate.ts` | the private `names(text, id)` is exported as `textNamesId` (same body; its two callers in the file renamed) so that `orient` uses the gate's rule | LLR-021 (decisions: "the gate's rule") |
| `src/tools/orient.ts` | `recordsFor` becomes `gatherByKey` (members and possible members) plus `taskRecords`; `llrs`, `design`, `summary`, `findings`, `decisions` report each possible member under "Not resolved" (`addPossible`) and never deliver it | LLR-021 |
| `src/tools/gate.test.ts` | describe "T-008 … (LLR-020)": 4 cases | LLR-020 oracle |
| `src/tools/orientation.test.ts` | describe "T-008 … (LLR-021)": 14 cases | LLR-021 oracle |

The class rule (LLR-021): a selector that gathers records by a key the records hold reports each record whose key
cannot be read, and does not deliver it. In the gate, LLR-009's round-2 rule: such a record is listed `unknown`
always, apart from the check's result.

### Checks

| Check | Command | Expected | Actual | Label | Output |
|---|---|---|---|---|---|
| Gate tests fail before the fix | `npm test -- src/tools/gate.test.ts -t "T-008"` with the tests added and `core/gate.ts` not yet changed | the two mixed-order cases fail on the unknown list; the two preservation cases pass | 2 failed (unknown list `[]`), 2 passed | EXECUTED | `process/verification/outputs/T-008/gate-tests-before-fix.txt` |
| Gate tests after the fix | `npm test -- src/tools/gate.test.ts` | all pass | 69 passed, exit 0 | EXECUTED | `process/verification/outputs/T-008/gate-tests-after-fix.txt` |
| Orient tests fail on the baseline | separate worktree at `357376d` (`/private/tmp/T-008-baseline`, removed after), the new `orientation.test.ts` copied in, `npm test -- src/tools/orientation.test.ts -t "T-008"` | the reporting cases fail on the "Not resolved" assertion; the three "not reported" cases pass | 11 failed, each at the notes assertion (line 208 or 232); 3 passed; exit 1 | EXECUTED | `process/verification/outputs/T-008/orient-tests-on-baseline.txt` |
| Types | `npm run typecheck` | 0 errors | exit 0, no error | EXECUTED | `process/verification/outputs/T-008/typecheck.txt` |
| Whole suite | `npm test` | all pass | 24 suites, 251 tests passed, exit 0 | EXECUTED | `process/verification/outputs/T-008/test.txt` |
| Orient on this repository | `npm run -s asdlc -- orient --role manager --task T-008` | exit 0; no possible-member line (every LLR, design note, session summary, finding and decision here has its key) | exit 0; "Not resolved" holds only `gate` and `review` | EXECUTED | `process/verification/outputs/T-008/live-orient-manager-T-008.txt` |
| Gate on this repository | not run | — | — | NOT RUN | the gate rewrites `process/verification/gate/<T>.md`; the tool-level tests run the real `runGate` on temporary repositories |

Temporary roots: each test makes its own under the system temp folder and removes it; the baseline worktree was
removed (`git worktree remove`, `git worktree prune`).

Not done: the "Open point" of LLR-021. `run-role` still gives a headless role the pack's files only, without the
"Not resolved" list; a builder or reviewer launched by `run-role` does not see the new entries. Waiting for the
manager's choice (run T-008-builder-1, DECISION_REQUIRED).

For the trace: `task.md` names no `Tests`. The tests of this task are `src/tools/gate.test.ts` (names LLR-020) and
`src/tools/orientation.test.ts` (names LLR-021).

## Round: revise (run T-008-builder-3), after R-T-008-1

Baseline: `fa0bb5e`. Contract: task.md, "disposition by the manager after R-T-008-1": `run-role` adds the notices
that `orient` already produces, all kinds alike, as lines of text; the delivered files and their accounting do not
change; a record that could not be read is still not delivered. One test at the provider request, a readable and an
unreadable record in both orders. LLR-020 and LLR-021 passed in R-T-008-1 and are not changed.

The rule: the role's context carries the pack's "Not resolved" section exactly as `orient` prints it (one function,
`renderNotResolved`, used by both).

### Changes, each to its requirement

| File | Hunk | Serves |
|---|---|---|
| `src/tools/orient.ts` | `renderNotResolved(o)`: the heading and one line per notice, or empty; `renderOrientation` prints it in the same place as before (same text) | the disposition: the same notices as `orient` |
| `src/tools/run-role.ts` | the task context ends with a blank line and `renderNotResolved(pack)` when there are notices; nothing else in the request, the run record or the accounting changes | the disposition |
| `src/tools/run-role.test.ts` | two cases (both name orders) at the fake provider's request | the disposition's test |

### Checks

| Check | Command | Expected | Actual | Label | Output |
|---|---|---|---|---|---|
| The new test fails before the change | separate worktree at `fa0bb5e` (`/private/tmp/T-008-baseline-r`, removed after), the new `run-role.test.ts` copied in, `npm test -- src/tools/run-role.test.ts -t "T-008"` | both cases fail on the "Not resolved" assertion | 2 failed, both at line 118 (the notice heading); the delivery assertions before it held; exit 1 | EXECUTED | `process/verification/outputs/T-008/revise-run-role-test-on-baseline.txt` |
| run-role tests after the change | `npm test -- src/tools/run-role.test.ts --verbose` | all pass | 11 passed, exit 0 | EXECUTED | `process/verification/outputs/T-008/revise-run-role-tests.txt` |
| Types | `npm run typecheck` | 0 errors | exit 0 | EXECUTED | `process/verification/outputs/T-008/revise-typecheck.txt` |
| Whole suite | `npm test` | all pass | 24 suites, 253 tests passed, exit 0 | EXECUTED | `process/verification/outputs/T-008/revise-test.txt` |
| A live `run-role` | not run | — | — | NOT RUN | it would launch a provider; `--dry-run` does not print the context. The test drives the shipped `runRole` up to the provider port |

What the test asserts, at the request the provider receives: the readable LLR is delivered as a framed file; the
unreadable one is not framed and its text is absent; the "Not resolved" heading and the possible-member line are in
the context, after the task context's first line; an existing notice of another kind (`depslice`) is there too; the
run record's accounting equals `orient`'s and does not name the unreadable file.
