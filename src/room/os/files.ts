// The visitor's own files (text from Notepad, pictures from Paint). They are kept in this browser only.
import { store } from '../ui';
export interface File_ { name: string; kind: 'txt' | 'png' | 'doc'; data: string; when: number }
const read = (k: string): File_[] => { try { return JSON.parse(store.get(k) ?? '[]') as File_[]; } catch { return []; } };
const subs = new Set<() => void>(); const write = (k: string, v: File_[]) => { store.set(k, JSON.stringify(v)); subs.forEach((f) => f()); };
export const files = {
  list: () => read('files'), bin: () => read('bin'), on(f: () => void) { subs.add(f); return () => { subs.delete(f); }; }, get: (n: string) => read('files').find((x) => x.name === n),
  save(f: Omit<File_, 'when'>) { write('files', [...read('files').filter((x) => x.name !== f.name), { ...f, when: Date.now() }]); },
  remove(n: string) { const f = files.get(n); if (!f) return; write('files', read('files').filter((x) => x.name !== n)); write('bin', [...read('bin'), f]); },
  // out of the bin again. If there is a newer file with that name, both are kept
  restore(i: number) { const B = read('bin'), f = B[i]; if (!f) return; const F = read('files'); let name = f.name; for (let k = 2; F.some((x) => x.name === name); k++) name = f.name.replace(/(\.\w+)?$/, (e) => ` (${k})${e}`); write('files', [...F, { ...f, name }]); write('bin', B.filter((_, k) => k !== i)); return name; },
  empty() { write('bin', []); },
  rename(a: string, b: string) { write('files', read('files').map((x) => (x.name === a ? { ...x, name: b } : x))); },
};
export const clean = (n: string, ext: string) => { const s = n.replace(/[\\/:*?"<>|]/g, '').trim().slice(0, 60) || 'Untitled'; return s.toLowerCase().endsWith('.' + ext) ? s : `${s}.${ext}`; };
