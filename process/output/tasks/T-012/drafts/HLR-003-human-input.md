# HLR-003 — What the human said is kept apart from what agents derive

The need. The human's input is to be stored and tracked in one place, and the human does not want to become the
gardener of text files to keep it so.

The requirement. `process/input/` holds what the human said. What agents and tools derive is elsewhere
(`process/output/`, `process/verification/`). Agents read `process/input/` and do not change it: an agent change
under `process/input/` is a gate finding.

The folder records who said a thing, not who typed it. When the human says something in a session that is relevant
to the product, the manager session stores those words in `process/input/` as `human-YYYY-MM-DD-HH-MM.txt`, with no
ceremony. Only the parts that are clearly from the human and relevant to the product are stored: not text pasted
from another AI, and not the whole session. The file holds the words only, with no added first line.

A correction that the human states for a file under `process/input/`, made by the manager as stated, is not an edit
by a role.

Requirements are drafted by agents for the human to adopt; a draft becomes an input when the human adopts it.

## Acceptance

No commit shows an agent-authored change under `process/input/`. After a session in which the human said something
about the product, a `human-*.txt` file holds those words and nothing else. The planted case that shows the gate
reports an agent edit under `process/input/` is listed in HLR-011.

## Sources

HLR-000 §5 (the headings of `input/` and `output/`); §6 invariant 3; §14 criterion 6; §16 (HLRs are drafted for the
human to adopt). `human-2026-11-29-21-08.txt` (F004). `human-2026-11-30-09-25.txt`, `human-2026-11-30-09-28.txt`,
`human-2026-11-30-09-40.txt`, `human-2026-11-30-09-46.txt` (no first-line verbiage). `human-2026-11-30-16-30.txt`
and waiver `W-001` (the stated correction).
