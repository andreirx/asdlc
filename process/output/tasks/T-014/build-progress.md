# T-014 — build progress

## 2026-12-01, run T-014-builder-1 (purpose specify)

Level C: the deliverable of this run is the brief LLR, `process/output/llr/LLR-026.md`. `README.md` is not changed;
it is written after the LLR is reviewed.

What the LLR rests on (INSPECTION; no command was run against code):

- `README.md` today: twelve lines, status as of 2026-11-29, no install, no mode, no limit.
- `package.json`: `private: true`, `engines.node >=20`, `bin.asdlc = dist/cli/asdlc.js`, script `asdlc` (tsx). So
  install is from a clone, not from a registry.
- `src/cli/asdlc.ts`: the usage text (init, doctor, orient, run-role, stop, lock, gate, trace) and the four provider
  adapters (claude, codex, antigravity, copilot).
- `src/tools/init.ts`: what `init` keeps and refreshes, and the "Next: fill process/input/ …" line it prints.
- `process/PROCESS.md` §6: the two modes.
- Task states at this run's start commit 8968cd8: not accepted are T-005, T-006, T-011, T-014, T-015, T-016, T-017,
  T-018 (proposed) and T-012 (built). T-018 says pull mode "was never run" and nothing lists ready tasks.
- T-014 depends on T-005 (proposed). The LLR does not wait on it: the limits are read at the implementing commit.

Checks: none run (no code or README changed in this run).
