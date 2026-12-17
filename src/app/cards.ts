// SPEC section 11.5: tool card presentation. Pure; the caller supplies time and visibility.
import { TOOLS, type Tool } from '../game/types';

export const PRESENT_MS = 1000;
export const REARM_GONE_MS = 500;

interface CardState { since: number | null; goneSince: number | null; evaluated: boolean }

export class CardPresenter {
  private s = new Map<Tool, CardState>(TOOLS.map((t) => [t, { since: null, goneSince: null, evaluated: false }]));

  /**
   * @param armed true while the round is playing and the tool lock is present and unsolved
   * @returns tools presented this frame (each presentation is evaluated once)
   */
  update(now: number, visible: (t: Tool) => boolean, armed: boolean): Tool[] {
    const out: Tool[] = [];
    for (const t of TOOLS) {
      const s = this.s.get(t)!;
      if (visible(t)) {
        s.goneSince = null;
        if (s.since === null || !armed) s.since = now;
        if (armed && !s.evaluated && now - s.since >= PRESENT_MS) { s.evaluated = true; out.push(t); }
      } else {
        s.since = null;
        if (s.goneSince === null) s.goneSince = now;
        if (now - s.goneSince >= REARM_GONE_MS) s.evaluated = false;
      }
    }
    return out;
  }

  /** Is the card currently counting toward a presentation? (for the "hold steady" hint) */
  pending(now: number, armed: boolean): Tool | null {
    if (!armed) return null;
    for (const t of TOOLS) {
      const s = this.s.get(t)!;
      if (s.since !== null && !s.evaluated && now - s.since < PRESENT_MS) return t;
    }
    return null;
  }
}
