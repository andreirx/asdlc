# T-001 — migration foundation: builder report (manager session, bootstrap exception F-008)

Done:
- `core/layout.ts`: the process paths in one place (`process/.local/{logs,activity,transcripts,locks,candidates}`, tasks, reviews); `TRAIL_PATH` for the viewer's `session` class.
- `core/record.ts` + test: lenient `Key: value` header reader (case, order, unknown keys ignored; a damaged line ends the header; a line the bookkeeper appended later is read).
- Ports: `ArtifactStorePort` keeps `readContainedFile`, `readPromptAsset`, `writeArtifact`; the JSON slice/status/run-record writers are gone. `RunRequest`/`RunRecord`: `sliceId` → `taskId`, `inputArtifacts` removed; `artifact-ref` and `slice` not carried.
- Every path moved from `.agent-manager/` to `process/.local/` (activity, transcripts, logs); the raw log header says `Task:` (the parser still reads `Slice ID` for old logs).
- lexmap: the trail class covers `process/output`, `process/verification` and the local transcripts; `includeTrail` adds only the gitignored transcripts (the committed trail is read like any file).
- Viewer: `/api/task` replaces `/api/slice` — tasks under `process/output/tasks` with `State/Level/Owner` from `status.md`, the builder's `build-progress.md`, the newest `R-<task>-n.md`; the page's notes updated.

Checks (EXECUTED, in this repository at the commit named in status.md):
- `npm run typecheck` → 0 errors. Output: process/verification/outputs/T-001/typecheck.txt
- `npm test` → 79 passed, 79 total (11 suites). Output: process/verification/outputs/T-001/test.txt

Not done, by design: the adapters' `promptRoot` still names a separate prompt root (T-003 points it at `process/prompts`); `cli/view.ts` and `cli/transcript.ts` are unchanged beyond paths.

## Correction 2026-11-29 (after the fourth external review) — references the report above

Three defects fixed, each with a regression test:
1. `core/record.ts`: a `Filled by bookkeeper` line fills a key the record did not state and never replaces one it did (`Result: revise` stays `revise`); fenced code blocks are prose, so a quoted example is not a filled line.
2. `view/server.ts`: a requested task id is honoured only when it names an enumerated task directory; a path-shaped id (`../../../../outside`) returns an empty task and reads nothing.
3. `adapters/lexmap/git-working-tree.ts`: `REVIEWER_EXCLUDED` (`process/output/sessions/`, `process/.local/`) is applied when the reviewer's hints are built; the viewer keeps the full trail.
Checks re-run: typecheck 0 errors; 81 tests passed. Outputs replaced under process/verification/outputs/T-001/.
