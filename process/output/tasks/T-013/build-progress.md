# T-013 — build progress

## 2026-11-30, run T-013-builder-1 (purpose specify)

Level C: the deliverable of this run is the brief LLR, `process/output/llr/LLR-019.md`. No code was changed;
implementation comes after review of the LLR.

What the LLR rests on (INSPECTION of source and of the raw logs; no command was run against code):

- The two recorded failures. Their Codex event lines are stored, unchanged, in
  `process/verification/outputs/T-013/codex-model-not-found-T-004-bookkeeper-1.events.txt` and
  `…-T-012-reviewer-1.events.txt`. Exit code 1, empty standard error. The provider's sentence is in the `error`
  event and the `turn.failed` event, inside a JSON text (`error.message`); three `item.completed` error items are
  warnings, present before the failure.
- `src/adapters/providers/codex/adapter.ts`: `extractCodexJsonResponse` reads only `thread.started` and
  `agent_message`; `buildResult` sets `error` to `execResult.error ?? protocolError ?? (stderr || 'Unknown error')`.
  Hence "Unknown error".
- `src/adapters/providers/claude-code/adapter.ts`: reads the `is_error` result (`providerError`) but puts
  `protocolError` before it.
- `src/adapters/providers/antigravity/adapter.ts`: on a non-zero exit, `resultError` is not consulted.
- `src/adapters/providers/copilot/adapter.ts`: plain text, no session support (so `run-role` asks for no stream);
  standard error only. No change proposed; not observed.
- `src/tools/run-role.ts` (`renderRunRole`) and `src/core/run-record.ts` (`renderRunRecord`) already print and
  record the first line of the result's `error`: no change needed there.

Checks: none run (no code changed in this run).

## 2026-11-30, run T-013-builder-2 (purpose implement)

Baseline: start commit `6de7327`; tree at `3570087` (the manager's records after round 1) when this run began. Nothing
of another role's was in `src/`.

### Changes, each to LLR-019

- `src/adapters/providers/codex/adapter.ts`: `extractCodexJsonResponse` now also reads `providerError`, the message
  of `turn.failed`, or else of the last top-level `error` event. `item.completed` error items are not read.
  `codexErrorSentence` takes the inner `error.message` when the message text is such a JSON body; otherwise it
  keeps the text. `buildResult`: `error` = process error → `providerError` → `protocolError` → stderr →
  `Unknown error`. The status rule is not changed.
- `src/adapters/providers/claude-code/adapter.ts`: `providerError` before `protocolError` (one line).
- `src/adapters/providers/antigravity/adapter.ts`: on a non-zero exit, `resultError` before the `AGY_ERROR:` line
  (one line).
- Copilot: no change (LLR-019).
- Tests: `src/adapters/providers/codex/adapter.test.ts` (new, 8 cases), `src/adapters/providers/claude-code/adapter.test.ts`
  (new, 3 cases; the Claude adapter had no test file), one case and one fake mode (`errorexit1`) added to
  `src/adapters/providers/antigravity/adapter.test.ts`, `src/tools/run-role-provider-error.test.ts` (new: the exit
  criterion). `src/tools/test-fixtures.ts`: `FAKE_REPLAY` (a fake provider command that writes given lines and exits
  with a given code), `RECORDED_MODEL_NOT_FOUND`, and `MODEL_NOT_FOUND_SENTENCE`. These are shared by the Codex and
  `run-role` tests: a test file cannot import another test file without running its tests.

### Checks

| Check | Command | Expected | Actual | Label | Output |
|---|---|---|---|---|---|
| Fixture = recorded events | `npx tsx <check> …T-004-bookkeeper-1.events.txt` (script in the output) | 7 lines, identical | 7 lines, identical, exit 0 | EXECUTED | `process/verification/outputs/T-013/fixture-equals-recorded.txt` |
| New tests fail before the fix | jest on the new tests in a temporary worktree at `3570087` (adapters unchanged) | the LLR-019 cases fail with `Unknown error` or the protocol complaint | 8 failed (all LLR-019 cases, each with `Unknown error` or the protocol complaint), 14 passed | EXECUTED | `process/verification/outputs/T-013/baseline-before-fix.txt` |
| Typecheck | `npm run typecheck` | exit 0 | exit 0 | EXECUTED | `process/verification/outputs/T-013/typecheck.txt` |
| Full suite, exit criterion included | `npm test` | all pass | 24 suites, 229 tests passed, exit 0 | EXECUTED | `process/verification/outputs/T-013/npm-test.txt` |

Exit criterion (in `run-role-provider-error.test.ts`): the recorded lines, replayed by a fake `codex` behind the real
Codex adapter, through `run-role` for the bookkeeper (`codex / gpt-6.1-luna`, as in the recorded run):
- the result's `error` is `The 'gpt-6.1-luna' model is not supported when using Codex with a ChatGPT account.`;
- the run record holds `The provider call ended: failed — The 'gpt-6.1-luna' model is not supported when using Codex
  with a ChatGPT account.`;
- the printed first line is `Run T-B-bookkeeper-1: failed — The 'gpt-6.1-luna' model …`;
- `Unknown error` is in neither the record nor the printed output.

NOT RUN: a live call to a provider. No real Codex, Claude or Antigravity call was made; the Claude and Antigravity
stream lines in the tests follow their adapters' parsers and are not recorded failures. Copilot has no test (no
change). `input/procedure.md` defines no test phase; `npm test` is the suite used. Temporary roots
(`/private/tmp/T-013-*`, the baseline worktree) are removed.

## 2026-11-30, run T-013-builder-3 (purpose revise, R-T-013-1)

Baseline: `9ca8d7c`; `src/` there is as in round 2 (`436ce0d`). The limit set in task.md is kept: the reviewer's
smallest correction only, with one test per changed path. No other protocol case was added.

**The rule that closes the class.** Each parser reads the provider's failure message from the whole captured stream.
It does not take it only from the lines it read before a protocol complaint. A return on a complaint therefore keeps
the message, and the complaint, the session id first seen, the failed status and the empty output are unchanged.

- `codex/adapter.ts`: `codexProviderError(stdout)` reads every JSON line: the last `turn.failed`, else the last
  top-level `error`. `extractCodexJsonResponse` uses it for all its returns. The collection inside the loop from round
  2 is moved into this function.
- `claude-code/adapter.ts`: `claudeProviderError(stdout)` reads the last `is_error` result. The return on a changed
  session id now carries it. That is the parser's only early return: a line that is not JSON is passed over there.
- `antigravity/adapter.ts`: `antigravityResultError(stdout)` reads the last `result` error. The three early returns
  (a line that is not JSON; a changed id on `init`; a changed id on `result`) go through `early(…)`, which carries it as
  `resultError`. `buildResult` uses `resultError` only on a non-zero exit (round 2). The zero-exit cases are unchanged:
  there the protocol complaint is still the error.
- Tests:
  - Codex: a changed thread id, and a line that is not JSON, before the recorded events. Each gives the sentence; the
    first thread id is kept.
  - Claude: an `is_error` result on a changed session id gives its text; `s-1` is kept.
  - Antigravity, exit 1, one case per early return: an error result then a line that is not JSON; an error result then
    an `init` with another id; an error result with another id. Each gives `model generation terminated`; the first
    id is kept.

| Check | Command | Expected | Actual | Label | Output |
|---|---|---|---|---|---|
| New tests fail before the correction | jest `--verbose src/adapters/providers` in a temporary worktree at `9ca8d7c` (adapters of round 2), with the round-3 test files | the 4 new tests fail; the other 21 pass | 4 failed (each gets the protocol complaint, or for Antigravity not the result's error), 21 passed | EXECUTED | `process/verification/outputs/T-013/baseline-before-revise.txt` |
| Typecheck | `npm run typecheck` | exit 0 | exit 0 | EXECUTED | `process/verification/outputs/T-013/typecheck-round3.txt` |
| Full suite, with the exit-criterion test | `npm test` | all pass | 24 suites, 233 tests passed, exit 0 | EXECUTED | `process/verification/outputs/T-013/npm-test-round3.txt` |

NOT RUN: live provider calls, as in round 2. The temporary worktree `/private/tmp/T-013-baseline-r3` is removed.
