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

## 2026-11-30 — revision after R-T-002-1 (six cases, each with a regression test)

1. Reviewer diff: `git diff HEAD -- . :(exclude)process/output/sessions :(exclude)process/.local`; untracked files pass the same test. The excluded directories are one list in `core/layout.ts` (`REVIEWER_EXCLUDED_DIRS`; the lexmap exclusion regex is built from it). Test: a changed tracked session summary and an untracked one never reach the reviewer's diff.
2. Contained reads: every file a selector names is read through `readContained` — lexical containment first (`../x`, absolute paths), then `realpath` containment (symlinks that leave the repository). Outside → reported as `<path> resolves outside the repository — not delivered`. Test: `Tests: ../outside.txt` and a symlink; neither delivered, both reported.
3. Fences: `withoutFences` is a line scanner for CommonMark fences — backticks or tildes, 3+, up to 3 spaces of indentation, closing fence of the same character at least as long, unclosed fence runs to the end. Tests: tilde, four-backtick, indented, longer closing, unclosed, nested shorter fence; a filled line after a closed fence still fills.
4. Missing references: each named path is delivered or reported on its own (`<path> not found`); an empty list reports the selector's reason; HLR ids are resolved one by one (`no file under process/input/hlr for HLR-099`).
5. CSV: `csvField` quotes a field holding a comma, a quote or a line break and doubles quotes (RFC 4180). Round-trip test reads the block back with `csv-parse` (new devDependency, test oracle only — an independent reader, not the writer's inverse) and checks seven columns and the odd path. Decision: no CSV library in the product; the writer is four lines.
6. Finding closure: a finding's `Status` line is deliberately mutable metadata, like `status.md`'s header (PROCESS.md §1, §2): the manager rewrites `open` → `closed by <record>` and appends the dated closing entry; `orient` and the gate read the line, never prose. This matches how F-001…F-011 were already closed. Rejected: an appended `Closed:` key (two fields whose agreement would have to be checked).

Checks (EXECUTED): `npm run typecheck` → 0 errors (typecheck.txt); tests 98 passed (test.txt); `orient --role reviewer --task T-002` shows the diff label "session summaries and local state excluded" (orient-reviewer-T-002.txt); manager pack for T-003 (orient-manager-T-003.txt). Context accounting in the run record and the session summaries stays with T-003 (its task.md names it).

## 2026-11-30 — revise round after R-T-002-2 (run T-002-builder-1; scope: task.md note of 2026-11-30)

Baseline: `Start commit` 8c73f16c0e5caeaaf6cbd2d3345cdc6dd8ee4b4a. Before this run the tree held two changes that are
not this builder's: `status.md` (the `Start commit` line run-role wrote) and the run record `runs/T-002-builder-1.md`.
Both are left uncommitted for the manager.

What changed, each against the task note's item:

1. Installed command (item 1, R-T-002-2 correction 1).
   - `src/cli/asdlc.ts:1`: `#!/usr/bin/env node`. `tsc` keeps it as line 1 of `dist/cli/asdlc.js`.
   - `template/process/tools/README.md` and its installed copy `process/tools/README.md` (identical bytes): the
     install is `npm install`, `npm run build` (writes `dist/`, not in git), `npm install -g .`; build again after a
     source change.
   - No `prepare` script was added: the task asks that the build step be stated, and a lifecycle script would change
     what every `npm install` in the checkout does.
2. Comments that misled (item 2, R-T-002-2 correction 3).
   - `src/core/task.ts:3–7`: the transitions are a data table filtered by `legalTransitions`; adding a state or a level
     breaks no compile-time match and needs its rows. (The old text claimed exhaustive matches.)
   - `src/tools/orient.ts` (`renderAccounting` comment and the line `renderOrientation` prints over the CSV block):
     now as PROCESS.md §8 says — run-role stores the block in the run record, its one place; a role's summary names the
     run record; only a manager session copies the block into its own summary. Code paths unchanged.
3. `src/tools/orientation.test.ts`: a finding `Status: closed by R-T-001-2` for the task is written beside the open
   one, and the revise pack must not contain it.
4. `src/core/record.ts:22–24` (R-T-001-2): within the header a later duplicate wins; a bookkeeper's filled line fills
   an absent key and never replaces a stated one. The code was already so and is unchanged.

Rule that closes the class of items 2 and 4: a comment states what the code beside it does, and when it cites
PROCESS.md it says what the cited section says now. I read every comment and printed line in `src/` that names
accounting or a session summary (`grep -rn -i "accounting\|session summary" src`): only the two in `orient.ts`
contradicted §8; `run-role.ts` and `core/run-record.ts` already match it.

Checks, on this tree (Start commit + the working-tree changes above):

| Check | Command | Expected | Actual | Label | Output |
|---|---|---|---|---|---|
| typecheck | `npm run typecheck` | exit 0 | exit 0 | EXECUTED | `process/verification/outputs/T-002/typecheck-r2.txt` |
| all tests | `npm test` | all pass | 24 suites, 233 tests passed, exit 0 | EXECUTED | `process/verification/outputs/T-002/test-r2.txt` |
| installed command | `installed-command-r2.sh <tmp>`: a copy of the tracked and untracked files outside `process/` in a temporary root; `npm ci --offline`; `npm run build`; `npm install -g . --prefix <tmp>/global`; then `<tmp>/global/bin/asdlc` run directly for `init`, `doctor` and `orient --role builder --task T-001 --purpose specify` on a new git repository | each exit 0; `dist/cli/asdlc.js` starts with the hashbang; init installs the template; doctor reports; orient prints a 7-file pack | as expected: build 0, hashbang line 1, install 0, init 0 (38 files installed), doctor 0 (4 input skeletons reported), orient 0 (7 files, 39,415 bytes) | EXECUTED | `process/verification/outputs/T-002/installed-command-r2.txt`, script `installed-command-r2.sh` |
| counterexample: no hashbang | the same built file without line 1, run directly | fails | the shell reads it as a script, exit 2 | EXECUTED | `process/verification/outputs/T-002/counterexamples-r2.txt` |
| counterexample: closed finding | in the temporary copy, the `Status` filter removed from `orient.ts`; `npm test -- src/tools/orientation.test.ts` | the new assertion fails | fails at line 91 (`F-002.md` in the pack), exit 1 | EXECUTED | `process/verification/outputs/T-002/counterexamples-r2.txt` |
| doctor on this repository | `npm run asdlc -- doctor .` | exit 0; only owner skeletons | exit 0; 3 gaps (F-012) | EXECUTED | `process/verification/outputs/T-002/doctor-self-r2.txt` |

After the installed-command check and the counterexamples, one comment line in `orient.ts` was wrapped (no code
change); typecheck and `npm test` were then run again and the outputs above are of the committed tree.

The `npm install -g` used an isolated `--prefix` under the temporary root; the operator's global npm is unchanged. The
temporary root `/tmp/T-002-install.*` is deleted.

Not in this round (task note): a historical baseline, an impact set, LLR links (R-T-002-2 correction 2). The earlier
`test.txt` (98 tests) stays as historical evidence; `test-r2.txt` is the regression run of this tree. The six-case claim
of the R-T-001-1 revision now has its sixth assertion (item 3).

NOT RUN: `npm install -g` into the operator's real global prefix (an install into the operator's environment, not
this role's); Windows (npm writes a `.cmd` shim there, the hashbang does not apply).
