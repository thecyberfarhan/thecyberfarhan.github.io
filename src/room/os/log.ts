// What happened on this computer since the page was opened. Only kept for this visit.
export type Level = 'info' | 'warn' | 'error'; export interface Entry { at: number; level: Level; source: string; text: string; more?: string }
export const log: { system: Entry[]; programs: Entry[] } = { system: [], programs: [] }; const subs = new Set<() => void>();
export const onLog = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export function note(where: 'system' | 'programs', level: Level, source: string, text: string, more?: string) { const L = log[where]; L.push({ at: Date.now(), level, source, text, more }); if (L.length > 120) L.shift(); subs.forEach((f) => f()); }
