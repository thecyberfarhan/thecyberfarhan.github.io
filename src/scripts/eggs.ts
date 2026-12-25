// Site-wide Easter eggs. Cheap to load: Scout itself is only imported when an egg fires.

// for anyone who opens the developer console
console.log(
  '%cHey, you opened the console.%c\nGood instinct. There is a flag hidden on this site, and real recon starts with the files nobody reads. Try /robots.txt.',
  'font: 600 16px Georgia, serif; color: #9e1b2c;',
  'font: 13px system-ui; color: #3b3f47;',
);
console.log('%cP.S. This site had a previous life. Type "old" anywhere on the page (not in a box) and ask Scout about it.', 'font: 12px system-ui; color: #8d96a0;');
console.log('%cP.P.S. It also has two siblings. Type "room" or "plain" to meet them.', 'font: 12px system-ui; color: #8d96a0;');

// ↑ ↑ ↓ ↓ ← → ← → B A
const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
let k = 0;
addEventListener('keydown', (e) => {
  const t = e.target;
  if (t instanceof Element && t.closest('input, textarea, [contenteditable]')) return;
  k = e.key.toLowerCase() === KONAMI[k].toLowerCase() ? k + 1 : e.key === KONAMI[0] ? 1 : 0;
  if (k < KONAMI.length) return;
  k = 0;
  Promise.all([import('./scout'), import('./lines')]).then(([{ say }, { line }]) => say(line('konami'), {
    state: 'excited', gesture: 'spin', ms: 7000,
    actions: [{ label: 'Take me there', onClick: () => { location.href = '/lab/'; } }],
  }));
});

// type one of these words anywhere outside a text box and Scout says where the other versions of the site live
const WORDS: [RegExp, () => void][] = [
  [/(old|retro)$/, () => oldSecret()],
  [/room$/, () => tell('There is a door behind this page. It leads to his desk, and the computer on it is switched on.', '/room/', 'Open the door')],
  [/(plain|minimal|cat)$/, () => tell('You prefer it without the paint? The same site also exists as plain text, more or less.', '/minimal/', 'Show me the source')],
];
const tell = (text: string, to: string, label: string) => import('./scout').then(({ say }) => say(text, { state: 'suspicious', gesture: 'nod', ms: 8000, priority: true, actions: [{ label, onClick: () => { location.href = to; } }] }));
let typed = '';
addEventListener('keydown', (e) => {
  const t = e.target;
  if (t instanceof Element && t.closest('input, textarea, [contenteditable]')) return;
  if (e.key.length !== 1) return;
  typed = (typed + e.key.toLowerCase()).slice(-7);
  const hit = WORDS.find(([w]) => w.test(typed));
  if (!hit) return;
  typed = '';
  hit[1]();
});

export function oldSecret() {
  const lines = [
    'Nostalgic? The old version of this site still lives at /old. Same guy, more matrix rain.',
    'You found the time machine. The previous design is parked at /old. Do not tell the new one I told you.',
    'Every site has a past. This one kept it at /old, with the three.js and everything.',
  ];
  import('./scout').then(({ say }) => say(lines[Math.floor(Math.random() * lines.length)], {
    state: 'suspicious', gesture: 'nod', ms: 8000, priority: true,
    actions: [{ label: 'Take me there', onClick: () => { location.href = '/old/'; } }],
  }));
}
