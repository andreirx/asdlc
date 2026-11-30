#!/bin/bash
# T-012 specify checks; run from the repository root: bash process/verification/outputs/T-012/revise1-checks.sh
D=process/output/tasks/T-012/drafts
echo "## check 1: draft files: name HLR-###-<slug>.md; line 1 is the title; no Key: value line opens the file; Acceptance and Sources sections exist"
n=0; bad=0
for f in $D/HLR-*.md; do n=$((n+1)); b=$(basename "$f"); id=${b:0:7}
  echo "$b" | grep -Eq '^HLR-[0-9]{3}-[a-z0-9-]+\.md$' || { echo "BAD NAME $b"; bad=$((bad+1)); }
  head -1 "$f" | grep -q "^# $id — " || { echo "BAD TITLE $b"; bad=$((bad+1)); }
  sed -n '1,3p' "$f" | grep -qE '^[A-Za-z][A-Za-z -]{0,30}: ' && { echo "HEADER KEY $b"; bad=$((bad+1)); }
  { grep -q '^## Acceptance' "$f" && grep -q '^## Sources' "$f"; } || { echo "MISSING SECTION $b"; bad=$((bad+1)); }
done; echo "drafts: $n; bad: $bad"
echo "## check 2: every human file, decision and waiver is named in COVERAGE.md"
miss=0; c=0
for h in process/input/human-*.txt; do c=$((c+1)); grep -q "$(basename "$h")" $D/COVERAGE.md || { echo "MISSING $h"; miss=$((miss+1)); }; done
for k in $(ls process/input/decisions process/input/waivers | grep -oE '^(DEC|W)-[0-9]{3}'); do c=$((c+1)); grep -q "$k" $D/COVERAGE.md || { echo "MISSING $k"; miss=$((miss+1)); }; done
echo "human files, decisions and waivers: $c; missing: $miss"
echo "## check 3: every section (1-16) and numbered item (4.1-9 as a group, 6.1-13, 13.1-5, 14.1-8) of HLR-000 has a row in COVERAGE.md"
miss=0
for s in 1 2 3 4 5 7 8 9 10 11 12 15 16; do grep -qE "^\| §$s[ .]" $D/COVERAGE.md || { echo "MISSING §$s"; miss=$((miss+1)); }; done
for i in $(seq 1 13); do grep -qE "^\| §6\.$i " $D/COVERAGE.md || { echo "MISSING §6.$i"; miss=$((miss+1)); }; done
for i in $(seq 1 5); do grep -qE "^\| §13\.$i " $D/COVERAGE.md || { echo "MISSING §13.$i"; miss=$((miss+1)); }; done
for i in $(seq 1 8); do grep -qE "^\| §14\.$i " $D/COVERAGE.md || { echo "MISSING §14.$i"; miss=$((miss+1)); }; done
grep -qE "^\| §4 rules 1 to 9" $D/COVERAGE.md || { echo "MISSING §4 rules"; miss=$((miss+1)); }
echo "missing: $miss"
echo "## check 4: every HLR id used in the drafts folder is a draft; every draft is named in COVERAGE.md sections 1-2"
ids=$(ls $D | grep -o '^HLR-[0-9]\{3\}' | sort -u); bad=0
for u in $(grep -ohE 'HLR-0[0-9]{2}' $D/*.md | sort -u | grep -v HLR-000); do echo "$ids" | grep -qx "$u" || { echo "UNKNOWN ID $u"; bad=$((bad+1)); }; done
for i in $ids; do sed -n '/^## 1\./,/^## 3\./p' $D/COVERAGE.md | grep -q "$i" || { echo "DRAFT NOT IN COVERAGE $i"; bad=$((bad+1)); }; done
echo "ids: $(echo "$ids" | wc -l | tr -d ' '); bad: $bad"
echo "## check 5: bare numbers in COVERAGE tables (', 006,' style) resolve to drafts"
for u in $(grep -ohE '\b0[0-3][0-9]\b' $D/COVERAGE.md $D/OPEN.md | sort -u); do echo "$ids" | grep -qx "HLR-$u" || echo "UNKNOWN NUMBER $u"; done; echo "done"
echo "## check 7 (round 2, R-T-012-1 items 3 and 5): no draft but HLR-011 speaks of a planted case in its Acceptance; no draft refers to OPEN.md; the tree in HLR-021 does not repeat 'Agents read, never write' or 'no model calls'"
bad=0
for f in $D/HLR-*.md; do b=$(basename "$f"); [ "${b:0:7}" = "HLR-011" ] && continue
  sed -n '/^## Acceptance/,/^## Sources/p' "$f" | grep -qi 'planted' && { case "$b" in HLR-005*|HLR-015*) ;; *) echo "PLANTED IN ACCEPTANCE $b"; bad=$((bad+1));; esac; }
  grep -q 'OPEN' "$f" && { echo "OPEN REFERENCE $b"; bad=$((bad+1)); }
done
grep -qE 'never write|no model calls' $D/HLR-021-*.md && { echo "RULE REPEATED IN TREE"; bad=$((bad+1)); }
echo "bad: $bad (HLR-005 owns the format cases of the suite; HLR-015 owns 'each planted defect corresponds to a failure mode of a role')"
echo "## check 6: nothing changed under the must-not-change list (process/input/, src/, template/, process/PROCESS.md, process/prompts/)"
echo "changed paths there: $(git status --short -- process/input src template process/PROCESS.md process/prompts | wc -l | tr -d ' ')"
echo "## git status --short (whole tree)"
git status --short
