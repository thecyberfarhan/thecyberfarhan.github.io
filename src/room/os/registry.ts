// Every program on the computer. The code is fetched in the background once the room is up (see warm), or when a program is opened.
import type { Os, Win } from './shell';
type Mod = Record<string, (w: Win, os: Os, arg?: string) => unknown>;
export interface App { title: string; short?: string; icon: string; size: [number, number]; min?: [number, number]; many?: boolean; fixed?: boolean; fn: string; load: () => Promise<Mod> }
// asking twice shares one download; a failed one is forgotten, so trying again really tries again
const m = (f: () => Promise<unknown>) => { let p: Promise<Mod> | null = null; return () => (p ??= (f() as Promise<Mod>).catch((e: unknown) => { p = null; throw e; })); };
const explorer = m(() => import('./apps/explorer')), work = m(() => import('./apps/work')), write = m(() => import('./apps/writer')), desk = m(() => import('./apps/accessories')), paint = m(() => import('./apps/paint')), system = m(() => import('./apps/system')), games = m(() => import('./apps/games')), cards = m(() => import('./apps/solitaire')), pin = m(() => import('./apps/pinball')), tools = m(() => import('./apps/tools')), net = m(() => import('./apps/browser')), term = m(() => import('./apps/terminal')), labs = m(() => import('./apps/labs')), admin = m(() => import('./apps/admin'));
const place = (title: string, icon: string, size: [number, number] = [680, 470]): App => ({ title, icon, size, fn: 'explorer', load: explorer });
export const APPS = {
  // folders
  computer: place('My Computer', 'computer'), docs: place('My Documents', 'documents'), pics: place('My Pictures', 'pictures'), projects: place('Projects', 'projects', [720, 520]), writeups: place('Writeups', 'writeups', [760, 520]), certs: place('Certificates', 'certs', [660, 440]), games: place('Games', 'games', [600, 440]), hacker: place('Hacker Tools', 'hacker', [600, 440]), farhan: place("Farhan's Documents", 'folder'), admin: place('Admin Tools', 'shield', [560, 400]), bin: place('Recycle Bin', 'binfull', [620, 430]), files: { ...place('Explorer', 'folder'), many: true },
  // the portfolio
  welcome: { title: 'Welcome to Meadow', icon: 'meadow', size: [500, 0], fixed: true, fn: 'welcome', load: work }, resume: { title: 'Résumé - Writer', short: 'Résumé', icon: 'resume', size: [740, 590], min: [320, 300], fn: 'resume', load: write }, reader: { title: 'Writer', icon: 'wri', size: [740, 590], min: [320, 300], many: true, fn: 'reader', load: write }, writer: { title: 'Document - Writer', short: 'Writer', icon: 'wri', size: [700, 520], min: [320, 300], many: true, fn: 'blank', load: write }, cert: { title: 'Certificate', icon: 'certs', size: [520, 440], many: true, fn: 'cert', load: work }, contact: { title: 'New Message', short: 'Contact', icon: 'contact', size: [560, 460], fn: 'contact', load: work }, help: { title: 'Help and Support', icon: 'help', size: [680, 500], fn: 'help', load: work },
  // accessories
  notepad: { title: 'Untitled - Notepad', short: 'Notepad', icon: 'notepad', size: [520, 380], many: true, fn: 'notepad', load: desk }, calc: { title: 'Calculator', icon: 'calc', size: [262, 0], fixed: true, fn: 'calc', load: desk }, clock: { title: 'Date and Time', icon: 'history', size: [420, 0], fixed: true, fn: 'clock', load: desk }, media: { title: 'Media Player', icon: 'media', size: [500, 400], min: [360, 300], fn: 'media', load: desk }, paint: { title: 'Untitled - Paint', short: 'Paint', icon: 'paint', size: [700, 520], min: [380, 320], many: true, fn: 'paint', load: paint }, cmd: { title: 'Command Prompt', icon: 'cmd', size: [620, 390], many: true, fn: 'terminal', load: term },
  // games
  mines: { title: 'Mines', icon: 'mines', size: [200, 0], fixed: true, fn: 'mines', load: games }, worm: { title: 'Worm', icon: 'worm', size: [420, 500], min: [280, 340], fn: 'worm', load: games }, lock: { title: 'Pin and Tumbler', icon: 'lock', size: [560, 450], min: [320, 320], fn: 'lock', load: games }, cards: { title: 'Solitaire', icon: 'cards', size: [640, 500], min: [330, 340], fn: 'solitaire', load: cards }, pinball: { title: 'Pinball', icon: 'pinball', size: [520, 600], min: [300, 380], fn: 'pinball', load: pin },
  // system
  control: { title: 'Control Panel', icon: 'control', size: [640, 420], fn: 'explorer', load: explorer }, display: { title: 'Display Properties', icon: 'display', size: [410, 0], fixed: true, fn: 'display', load: system }, sounds: { title: 'Sounds', icon: 'sound', size: [360, 0], fixed: true, fn: 'sounds', load: system }, access: { title: 'Accessibility Options', icon: 'user', size: [380, 0], fixed: true, fn: 'access', load: system }, sysinfo: { title: 'System Properties', icon: 'computer', size: [410, 0], fixed: true, fn: 'sysinfo', load: system }, taskmgr: { title: 'Task Manager', icon: 'taskmgr', size: [420, 440], min: [300, 300], fn: 'taskmgr', load: system }, run: { title: 'Run', icon: 'run', size: [350, 0], fixed: true, fn: 'run', load: system }, search: { title: 'Search', icon: 'search', size: [600, 420], fn: 'search', load: system }, found: { title: 'Room Checklist', icon: 'room', size: [420, 440], fn: 'found', load: system },
  // only for the Administrator
  remote: { title: 'Room Remote', icon: 'room', size: [380, 0], fixed: true, fn: 'remote', load: admin }, secure: { title: 'Security Centre', icon: 'shield', size: [600, 480], min: [330, 320], fn: 'secure', load: admin },
  // hacker tools and labs
  labs: { title: 'Hacking Labs', icon: 'labs', size: [660, 500], min: [330, 300], fn: 'labs', load: labs }, web: { title: 'Compass', icon: 'web', size: [720, 520], min: [330, 280], fn: 'browser', load: net }, request: { title: 'Request Desk', icon: 'request', size: [720, 500], min: [330, 320], fn: 'request', load: tools }, codec: { title: 'Codec', icon: 'codec', size: [520, 440], min: [320, 320], fn: 'codec', load: tools }, hash: { title: 'Hash Lab', icon: 'hash', size: [520, 430], min: [320, 320], fn: 'hash', load: tools }, token: { title: 'Token Viewer', icon: 'token', size: [600, 500], min: [330, 340], fn: 'token', load: tools }, scan: { title: 'Port Scanner', icon: 'scan', size: [560, 420], min: [320, 300], fn: 'scan', load: tools }, flaw: { title: 'Spot the Flaw', icon: 'flaw', size: [640, 480], min: [330, 320], fn: 'flaw', load: tools },
} satisfies Record<string, App>;
export type AppId = keyof typeof APPS;
// fetch every program while nothing else is going on: what people open first in one go, then the rest. On a slow line the
// waiting is nearly all round trips, so asking for several at once is what makes the difference
let warmed = false; export async function warm() {
  if (warmed) return; warmed = true; const lean = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData; const idle = () => new Promise<void>((r) => { if ('requestIdleCallback' in window) requestIdleCallback(() => r(), { timeout: 900 }); else setTimeout(r, 120); });
  for (const L of lean ? [[work, explorer, write]] : [[work, explorer, write, labs, net, desk], [system, tools, term, games, cards], [pin, paint, admin]]) { await idle(); await Promise.allSettled(L.map((f) => f())); /* one that failed is fetched again when somebody opens it */ }
}
// programs a guest is told about but not let into, and ones that make no sense without a document
export const ADMIN: AppId[] = ['admin', 'remote', 'secure']; export const HIDDEN: AppId[] = ['reader', 'cert', 'files', ...ADMIN];
export const GROUPS: [string, string, AppId[]][] = [
  ["Farhan's Documents", 'folder', ['resume', 'projects', 'writeups', 'certs', 'contact']],
  ['Hacker Tools', 'hacker', ['request', 'codec', 'hash', 'token', 'scan', 'cmd', 'flaw']],
  ['Games', 'games', ['mines', 'cards', 'pinball', 'worm', 'lock']],
  ['Accessories', 'folder', ['paint', 'writer', 'notepad', 'calc', 'media', 'cmd', 'clock']],
  ['System Tools', 'system', ['control', 'display', 'sounds', 'access', 'taskmgr', 'sysinfo', 'found', 'bin']],
];
