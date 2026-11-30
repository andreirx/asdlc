/**
 * `asdlc <tool> …` — the one command; each tool is one of PROCESS.md §12.
 * Plain-text output; exit 0 on a format problem, always (§2). Exit 2 only when
 * the command line itself cannot be read.
 *
 * @module cli
 * @maturity PROTOTYPE
 */

import { resolve } from 'node:path';
import { doctor, init, renderDoctor, renderInit } from '../tools/init.js';
import { orient, renderAccounting, renderOrientation, renderPackContent } from '../tools/orient.js';
import { parsePurpose, parseRole, PURPOSES, ROLES } from '../core/task.js';

const USAGE = `Usage:
  asdlc init <target> [--force]                     install the template; record prompt digests in process/VERSION
  asdlc doctor [<target>]                           is the target ready? (reports; never fails)
  asdlc orient --role <r> --task <T-###> [--purpose <p>] [--run <id>] [--record <path>] [--content | --accounting] [--root <dir>]
        roles: ${ROLES.join(' ')}
        purposes: ${PURPOSES.join(' ')}
`;

function flag(argv: string[], name: string): string | undefined {
  const i = argv.indexOf(name);
  return i >= 0 ? argv[i + 1] : undefined;
}

async function main(argv: string[]): Promise<number> {
  const [cmd, ...rest] = argv;
  const root = resolve(flag(rest, '--root') ?? '.');
  switch (cmd) {
    case 'init': {
      const target = rest.find((a) => !a.startsWith('--'));
      if (!target) { process.stderr.write(USAGE); return 2; }
      const r = await init(resolve(target), { force: rest.includes('--force') });
      process.stdout.write(renderInit(resolve(target), r));
      return 0;
    }
    case 'doctor': {
      const target = resolve(rest.find((a) => !a.startsWith('--')) ?? '.');
      process.stdout.write(renderDoctor(target, await doctor(target)));
      return 0;
    }
    case 'orient': {
      const role = parseRole(flag(rest, '--role')); const task = flag(rest, '--task');
      if (!role || !task) { process.stderr.write(USAGE); return 2; }
      const purpose = parsePurpose(flag(rest, '--purpose'));
      const run = flag(rest, '--run'); const record = flag(rest, '--record');
      const args = { root, role, task, ...(purpose ? { purpose } : {}), ...(run ? { run } : {}), ...(record ? { record } : {}) };
      const o = await orient(args);
      process.stdout.write(rest.includes('--content') ? renderPackContent(o) : rest.includes('--accounting') ? renderAccounting(args, o) : renderOrientation(args, o));
      return 0;
    }
    default:
      process.stderr.write(USAGE);
      return cmd === undefined || cmd === '--help' || cmd === '-h' ? 0 : 2;
  }
}

main(process.argv.slice(2)).then((code) => { process.exitCode = code; }, (cause) => {
  process.stderr.write(`${cause instanceof Error ? cause.message : String(cause)}\n`);
  process.exitCode = 2;
});
