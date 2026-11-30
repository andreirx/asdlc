# HLR-005 — Records are Markdown prose; format never fails work

The need. A strict format where none is needed adds friction and produces fake errors: correct work is rejected
because its record did not parse.

The requirement.

1. One format: Markdown. No JSON and no YAML in anything a role or a human writes or reads.
2. A record is prose first. It may open with a few `Key: value` lines where a tool needs a fact.
3. Headers are few. A key exists only if a named tool reads it. `PROCESS.md` lists every key and the tool that reads
   it. A key that no tool reads is removed.
4. Reading is lenient. Case and order do not matter. Unknown keys are ignored. A missing or unreadable key reads as
   `unknown`.
5. `unknown` is never an error. The tool reports it. The bookkeeper fills it from the prose. If the bookkeeper
   cannot, it becomes a finding. No tool exits with a failure because of a format problem.
6. No role writes for a parser. If a tool needs a fact that a role left out, the bookkeeper adds it. A role is never
   sent back to fix formatting.
7. Names carry facts. Where a folder or file name already states something, no header repeats it.
8. Tools print plain text that a person can read. A tool that leaves a record writes Markdown.
9. JSON stays inside provider adapters, where a provider CLI emits it. Nothing outside an adapter sees it.

When the bookkeeper fills a header line, it never changes the prose of a record and never changes a verdict.

These rules apply to every tool.

## Acceptance

The format cases of the planted suite: a record with a damaged header, a record with keys in another order or case,
a record with extra keys, and a record with no header at all. The gate fails none of them; each reads as `unknown`
where needed and goes to the bookkeeper.

No JSON or YAML file exists under `process/` or `template/`, apart from what a provider writes into `.local/`.

## Sources

HLR-000 §3 (no structured-data format for records); §4 (all nine rules); §5 (`VERSION` is plain text; `PROCESS.md`
holds the header keys); §6 invariant 13; §7 (the bookkeeper fills header lines and never changes prose or a
verdict); §12 (each tool follows section 4; the format cases); §14 criterion 4 (the format cases) and criterion 8;
§16 (records are Markdown, JSON is dropped, the bookkeeper is kept). `human-2026-11-29-21-08.txt` (F-003).
