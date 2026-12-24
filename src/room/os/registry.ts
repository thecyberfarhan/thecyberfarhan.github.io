// Every FarhanOS window. The code of a window is only fetched the first time it is opened.
import type { Os, Win } from './shell';
type Mod = Record<string, (w: Win, os: Os, arg?: string) => unknown>;
export interface App { title: string; short?: string; icon: string; size: [number, number]; many?: boolean; fn: string; load: () => Promise<Mod> }
const pages = () => import('./apps/pages') as unknown as Promise<Mod>, extras = () => import('./apps/extras') as unknown as Promise<Mod>, games = () => import('./apps/games') as unknown as Promise<Mod>, term = () => import('./apps/terminal') as unknown as Promise<Mod>;
export const APPS = {
  about: { title: 'Start here', icon: 'start', size: [600, 430], fn: 'about', load: pages },
  resume: { title: 'Résumé', icon: 'resume', size: [720, 600], fn: 'resume', load: pages },
  projects: { title: 'Projects', icon: 'projects', size: [800, 560], fn: 'projects', load: pages },
  writeups: { title: 'Writeups', icon: 'writeups', size: [800, 570], fn: 'writeups', load: pages },
  reader: { title: 'Reader', icon: 'file', size: [760, 610], many: true, fn: 'reader', load: pages },
  certs: { title: 'Certificates', icon: 'certs', size: [640, 480], fn: 'certs', load: pages },
  contact: { title: 'Contact', icon: 'contact', size: [580, 480], fn: 'contact', load: pages },
  method: { title: 'How I test', icon: 'method', size: [620, 480], fn: 'method', load: pages },
  ai: { title: 'AI workbench', icon: 'ai', size: [560, 420], fn: 'ai', load: pages },
  terminal: { title: 'Terminal', icon: 'terminal', size: [660, 430], fn: 'terminal', load: term },
  flaw: { title: 'Find the flaw', icon: 'flaw', size: [700, 540], fn: 'flaw', load: games },
  lock: { title: 'Pin & tumbler', icon: 'lock', size: [600, 480], fn: 'lock', load: games },
  honey: { title: 'Honeypots', icon: 'honey', size: [440, 560], fn: 'honey', load: games },
  worm: { title: 'Worm', icon: 'worm', size: [500, 560], fn: 'worm', load: games },
  tape: { title: 'Tape deck', icon: 'tape', size: [420, 330], fn: 'tape', load: extras },
  notes: { title: 'Notes', icon: 'notes', size: [460, 380], fn: 'notes', load: extras },
  found: { title: 'Recon log', icon: 'found', size: [460, 500], fn: 'found', load: extras },
  settings: { title: 'Settings', icon: 'settings', size: [460, 460], fn: 'settings', load: extras },
  trash: { title: 'Trash', icon: 'trash', size: [520, 380], fn: 'trash', load: extras },
} satisfies Record<string, App>;
export type AppId = keyof typeof APPS;
