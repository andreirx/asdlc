# T-004 — Minimum level-C gate

HLR: HLR-000
Depends on: T-003
Files: src/
Tests: src/tools/gate.test.ts
Must not change: process/input/

gate checks candidate identity, independent review, task-to-test trace, durable outputs, human acceptance. Exit: the C-level planted defects are reported and the four format cases fail nothing.
