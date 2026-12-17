// OpenGame: pause, mute and the listeners leaderboards (one for all shows, one per episode). Nothing here may block or break the game.
import { og } from '@opengamehq/sdk';
let started: Promise<unknown> = Promise.resolve();
try { started = Promise.resolve(og.init()).catch(() => null); } catch { /* no host */ }
type Hooks = { pause(p: boolean): void; mute(m: boolean): void };
let hooks: Hooks | null = null;
export function bind(h: Hooks) { hooks = h; }
try { og.onPause((p: boolean) => hooks?.pause(p)); } catch { /* no host */ }
try { og.audio.onHostMute((m: boolean) => hooks?.mute(m)); } catch { /* no host */ }
export function ready() { try { og.ready(); } catch { /* no host */ } }
export function track(name: string, props: Record<string, string | number>) { try { og.track(name, props); } catch { /* never matters */ } }
type Entry = { name: string; score: number; me: boolean };
async function post(key: string, listeners: number, meta: Record<string, unknown>): Promise<Entry[] | null> {
  try {
    const a = await og.leaderboard(key).submit(listeners, meta as any);
    if (!a.ok) return null;
    const top = await og.leaderboard(key).top({ limit: 5 });
    return top.ok ? top.value.entries.map((e: { name: string | null; score: number; isMe?: boolean }) => ({ name: e.name ?? 'Guest', score: e.score, me: !!e.isMe })) : null;
  } catch { return null; }
}
/** round F (u17): every show goes to the episode's own board (listeners_ep1 / listeners_ep2) and to the all-shows board (listeners); the paper shows
 *  the episode's top five, or the all-shows board when the episode's is not there. Never required: no host, no capability or any error is null */
export async function submitListeners(listeners: number, meta: { ending: string; clean: number; level?: string }) {
  try {
    await started;
    if (!og.capabilities?.includes?.('leaderboards')) return null;
    const level = meta.level || 'ep2', m = { level, ending: meta.ending || 'clean', clean: meta.clean };
    const [ep, all] = await Promise.all([post(('listeners_' + level).replace(/-/g, '_'), listeners, m), post('listeners', listeners, m)]);
    return ep && ep.length ? ep : all;
  } catch { return null; }
}
