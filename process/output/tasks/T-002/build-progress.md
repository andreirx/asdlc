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
