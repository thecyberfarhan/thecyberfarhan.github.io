// System Restore: back to how the computer and the room were on the first visit, or only the settings.
import { h, store, wipe } from '../../ui';
import { sfx } from '../../audio';
import { icon } from '../icons';
import { btn, radios, statusbar } from '../kit';
import { files } from '../files';
import type { Os, Win } from '../shell';

const some = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`;
export function restore(w: Win, os: Os) {
  let kind: 'settings' | 'all' = 'settings';
  const solved = () => Object.keys(JSON.parse(store.get('labs') ?? '{}') as object).length, found = () => os.found.list.filter((x) => x[2]).length;
  const lists = {
    settings: () => ({ go: ['Colours, wallpaper, screensaver and text size', 'Sound, volume and the tape in the radio', 'Time of day, lamp and light colours in the room', 'Where the desktop icons stand, the Start menu lists, the size of the screen', 'Reduced motion, if you turned it on here'], stay: ['Your files, the Recycle Bin, lab progress, scores and everything you found'] }),
    all: () => ({ go: ['Every setting', `Your files: ${some(files.list().length, 'file')}, and ${some(files.bin().length, 'file')} in the Recycle Bin`, `Lab progress and hints: ${some(solved(), 'lab')} solved`, 'Scores, games in progress and the Administrator\'s log-on', `The list of things you found in the room: ${found()} so far`], stay: ['Nothing. This cannot be undone.'] }),
  };
  const page = (title: string, ...k: (Node | null)[]) => w.body.replaceChildren(h('div.wz', null, h('div.wz-s', { 'aria-hidden': 'true' }, icon('restore', 48)), h('div.wz-b', null, h('h2', null, title), ...k.filter(Boolean) as Node[])));
  const first = () => { page('Welcome to System Restore', h('p', null, 'If you changed something and want the old computer back, start here. The files that came with this computer cannot be lost, so the worst case is always fixable.'), radios('Restore', [['settings', 'Settings only'], ['all', 'Everything, like the first time you came in']], kind, (v) => { kind = v as typeof kind; }), h('p.dim', null, 'Threw a file away by mistake? It is still in the Recycle Bin: ', h('button.lnk', { type: 'button', onclick: () => void os.open('bin') }, 'open it'), '.'));
    w.body.append(h('div.mrow.right.wz-r', null, btn('Next >', second, 'def'), btn('Cancel', () => void w.close())), statusbar('Nothing changes until you confirm')); w.body.querySelector<HTMLElement>('input:checked')?.focus({ preventScroll: true }); };
  const second = () => { const L = lists[kind](); page(kind === 'all' ? 'Remove everything?' : 'Reset the settings?', h('p', null, 'This will be removed:'), h('ul.wz-l', null, L.go.map((t) => h('li', null, t))), h('p', null, 'This will stay:'), h('ul.wz-l.ok', null, L.stay.map((t) => h('li', null, t))), h('p.dim', null, 'Meadow then restarts by itself.'));
    const yes = btn(kind === 'all' ? 'Remove everything' : 'Reset settings', () => { void run(); }), no = btn('Cancel', () => void w.close(), 'def'); w.body.append(h('div.mrow.right.wz-r', null, btn('< Back', first), yes, no), statusbar(kind === 'all' ? 'This cannot be undone' : 'Your files are safe')); no.focus({ preventScroll: true }); sfx(kind === 'all' ? 'warn' : 'ding'); };
  const run = async () => {
    const s = h('div.logon.going', null, h('div.lo-top'), h('div.lo-main', null, h('p.wel.sm2', null, 'Restoring...')), h('div.lo-bot')); os.root.append(s); sfx('logoff'); await new Promise((r) => setTimeout(r, 1100)); wipe(kind); location.replace(kind === 'all' ? '/room/' : '/room/?open=desktop');
  };
  first();
}
