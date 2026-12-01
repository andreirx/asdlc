Result: verified
Verifier: codex/gpt-6.1-sol
Candidate: 68805dbfc963ee59f19376daf23716c1d414b172+53b6a8b931788dd2142cc45937a8e7cb276a94b4d86f89b6dc6b3db69505f36a

# Trace verification — T-036

Trace output read: `process/verification/trace/T-036.md`.

The generated report shows task-to-test and LLR-to-test links. Its heading says level C; T-036 is level B. The source and assertion inspection below supplies the HLR → LLR → code → test assessment required at B.

## Links assessed

- **HLR-000 → LLR-047: present and correct.** LLR-047 names HLR-000 as its parent. It serves §7’s reviewer context and §1’s goal of the right context for the task: the reviewer reads the change through commands instead of receiving its text in the pack.

- **LLR-047 → implementation → command-only tests: present and correct.** `src/tools/orient.ts:89–113,244–252` builds the literal pathspecs, shell quoting, basis, Files line, digest and two commands. `src/tools/orientation.test.ts:275–330` executes the printed commands and checks their output. Its separate item assertions require both commands and a digest, and reject edit markers and diff headers.

- **Corrected P-1 → scope and exclusions → tests: present and correct.** The exclusions and command pathspecs are at `orient.ts:227–228,244–246`. The T-035 fixture in `orientation.test.ts` checks file scope, directory scope, literal glob characters, whole-repository fallback, and excluded session summaries, local files and task status files. The outside-path and apostrophe cases check notices and executable quoting. The accepted differences for unusual path spellings are not treated as missing tests.

- **P-2 → basis and delivery decisions → tests: present and correct.** `orient.ts:215–240` retains the start-commit, blank, unreadable and empty-change decisions. `start-commit.test.ts` checks committed and uncommitted changes, HEAD fallback, unreadable commits and blank values. `orientation.test.ts` checks no-Files and empty-selection behavior. The changed helpers read the diff through the commands without removing those assertions.

- **P-3 → digest → request identity tests: present and correct.** `orient.ts:238,248` hashes the internally collected change and includes that digest in the item. `orientation.test.ts:389–397` checks equal item hashes for an unchanged change and a different hash after an in-scope edit. The existing moved-tree and repeated-request assertions in `run-role.test.ts` cover the request behavior.

- **Reviewer and pack instructions → documentation inspection: present and correct.** The changed `diff` row and reviewer instructions implement LLR-047’s explicit inspection oracle. Both repository/template pairs compare equal. These are inspection links, not automated-test claims.

- **Task size exit criterion → stored measurement: present.** `process/verification/outputs/T-036/specify-baseline.txt` §2 records 412,353 pack bytes and 252,884 diff-item bytes. `live-orient-T-024.txt` records 160,427 pack bytes and an 831-byte item. It accounts separately for the reviewer prompt’s additional 127 bytes.

## Changed-code and test justification

I inspected the complete tracked diff from the recorded start commit across all eight paths in the task’s `Files`. Every changed hunk has a requirement or preservation explanation: command-item construction, documentation of that behavior, command-reading test support, or retained assertions adapted to the new representation. No unexplained changed code or new test was found within that scope.

## Limits

This result verifies trace links and assertion relevance, not test execution or coverage. Tests were not rerun because their fixtures require filesystem writes in this read-only session. The size results above are stored evidence, not independent measurements from this run. No builder transcript was read.
