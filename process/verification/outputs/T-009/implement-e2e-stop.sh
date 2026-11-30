#!/bin/zsh
# T-009 end to end: run-role past its limit through the real CLI and the shipped Claude adapter (fake claude), then
# lock status, then stop. Usage: e2e.sh <asdlc checkout>
set -u
ASDLC="$1"; R=$(mktemp -d /private/tmp/T-009-e2e-repo-XXXX); F=$(mktemp -d /private/tmp/T-009-e2e-fake-XXXX)
cat > $F/claude <<'JS'
#!/usr/bin/env node
const fs = require('node:fs');
process.stdin.on('data', () => {});
process.stdin.on('end', () => {
  const out = (o) => console.log(JSON.stringify(o));
  out({ type: 'system', subtype: 'init', session_id: 'e2e-1' });
  out({ type: 'assistant', message: { content: [{ type: 'tool_use', name: 'Read', input: { file_path: process.cwd() + '/src/orders.ts' } }] } });
  out({ type: 'assistant', message: { content: [{ type: 'tool_use', name: 'Bash', input: { command: 'npm test -- orders' } }] } });
  out({ type: 'assistant', message: { content: [{ type: 'text', text: 'Tests are running; waiting for them.' }] } });
  fs.writeFileSync(process.env.FAKE_DIR + '/started', String(process.pid));
  setInterval(() => {}, 1000);
});
JS
chmod +x $F/claude
cd $R && git init -q && git config user.email t@example.com && git config user.name t
cd "$ASDLC"
A=(node --import tsx "$ASDLC/src/cli/asdlc.ts")
$A init $R >/dev/null
node --import tsx -e "import('$ASDLC/src/tools/test-fixtures.ts').then(m => m.writeFixtureAssignments('$R'))"
printf '\nTimeouts: 0.02 min per run; 120 min for tasks with long proofs (state it in the task record).\n' >> $R/process/input/assignments.md
mkdir -p $R/src $R/process/output/tasks/T-B; echo 'export const one = 1;' > $R/src/orders.ts
printf '# T-B\n\nFiles: src/\n\nAcceptance: built.\n' > $R/process/output/tasks/T-B/task.md
printf 'State: specified\nLevel: C\nOwner: none\nBuilder conversation: none\n\nLog:\n- proposed\n' > $R/process/output/tasks/T-B/status.md
(cd $R && git add -A && git commit -qm base)
echo "## asdlc run-role --dry-run (the limit line)"; $A run-role --role builder --task T-B --purpose implement --dry-run --root $R | grep -E "Time limit|time limit"
PATH="$F:$PATH" FAKE_DIR=$F ASDLC_RUN_LEASE_SECONDS=3 $A run-role --role builder --task T-B --purpose implement --root $R > $F/run-role.out 2>&1 &
RP=$!
for i in {1..100}; do [[ -f $F/started ]] && break; sleep 0.1; done
sleep 3
echo; echo "## asdlc lock status T-B-builder-1 (run past its 1.2 s limit, provider still running)"; $A lock status T-B-builder-1 --root $R
echo; echo "## the run record while it runs"; sed -n '1,12p' $R/process/output/tasks/T-B/runs/T-B-builder-1.md
echo; echo "## asdlc stop T-B-builder-1"; $A stop T-B-builder-1 --root $R; echo "stop exit $?"
wait $RP; echo "run-role exit $?"
echo; echo "## run-role's own output"; cat $F/run-role.out
echo; echo "## the finished run record (head)"; sed -n '1,14p' $R/process/output/tasks/T-B/runs/T-B-builder-1.md
echo; echo "## the provider process"; if kill -0 $(cat $F/started) 2>/dev/null; then echo "alive (unexpected)"; else echo "gone"; fi
echo "## locks left"; ls $R/process/.local/locks
rm -rf $R $F
