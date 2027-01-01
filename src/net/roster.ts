import type { Peer, PlayerState } from './room';

type Shared = Partial<PlayerState>;

/**
 * Who is in the room and the last state each one sent. Presence says who is there;
 * the state arrives in numbered messages, so a repeated or late one changes nothing.
 */
export class Roster {
  private members = new Map<string, Shared>();
  private states = new Map<string, { v: number; state: Shared }>();

  /** Replaces the list of people present. Returns the ids that just arrived. */
  setMembers(list: readonly Peer[]): string[] {
    const now = new Map(list.map(p => [p.id, p.state]));
    for (const id of this.members.keys()) if (!now.has(id)) this.states.delete(id);
    const fresh = [...now.keys()].filter(id => !this.members.has(id));
    this.members = now;
    return fresh;
  }
  /** Returns whether it was news about someone present. Someone not seen yet is remembered for later. */
  setState(id: string, v: number, state: Shared): boolean {
    const old = this.states.get(id);
    if (old && v <= old.v) return false;
    this.states.set(id, { v, state });
    return this.members.has(id);
  }
  peers(): Peer[] {
    return [...this.members].map(([id, hello]) => ({ id, state: { ...hello, ...this.states.get(id)?.state } }));
  }
}
