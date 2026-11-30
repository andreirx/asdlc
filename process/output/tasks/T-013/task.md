# T-013 — A failed provider call states the provider's own reason

HLR: HLR-000
Depends on: T-010
Files: src/
Must not change: process/input/
Tests: src/adapters/providers/antigravity/adapter.test.ts src/adapters/providers/claude-code/adapter.test.ts src/adapters/providers/codex/adapter.test.ts src/tools/run-role-provider-error.test.ts

Finding F-016 item 2; the owner agreed to do it next (`process/input/human-2026-11-30-19-16.txt`). Twice a Codex run
failed in three seconds with a clear sentence from the provider ("The '<model>' model is not supported when using
Codex with a ChatGPT account", `model_not_found`), and `run-role` printed `failed — Unknown error`; the sentence was
only in the raw log under `process/.local/logs/`. Wanted: when a provider call fails, the provider's own error
message is in the run result, so the run record and `run-role`'s printed output state it in the line that says the
run failed. For the Codex adapter: the message of its `error` / `turn.failed` events. The other adapters are checked
for the same gap and corrected by the same rule where they have it. Exit: a test with the recorded event lines of
that failure shows the provider's sentence in the run result, the run record and the printed output.

## 2026-11-30 — note by the manager after R-T-013-1 (appended)

R-T-013-1: revise, one correction. The recorded Codex failure is handled. In three adapters an early return on a
protocol complaint (changed session id, a line that is not JSON) drops the provider's message, and the Antigravity
path then prints `Unknown error` — the symptom this task removes. The finding is in the class of the task and names
LLR-019, so one revise round runs. Its limit: the reviewer's "smallest correction" only — keep the provider's message
when the parser returns early, with a test per changed path. No other protocol case is added.
