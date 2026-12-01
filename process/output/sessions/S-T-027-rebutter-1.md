Task: T-027

What was done: The rebutter responded to `process/verification/reviews/C-T-027-1.md` on DDD-007. It conceded D-2 and D-3, rebutted D-5, and identified D-1, D-4, D-6, D-7, and D-8 as agreed. It presented a `DECISION_REQUIRED` block about whether `"<id>: "` names `<id>`, with options (a), (b), and (c), and recommended (a).

Checks the role says it ran: Read-only source inspections and in-memory Node probes copied `textNamesId` from `src/core/record.ts:101`. The rebutter reports that probes confirmed the challenger's D-2 and D-3 claims, that `\b` matches `LLR-901` in `R-LLR-901-1` while `textNamesId` does not, and that changing D-5 to `textNamesId` would affect T-024 and T-025. It says it ran no test suite and did not store probe output.

Open items and stop conditions: The `DECISION_REQUIRED` block asks whether `"<id>: "` names `<id>` and gives three options, with (a) recommended.

Claims a reviewer should verify: The rebutter states that the probes confirm its claims, but it names no stored evidence path. It also reports specific task impacts based on in-memory probes; a reviewer should verify those claims.
