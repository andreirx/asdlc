# T-009 — build progress (builder)

## 2026-11-30 — run T-009-builder-1, purpose specify

Baseline: `08567d5` (HEAD at launch). Pre-existing tree changes, not mine: `process/output/tasks/T-009/status.md`
(run-role's `Start commit` line) and `process/output/tasks/T-009/runs/` (the run record).

Level C asks for brief LLRs and no design note. No LLR named T-009, so this run's deliverable is the LLRs; no code
was changed. Implementation comes after their review.

Written:
- `process/output/llr/LLR-022.md` — `run-role` reads the time limit from the `Timeouts` sentence of
  `input/assignments.md`; 20 min (PROCESS.md §11) when it cannot be read. Open point D-1: the 120-min long-proof value.
- `process/output/llr/LLR-023.md` — past the limit the provider is not stopped; the run record's launch form carries a
  past-limit paragraph (limit, since when, newest 5 activity events, the stop command), refreshed at each lock
  renewal; the finished record keeps one line; `asdlc lock status` prints the paragraph for a `run-role` lock. The
  Claude stall watchdog stays (owner, `human-2026-11-30-17-48.txt`). Decision D-2: how an adapter is told "no deadline".
- `process/output/llr/LLR-024.md` — `asdlc stop <runId>`: prints what it stops, sends SIGTERM to `run-role`, which
  stops the provider through the adapter and records `Outcome: cancelled`. Decision D-3: the stop request in the port.
- `process/output/findings/F-022.md` — PROCESS.md §11 and the `Outcome` row (outside `Files`) need new words after T-009.

Checks:

| Check | Command | Expected | Actual | Label | Output |
|---|---|---|---|---|---|
| Where the limit and the kills are today | `grep -n` over run-role, the CLI, the four adapters, the port, assignments.md, PROCESS.md, lock (the file's header lists them) | run-role passes a fixed 20 min; every adapter kills at `request.timeout ?? 300000`; only Claude has a stall watchdog; no code reads `Timeouts`; the port has no stop field | as expected | EXECUTED | `process/verification/outputs/T-009/specify-time-limit-sites.txt` |
| Callers of `provider.run` outside tests | `grep -rn "provider.run(\|\.run(request" src` | only `src/tools/run-role.ts` | `src/tools/run-role.ts:296` only | EXECUTED | quoted here (one line) |
| A stall watchdog test exists | `grep -rln "RELAY_STALL\|stall" src` (test files) | — | no adapter test; one unrelated match in `orientation.test.ts` | EXECUTED | quoted here |

NOT RUN: the test suite (`npm test`). No code changed in this run.

Facts the implementer needs (from the source, not in the code's comments):
- An adapter given no `timeout` kills at 5 min today (`defaultTimeout: 300_000` in all four), so removing the deadline
  is an adapter change, not only a `run-role` change (D-2).
- Codex, Antigravity and Copilot signal their direct child only; Claude signals its process group. LLR-024 keeps that.
- After D-2, a hung Codex, Antigravity or Copilot run is never stopped by a tool: no stall watchdog there.
