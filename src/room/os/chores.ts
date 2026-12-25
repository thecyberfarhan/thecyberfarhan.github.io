// Scheduled tasks: small things the computer does by itself while it is on. They are kept in this browser.
import { store } from '../ui';
import { sfx } from '../audio';
import { APPS, type AppId } from './registry';
import type { Os } from './shell';
export interface Chore { id: number; what: 'remind' | 'open'; arg: string; every: number; next: number; on: boolean; last?: number }
const subs = new Set<() => void>(), read = (): Chore[] => { try { return JSON.parse(store.get('set-tasks') ?? '[]') as Chore[]; } catch { return []; } }, write = (L: Chore[]) => { store.set('set-tasks', JSON.stringify(L)); subs.forEach((f) => f()); };
export const chores = {
  all: read, on(f: () => void) { subs.add(f); return () => { subs.delete(f); }; },
  add(c: Omit<Chore, 'id' | 'on'>) { write([...read(), { ...c, id: Date.now(), on: true }].slice(-20)); }, drop(id: number) { write(read().filter((x) => x.id !== id)); }, set(id: number, p: Partial<Chore>) { write(read().map((x) => (x.id === id ? { ...x, ...p } : x))); },
  run(os: Os, c: Chore) { if (c.what === 'open') { if (c.arg in APPS) os.open(c.arg as AppId); } else { sfx('ding'); os.notify('Reminder', c.arg); } },
};
export function watchChores(os: Os, busy: () => boolean) {
  // what was due while nobody was here is not made up for: it simply waits for its next turn
  write(read().map((c) => (c.next < Date.now() ? { ...c, next: Date.now() + c.every * 60000, on: c.every > 0 && c.on } : c)));
  setInterval(() => { if (busy()) return; const now = Date.now(), due = read().filter((c) => c.on && c.next <= now); if (!due.length) return; write(read().map((c) => (due.some((d) => d.id === c.id) ? { ...c, last: now, next: now + c.every * 60000, on: c.every > 0 } : c))); due.forEach((c) => chores.run(os, c)); }, 5000);
}
