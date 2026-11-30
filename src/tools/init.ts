/**
 * `init <target> [--force]` — install the template into a repository and record
 * the template version with the digest of every prompt in process/VERSION.
 * `doctor <target>` — say whether a target is ready: the tree, the digests,
 * the owner's input files, the ignore rule, AGENTS.md's length, no JSON or
 * YAML under process/. Both report in plain text and never fail for format.
 *
 * Human-written files are never overwritten: an existing file under
 * process/input/, AGENTS.md or docs/VISION.md is kept (reported) unless
 * --force names it. Prompts and PROCESS.md are the template's and are
 * refreshed (an upgrade); records are never touched.
 *
 * @module tools
 * @maturity PROTOTYPE
 */

import { createHash } from 'node:crypto';
import { mkdir, readdir, readFile, stat, writeFile, appendFile } from 'node:fs/promises';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { INPUT_DIR, LOCAL_DIR, PROCESS_DIR, PROMPTS_DIR } from '../core/layout.js';

export const TEMPLATE_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'template');

async function filesUnder(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { recursive: true, withFileTypes: true });
  return entries.filter((e) => e.isFile()).map((e) => relative(dir, join(e.parentPath, e.name)).split('\\').join('/')).sort();
}
const exists = (p: string): Promise<boolean> => stat(p).then(() => true).catch(() => false);
const sha256 = (s: string | Buffer): string => createHash('sha256').update(s).digest('hex');

/** The owner's files: installed once as skeletons, then theirs. */
const OWNER_OWNED = (rel: string): boolean => rel.startsWith(`${INPUT_DIR}/`) || rel === 'AGENTS.md' || rel === 'docs/VISION.md';

export interface InitReport { readonly installed: string[]; readonly refreshed: string[]; readonly kept: string[]; readonly version: string }

export async function init(target: string, opts: { force?: boolean; templateDir?: string } = {}): Promise<InitReport> {
  const tpl = opts.templateDir ?? TEMPLATE_DIR;
  const report: InitReport = { installed: [], refreshed: [], kept: [], version: '' };
  const digests: string[] = [];
  for (const rel of await filesUnder(tpl)) {
    if (rel === `${PROCESS_DIR}/VERSION`) continue;
    const src = await readFile(join(tpl, rel));
    const dst = join(target, rel);
    const there = await exists(dst);
    if (there && OWNER_OWNED(rel) && !opts.force) { report.kept.push(rel); }
    else {
      await mkdir(dirname(dst), { recursive: true });
      await writeFile(dst, src);
      (there ? report.refreshed : report.installed).push(rel);
    }
    if (rel.startsWith(`${PROMPTS_DIR}/`)) digests.push(`${sha256(src)}  ${rel}`);
  }
  const versionLine = (await readFile(join(tpl, PROCESS_DIR, 'VERSION'), 'utf-8')).split('\n')[0]?.trim() ?? '0.0.0';
  const version = `${versionLine}\n# Template version, then the sha256 of every installed prompt (asdlc init, ${new Date().toISOString().slice(0, 10)}). doctor compares.\n${digests.join('\n')}\n`;
  await writeFile(join(target, PROCESS_DIR, 'VERSION'), version);
  // The ignore rule: only the local trail.
  const gi = join(target, '.gitignore');
  const current = (await exists(gi)) ? await readFile(gi, 'utf-8') : '';
  if (!current.split('\n').some((l) => l.trim() === `${LOCAL_DIR}/` || l.trim() === LOCAL_DIR)) {
    await appendFile(gi, `${current.length && !current.endsWith('\n') ? '\n' : ''}# asdlc: only the local trail is ignored\n${LOCAL_DIR}/\n`);
    report.installed.push('.gitignore (rule added)');
  }
  await mkdir(join(target, LOCAL_DIR), { recursive: true });
  return { ...report, version: versionLine };
}

export function renderInit(target: string, r: InitReport): string {
  const lines = [`asdlc ${r.version} installed into ${target}`];
  lines.push(`  installed: ${r.installed.length}  refreshed: ${r.refreshed.length}  kept (yours): ${r.kept.length}`);
  for (const k of r.kept) lines.push(`  kept ${k}`);
  lines.push('Next: fill process/input/ (hlr/, conception.md, levels.md, assignments.md, procedure.md), then `asdlc doctor`.');
  return lines.join('\n') + '\n';
}

export interface DoctorReport { readonly ok: string[]; readonly gaps: string[] }

export async function doctor(target: string): Promise<DoctorReport> {
  const ok: string[] = []; const gaps: string[] = [];
  const need = ['AGENTS.md', `${PROCESS_DIR}/PROCESS.md`, `${PROMPTS_DIR}/system.md`, `${PROMPTS_DIR}/packs.md`, `${PROCESS_DIR}/VERSION`];
  for (const rel of need) (await exists(join(target, rel)) ? ok : gaps).push(await exists(join(target, rel)) ? `${rel} present` : `${rel} missing — run asdlc init`);
  // AGENTS.md length
  const agents = (await exists(join(target, 'AGENTS.md'))) ? await readFile(join(target, 'AGENTS.md'), 'utf-8') : '';
  const n = agents.split('\n').length;
  (n <= 120 ? ok : gaps).push(`AGENTS.md is ${n} lines (limit 120)`);
  // prompt digests
  const versionText = (await exists(join(target, PROCESS_DIR, 'VERSION'))) ? await readFile(join(target, PROCESS_DIR, 'VERSION'), 'utf-8') : '';
  let changed = 0, recorded = 0;
  for (const line of versionText.split('\n')) {
    const m = /^([0-9a-f]{64})\s+(\S+)$/.exec(line.trim()); if (!m) continue;
    recorded += 1;
    const p = join(target, m[2] ?? '');
    if (!(await exists(p)) || sha256(await readFile(p)) !== m[1]) changed += 1;
  }
  (recorded > 0 && changed === 0 ? ok : gaps).push(recorded === 0 ? 'no prompt digests recorded in process/VERSION — run asdlc init' : changed === 0 ? `${recorded} prompts match their recorded digests` : `${changed} of ${recorded} prompts differ from their recorded digests (edited locally, or VERSION is stale)`);
  // owner's input
  for (const rel of ['hlr', 'conception.md', 'levels.md', 'assignments.md', 'procedure.md']) {
    const p = join(target, INPUT_DIR, rel);
    const present = await exists(p);
    // Still the skeleton: the template's placeholder text is unchanged.
    const SKELETON: Record<string, RegExp> = { 'conception.md': /List the modules \(one line each/, 'procedure.md': /<command/, 'assignments.md': /Status: DRAFT/, 'levels.md': /^$/ };
    const filled = present && (rel === 'hlr' ? (await readdir(p)).some((f) => /^HLR-/.test(f)) : !(SKELETON[rel] ?? /^$/).test(await readFile(p, 'utf-8')));
    (filled ? ok : gaps).push(filled ? `input/${rel} filled` : `input/${rel} ${present ? 'is still the skeleton' : 'missing'} — the human writes it, or says it and the manager places it`);
  }
  // ignore rule
  const gi = (await exists(join(target, '.gitignore'))) ? await readFile(join(target, '.gitignore'), 'utf-8') : '';
  (gi.split('\n').some((l) => l.trim() === `${LOCAL_DIR}/` || l.trim() === LOCAL_DIR) ? ok : gaps).push(`.gitignore ${gi.includes(LOCAL_DIR) ? 'ignores' : 'does not ignore'} ${LOCAL_DIR}/`);
  // no structured-data records
  let structured: string[] = [];
  if (await exists(join(target, PROCESS_DIR))) structured = (await filesUnder(join(target, PROCESS_DIR))).filter((f) => /\.(json|ya?ml)$/i.test(f) && !f.startsWith('.local/'));
  (structured.length === 0 ? ok : gaps).push(structured.length === 0 ? 'no JSON or YAML under process/' : `JSON/YAML under process/: ${structured.slice(0, 5).join(', ')}${structured.length > 5 ? ', …' : ''}`);
  return { ok, gaps };
}

export function renderDoctor(target: string, r: DoctorReport): string {
  const lines = [`asdlc doctor — ${target}`, ...r.ok.map((l) => `  ok   ${l}`), ...r.gaps.map((l) => `  gap  ${l}`), r.gaps.length === 0 ? 'Ready.' : `${r.gaps.length} gap${r.gaps.length === 1 ? '' : 's'} — reported, nothing stops.`];
  return lines.join('\n') + '\n';
}
