import { legalTransitions, parseStatus } from './task.js';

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
