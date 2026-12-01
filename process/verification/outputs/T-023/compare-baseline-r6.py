# T-023 round 6: compares a stored `asdlc depgraph` output with specify-baseline.txt (computed without depgraph).
# Usage, from the repository root: python3 -I process/verification/outputs/T-023/compare-baseline-r6.py <depgraph output>
import re, sys
live=open(sys.argv[1]).read()
base=open('process/verification/outputs/T-023/specify-baseline.txt').read()
blocks=re.findall(r'\n(\S[^\n]*)\n  depends on: ([^\n]*)\n  used by: ([^\n]*)\n  reaches (\d+) of (\d+): ([^\n]*)', live)
mods=[b[0] for b in blocks]
edges={(b[0],t) for b in blocks for t in (b[1].split(', ') if b[1]!='none' else [])}
bedges={tuple(l.split(' -> ')) for l in base.splitlines() if ' -> ' in l}
print('modules (%d): %s' % (len(mods), ', '.join(mods)))
print('edges: live %d, baseline §3 %d, equal: %s' % (len(edges), len(bedges), edges==bedges))
breach={}
for l in base.split('## 7.')[1].splitlines():
    m=re.match(r'(\S+): used by (\d+); reaches (\d+) of (\d+): ?(.*)$', l)
    if m: breach[m.group(1)]=(m.group(3), m.group(5))
ok=all(breach.get(b[0])==(b[3], b[5] if b[5]!='none' else '') for b in blocks)
print('reach vs baseline §7, every module:', 'equal' if ok and len(breach)==len(blocks) else 'DIFFERENT')
print('opening line:', live.splitlines()[0])
print('incompleteness line present:', 'Incomplete:' in live)
