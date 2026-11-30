# T-002 — Orientation

HLR: HLR-000
Depends on: T-001
Files: src/, template/
Must not change: process/input/

init, a minimal doctor, lenient record reading, orient resolving packs.md including purposes. Exit: installed into a temporary repository; real packs resolved for a specification, an implementation and a revision run; sizes printed.

## 2026-11-30 — note by the manager after R-T-002-2 (appended)

R-T-002-2: revise. The owner's ruling (`process/input/human-2026-11-30-21-34.txt`): what was built before the builder
existed is accepted if it works. So this round corrects what does not work or misleads, and nothing else:

1. The installed `asdlc` command (review item 1): the Node hashbang in `src/cli/asdlc.ts`; the build step before
   `npm install -g` stated in both copies of the tools README; one check that the built command starts and runs
   `init`, `doctor` and `orient`.
2. Review item 3: the comment at `src/core/task.ts:3–5`; the instruction and comment in `src/tools/orient.ts`
   (216–218, 237) brought in line with `PROCESS.md` §8.
3. The missing assertion in `orientation.test.ts` (a closed finding is left out of the pack).
4. From R-T-001-2: the comment at `src/core/record.ts:23–24` (the code is correct and does not change).

Not in this round (review item 2): a historical baseline, an impact set, links to brief requirements. They come from
the bootstrap; `run-role` records the start commit at this round's launch.
