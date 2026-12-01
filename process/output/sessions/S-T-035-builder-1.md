Task: T-035

What was done: The builder read the task context and relevant requirements, measured the current diff sizes, wrote `process/output/llr/LLR-046.md`, added a baseline record and ledger entry, and wrote the specify-round test report. The builder committed these changes as `ce8a742` and reported no code changes.

Checks the builder says it ran:
- Measured T-024’s whole-repository diff: 927,409 bytes. Evidence: `process/verification/outputs/T-035/specify-baseline.txt`, §2.
- Measured the same diff limited to `src/`: 238,705 bytes. Evidence: the same file, §3.
- Checked for untracked files under `src/`: none. Evidence: the same file, §4.
- Checked commits since `1a1b4e0` that touch `src/`: three T-025 commits. Evidence: the same file, §6.
- Checked the scope rule and orient’s inline filter. Evidence: the same file, §8.
- No tests ran; the builder says they belong to the implement round.

Open items and stop conditions:
- The builder left the separate design-note decision to the manager.
- The builder reports that F-035’s `run-role` warning point is outside T-035’s `Files` scope and was left out.
- The builder reports that `status.md` and the run record were not committed because they are runner/manager records.

Claims for reviewer verification: The builder reports commit `ce8a742`, the listed evidence files and measurements, and no code changes.
