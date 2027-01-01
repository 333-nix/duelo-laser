import { describe, expect, it } from 'vitest';
import { Roster } from '../src/net/roster';

const ana = { id: 'ana', state: { n: 'Ana', host: true } };

describe('room roster', () => {
  it('shows who arrived even before their state does', () => {
    const r = new Roster();
    expect(r.setMembers([ana])).toEqual(['ana']);
    expect(r.setMembers([ana])).toEqual([]);
    expect(r.peers()).toEqual([ana]);
  });
  it('merges the last state and ignores repeated or late ones', () => {
    const r = new Roster(); r.setMembers([ana]);
    expect(r.setState('ana', 3, { dq: 8 })).toBe(true);
    expect(r.setState('ana', 3, { dq: 8 })).toBe(false);
    expect(r.setState('ana', 2, { dq: 4 })).toBe(false);
    expect(r.peers()[0].state).toEqual({ n: 'Ana', host: true, dq: 8 });
  });
  it('remembers a state that came before its owner', () => {
    const r = new Roster();
    expect(r.setState('ana', 1, { dq: 4 })).toBe(false);
    r.setMembers([ana]);
    expect(r.peers()[0].state.dq).toBe(4);
  });
  it('forgets who left', () => {
    const r = new Roster(); r.setMembers([ana]); r.setState('ana', 5, { dq: 4 });
    r.setMembers([]);
    expect(r.peers()).toEqual([]);
    r.setMembers([ana]);
    expect(r.peers()[0].state.dq).toBeUndefined();
  });
});
