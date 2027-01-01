export const ROOM_CODE = /^[a-z0-9]{4}$/;

/** What an invitation link carries: the room and who is inviting (may be empty). */
export interface Invite { code: string; from: string }

/** Link to a room, for sharing and for the QR. Keeps ?red=local so it works in development. */
export function inviteUrl(page: string, { code, from }: Invite): string {
  const url = new URL(page), red = url.searchParams.get('red');
  url.search = url.hash = '';
  if (red) url.searchParams.set('red', red);
  url.searchParams.set('sala', code);
  if (from) url.searchParams.set('de', from);
  return url.href;
}
/** Null when the address isn't an invitation. */
export function parseInvite(search: string): Invite | null {
  const q = new URLSearchParams(search), code = (q.get('sala') ?? '').trim().toLowerCase();
  return ROOM_CODE.test(code) ? { code, from: (q.get('de') ?? '').trim().slice(0, 16) } : null;
}
