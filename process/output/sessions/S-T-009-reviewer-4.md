Task: T-009

What was done: The reviewer approved candidate `08567d5640400bbdb0d4fe15684ef45122ad352d+7f23a2c65989f511552f08709b7a467835f7204b3606cef359228765f1534690`. The frozen correction closes R-T-009-3. The review found that the diff from `f411c9e` to `6bfe720` changes the report in `src/tools/stop.ts` and its tests, not signal delivery, lock handling, or exit codes.

Checks the reviewer says it ran:
- In-memory `stopRun` checks for `failed`, `completed`, and `cancelled` records, plus an `ESRCH` signal attempt. The reviewer reports the expected output and exit codes, and that the target message preceded the single signal attempt. The transcript contains the command.
- `npm run typecheck` exited 0.
- CLI usage output was checked. The reviewer reports that exit 1's usage text omits the verified `failed` case and recommends a follow-up wording change.
- The reviewer did not rerun filesystem-writing tests in the read-only workspace. Builder evidence records 282 passing tests in 27 suites at `process/verification/outputs/T-009/revise3-npm-test.txt`, and a fake-provider CLI run at `process/verification/outputs/T-009/revise3-e2e-stop.txt`.

Open items and stop conditions: “Non-blocking follow-up for the manager. Running `asdlc stop` without a run ID displays usage text from `src/cli/asdlc.ts:39–40` that still describes exit 1 as ‘nothing stopped, the run ended by itself first, or still held after 30 s.’ That list omits the verified `failed` case. In a follow-up, describe exit 1 as *cancellation was not confirmed* and check the usage output. No further T-009 builder round is needed.”

Claims a reviewer should verify: None stated without evidence paths. The review says the reviewed `src/` tree matches `6bfe720`, the task-start diff has no changes under `process/input/`, and orientation reported no `T-009-impact.md`.
