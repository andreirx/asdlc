# HLR-009 — The process never halts; it guides

The requirement. The process is not supposed to block; it is supposed to guide. A gap, a mismatch, a failed gate or
a failed test leaves that one task unaccepted and opens a fix task. The task stays where it is with its findings
listed. Other ready work continues. Two things wait for a human, and only the task involved waits: an irreversible
action, and a human gate that the task's level requires.

What a finding is, and who writes one, is HLR-035.

## Acceptance

When one task fails its gate or a test, its status shows the task in its state with the findings listed, a fix task
exists, and another ready task proceeds.

## Sources

HLR-000 §6 invariant 11; §11 (a task that cannot advance stays where it is with its findings listed; nothing else
stops); §16 (the process never blocks or fails; it continues with fixes). `human-2026-11-30-16-11.txt` (the process
is not supposed to block, it is supposed to guide).
