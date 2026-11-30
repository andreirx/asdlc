#!/bin/sh
# T-002 revise round: the built command starts and runs init, doctor and orient, from an isolated installation.
# $T holds a copy of the candidate's tracked + untracked files outside process/ (asdlc/), an npm prefix (global/) and
# a target repository (target/). Each "exit:" is the status of the command itself, not of a filter.
set -u
T="$1"
run() { title="$1"; shift; echo "== $title"; "$@" > "$T/out.txt" 2>&1; s=$?; sed "s#$T#<tmp>#g" "$T/out.txt"; echo "exit: $s"; }
cd "$T/asdlc" || exit 1
run "npm run build (in the copy)" npm run build
run "first line of dist/cli/asdlc.js" head -1 dist/cli/asdlc.js
run "npm install -g . --prefix <tmp>/global" npm install -g . --prefix "$T/global" --offline --no-audit --no-fund
BIN="$T/global/bin/asdlc"
echo "== the installed command (a link, run directly: the kernel reads the hashbang)"; readlink "$BIN"; test -x "$BIN" && echo "executable"
mkdir -p "$T/target" && cd "$T/target" && git init -q && git -c user.name=t -c user.email=t@t commit -q --allow-empty -m base
run "asdlc init <tmp>/target" "$BIN" init "$T/target"
run "asdlc doctor <tmp>/target" "$BIN" doctor "$T/target"
mkdir -p process/output/tasks/T-001
printf '# T-001 — example\n\nHLR: HLR-001\nFiles: src/\n\nOne criterion.\n' > process/output/tasks/T-001/task.md
printf 'State: proposed\nLevel: C\nOwner: builder\n\nLog:\n- created\n' > process/output/tasks/T-001/status.md
run "asdlc orient --role builder --task T-001 --purpose specify --root <tmp>/target" "$BIN" orient --role builder --task T-001 --purpose specify --root "$T/target"
