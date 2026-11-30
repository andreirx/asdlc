# Assignments — provider and model per role

Status: DRAFT from agent-manager's standing assignments (human 2026-10 → 2026-11-27); the owner completes it.
`run-role` and `independence` read the table below (lenient: by the role name in the first column).

The independence rule (`tools/independence`) reads this file and the run records: at level C the
reviewer is a separate session; at B a different model from the builder, or a human; at A an
independent reviewer and a human owner. A fallback reviewer is named here; nothing reviewed only by a
fallback reviewer is promoted to production.

| Role                                              | Default                                   | When the task is straightforward (few unknowns, even if large)                                                              | When the task is big or architectural                                                |
| ------------------------------------------------- | ----------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| builder                                           | claude / claude-opus-5-5, effort high     | codex / gpt-6.1-sol                                                                                                         | claude / claude-fable-5-2 (the pack then includes the vision and the bigger picture) |
| reviewer                                          | codex / gpt-6.1-sol                       | antigravity / gemini-4-hydrogen, or codex / gpt-6.1-terra when the task touches serving, money, personal data or a boundary | codex / gpt-6.2-astra                                                                |
| challenger                                        | the reviewer's provider and model         | —                                                                                                                           | —                                                                                    |
| rebutter                                          | the builder's provider and model          | —                                                                                                                           | —                                                                                    |
| req-verifier / trace-verifier / coverage-verifier | codex / gpt-6.1-sol                       |                                                                                                                             |                                                                                      |
| bookkeeper                                        | codex / gpt-6-luna, effort low, read-only |                                                                                                                             |                                                                                      |
| manager                                           | the human-started session                 |                                                                                                                             |                                                                                      |

Fallback reviewer when the Codex reviewer is out (usage limit, capacity): claude / claude-sonnet-5-5,
or antigravity / gemini-4-hydrogen for UI and operations tasks. The review record names the model used.

Posture: builder = write (`--dangerously-skip-permissions` / `--sandbox workspace-write`); every other
role = read-only (`--permission-mode plan` / `--sandbox read-only`). A Codex builder cannot bind a Unix
socket in its sandbox: a task whose checks need a local server is run by the operator or given to
another builder.

Timeouts: 30 min per run; 120 min for tasks with long proofs (state it in the task record).
