# T-002 — orientation: builder report (manager session, bootstrap exception F-008)

Done:
- `core/task.ts` + test: states, levels, the PROCESS.md §5 transition table with each exit criterion, `legalTransitions`, lenient `parseStatus`; the roles and purposes as closed lists.
- `core/packs.ts` + test: parses `prompts/packs.md` (the selector table, the role × level table, the purpose table) into role × level → words with lower levels inherited; the test reads the template's packs.md and fails if a row uses a word the selector table does not define.
- `tools/orient.ts`: resolves every selector word to files (task records, LLRs/design/sessions by their `Task` key, HLRs from `task.md`'s `HLR` list, the newest `R-/C-` record by number, open findings, the diff plus in-scope untracked files as a pack file, ledgers and failure modes by the touched modules, the bookkeeper's transcript by `--run`/`--record`), prints the pack with sizes, what did not resolve and why (never an error), the role's never-sees line and the legal next transitions; `--content` prints the files framed by path and sha256 (what run-role will deliver).
- `tools/init.ts`: installs the template, refreshes the template's files, keeps the owner's (`input/`, AGENTS.md, docs/VISION.md), writes `process/VERSION` with the sha256 of every prompt, adds the `process/.local/` ignore rule. `doctor`: tree, AGENTS.md length, prompt digests, input skeletons, ignore rule, no JSON/YAML under process/.
- `cli/asdlc.ts`: `init | doctor | orient`. AGENTS.md names the real command.
- `init .` run on asdlc itself: 26 template files refreshed byte-identical, 11 kept, digests recorded.

Checks (EXECUTED):
- `npm run typecheck` → 0 errors — process/verification/outputs/T-002/typecheck.txt
- `npm test` → see test.txt (orientation.test.ts: init twice, doctor gaps, specification / revision / reviewer / trace-verifier / bookkeeper / manager packs, prose-only and damaged-header status) — process/verification/outputs/T-002/test.txt
- `asdlc doctor .` → 3 gaps, all owner input skeletons (F-012) — doctor-self.txt
- `asdlc orient --role manager --task T-003` → 8 files, 66,034 bytes; builder/implement → 6 files, 38,745 bytes — orient-*.txt

Decision recorded (operator, reversible): the tool code is not copied into each target's `process/tools/`; the `asdlc` command is installed once and `process/VERSION` pins the template version and prompt digests. Reason: a copy per target drifts; the brief's `tools/` folder holds the README that says where the command is.
