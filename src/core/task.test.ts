import { hasBlankStartCommitLine, legalTransitions, parseStatus, startCommitForm, withStatusLine } from './task.js';

describe('task states (PROCESS.md §5)', () => {
  it('D skips specified/designed/verified; C skips designed; B and A take every state', () => {
    expect(legalTransitions('proposed', 'D').map((t) => t.to)).toEqual(['built']);
    expect(legalTransitions('proposed', 'C').map((t) => t.to)).toEqual(['specified']);
    expect(legalTransitions('specified', 'C').map((t) => t.to)).toEqual(['built']);
    expect(legalTransitions('specified', 'B').map((t) => t.to)).toEqual(['designed']);
    expect(legalTransitions('reviewed', 'D').map((t) => t.to)).toEqual(['accepted']);
    expect(legalTransitions('reviewed', 'A').map((t) => t.to)).toEqual(['verified', 'revise']);
    expect(legalTransitions('accepted', 'A')).toEqual([]);
  });
  it('reads status.md leniently: unknown state or level is undefined, never an error', () => {
    const ok = parseStatus('State: Built\nlevel: c\nOwner: x\nBuilder conversation: none\n\nLog:\n- …');
    expect(ok.state).toBe('built'); expect(ok.level).toBe('C'); expect(ok.builderConversation).toBeUndefined();
    const prose = parseStatus('This task is being built by someone.\n');
    expect(prose.state).toBeUndefined(); expect(prose.level).toBeUndefined();
    const damaged = parseStatus('State built\nLevel: C\n');
    expect(damaged.state).toBeUndefined(); expect(damaged.level).toBeUndefined();
    expect(parseStatus('State: flying\n').state).toBeUndefined();
  });
});

describe('the start commit line (LLR-015)', () => {
  it('reads Start commit leniently; only the full object name of a commit has the form git is given', () => {
    const sha1 = '4ef52f99320d7997dcf7f43942092830961163e5';
    expect(parseStatus(`State: built\nstart COMMIT: ${sha1}\n\nLog:\n`).startCommit).toBe(sha1);
    expect(parseStatus('State: built\n\nLog:\n').startCommit).toBeUndefined();
    expect(startCommitForm(sha1)).toBe(sha1);
    expect(startCommitForm(sha1.toUpperCase())).toBe(sha1);
    expect(startCommitForm('a'.repeat(64))).toBe('a'.repeat(64));
    for (const bad of ['zzz', '--all', 'HEAD', sha1.slice(0, 39), `${sha1}0`, 'none', `${sha1}^{commit}`]) expect(startCommitForm(bad)).toBeUndefined();
  });

  it('is added at the end of the header and the log is left as it is', () => {
    const text = 'State: specified\nLevel: C\n\nLog:\n- proposed\n';
    expect(withStatusLine(text, 'Start commit', 'abc')).toBe('State: specified\nLevel: C\nStart commit: abc\n\nLog:\n- proposed\n');
  });
});

describe('a Start commit line with an empty value (the owner\'s disposition of R-T-007-1)', () => {
  it('is told apart from an absent line, in both forms, only in the header', () => {
    for (const line of ['Start commit:', 'Start commit: ', 'start COMMIT:\t', 'Start commit:\r']) {
      const text = `State: built\nLevel: C\n${line}\n\nLog:\n- proposed\n`;
      expect(hasBlankStartCommitLine(text)).toBe(true);
      expect(parseStatus(text)).toMatchObject({ startCommit: undefined, startCommitBlank: true });
    }
    expect(parseStatus('State: built\nStart commit: abc\n\nLog:\n').startCommitBlank).toBe(false);
    expect(parseStatus('State: built\n\nLog:\n').startCommitBlank).toBe(false);
    expect(hasBlankStartCommitLine('State: built\n\nLog:\nStart commit:\n')).toBe(false); // below the header: prose
  });

  it('is filled in place by withStatusLine, in both forms', () => {
    expect(withStatusLine('State: built\nStart commit:\n\nLog:\n', 'Start commit', 'abc')).toBe('State: built\nStart commit: abc\n\nLog:\n');
    expect(withStatusLine('State: built\nStart commit:  \n\nLog:\n', 'Start commit', 'abc')).toBe('State: built\nStart commit: abc\n\nLog:\n');
  });
});

