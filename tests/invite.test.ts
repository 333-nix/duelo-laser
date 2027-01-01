import { describe, expect, it } from 'vitest';
import { inviteUrl, parseInvite } from '../src/core/invite';

describe('invitation link', () => {
  it('goes there and back', () => {
    const url = inviteUrl('https://x.test/duelo-laser/?debug#a', { code: 'k7pd', from: 'Ñato & Cía' });
    expect(url).toMatch(/^https:\/\/x\.test\/duelo-laser\/\?sala=k7pd&de=/);
    expect(parseInvite(new URL(url).search)).toEqual({ code: 'k7pd', from: 'Ñato & Cía' });
  });
  it('keeps the local network in development and skips an empty name', () =>
    expect(inviteUrl('http://localhost/?red=local&sala=aaaa&de=Otro', { code: 'bbbb', from: '' })).toBe('http://localhost/?red=local&sala=bbbb'));
  it('accepts the links shared before there were names', () => expect(parseInvite('?sala=K7PD')).toEqual({ code: 'k7pd', from: '' }));
  it('is null without a valid code', () => { for (const q of ['', '?sala=', '?sala=abc', '?sala=ab<d']) expect(parseInvite(q)).toBeNull(); });
  it('cuts long names', () => expect(parseInvite('?sala=aaaa&de=' + 'x'.repeat(50))?.from).toHaveLength(16));
});
