// The ways into each lab, which of them the visitor has used, and the doors that lead nowhere.
import { store } from '../../ui';
import { flagOf, history, LABS, progress, readCookies, type Exchange, type LabId } from './net';
import { readJwt } from './bytes';
import { landed, OLD } from './sites';

export interface Way { id: string; t: string; how: string }
export const WAYS: Record<LabId, Way[]> = {
  parcel: [{ id: 'page', t: 'Change the number in the address', how: '/parcel?id=2040 opens the parcel of somebody else.' }, { id: 'label', t: 'Print somebody else\'s label', how: 'Every parcel page links to a label. /label/2040 has the same hole, and the note is on it. When one page forgets a check, look at its neighbours.' }, { id: 'search', t: 'Read what the search hides', how: 'Find a parcel says that some results are hidden. They are in the page all the same: search for Mill Lane and open View > Source. Hiding is the job of the server, not of the page.' }],
  library: [{ id: 'cookie', t: 'Change the role in the cookie', how: 'The cookie role=visitor becomes role=staff.' }, { id: 'address', t: 'Put the role in the address', how: 'The source of the closed staff desk mentions old terminals that send ?role= instead of a cookie. /staff-desk/?role=staff opens it.' }, { id: 'shelf', t: 'Ask the catalogue for everything', how: 'A search in the catalogue adds show=public to the address. With show=all it also lists what the staff keeps to itself.' }],
  bakery: [{ id: 'comment', t: 'Comment out the password', how: 'mira\' -- ends the name early and turns the rest of the query into a comment.' }, { id: 'or', t: 'Make the query say yes', how: '\' OR 1=1 -- is true for every row, and the first row is the manager.' }, { id: 'search', t: 'Steal the password through the bread', how: 'The search on the front page has the same hole. \' UNION SELECT name, password FROM staff -- prints every password under the prices, and then the normal login works.' }],
  badge: [{ id: 'none', t: 'A badge without a signature', how: 'With alg set to none, nothing is checked.' }, { id: 'key', t: 'Sign it with the real key', how: 'A scan of badge.lab finds port 9100, the settings page of the printer. The signing key is on it, so a crew badge can be signed like a real one.' }, { id: 'form', t: 'Ask the printer nicely', how: 'The source of the front page says that the field tier was left out. Send it yourself from Request Desk, name=Me&tier=crew, and the station prints and signs a crew badge.' }],
  guestbook: [{ id: 'handler', t: 'A picture that fails to load', how: 'onerror, or another event, runs code without any script tag.' }, { id: 'tag', t: 'A script tag the filter misses', how: 'The filter removes <script> once, in small letters. <SCRIPT> gets past it, and so does <scr<script>ipt>.' }, { id: 'book', t: 'Let Ines write it down herself', how: 'No server of your own is needed. fetch(\'/sign\', {method: \'POST\', body: \'message=\' + document.cookie}) makes her sign the guest book with her own cookie.' }],
  studio: [{ id: 'hash', t: 'Crack the hash from the backup', how: 'users.txt has a fast, unsalted hash of a common word.' }, { id: 'session', t: 'Use a login that never ended', how: 'session.log holds a cookie that still works. Add it for studio.lab in Tools > Cookies, and the admin page opens without a password.' }, { id: 'guess', t: 'Just guess', how: 'The login never slows down or locks, and the password is one common word. Trying a short list is enough.' }],
};
export const DEAD: Record<LabId, string> = {
  parcel: 'The PIN page for drivers. It was switched off, and no number opens it.', library: 'The old catalogue. The strange text is Base64, and it is about soup. The open port 22 leads nowhere either.', bakery: 'Tom\'s login works, and so does his code. But it opens the old safe, with half a croissant in it.',
  badge: 'The captain\'s log. It is ROT13, and it says when lunch is. A captain\'s badge does not open the door either.', guestbook: 'The front desk and its forgotten password. The name field is a dead end too: that one is printed correctly.', studio: 'users.old. The hash of Ida cracks quickly, but her account is closed.',
};
const HOST: Record<LabId, string> = { parcel: 'parcels.lab', library: 'library.lab', bakery: 'bakery.lab', badge: 'badge.lab', guestbook: 'guestbook.lab', studio: 'studio.lab' };
const jar = (e: Exchange) => readCookies(e.reqHeaders.find(([k]) => k === 'Cookie')?.[1] ?? '');
export const wayOfEntry = (html: string) => (/['"`/]sign\b/.test(html) ? 'book' : /<\s*script/i.test(html) ? 'tag' : 'handler');
// reads the requests of this visit and says how the flag was reached
export function used(l: LabId, H: Exchange[] = history): string[] {
  if (l === 'guestbook') return [...new Set(landed.map(wayOfEntry))];
  const L = H.filter((e) => e.host.split(':')[0] === HOST[l]), out = new Set<string>(), f = flagOf(l);
  L.forEach((e, i) => {
    if (!e.res.body.includes(f)) return; const before = L.slice(0, i);
    if (l === 'parcel') out.add(e.path.startsWith('/label') ? 'label' : e.path.startsWith('/find') ? 'search' : 'page');
    if (l === 'library') out.add(e.path.startsWith('/catalogue') ? 'shelf' : /[?&]role=/.test(e.path) ? 'address' : 'cookie');
    if (l === 'bakery') { const u = new URLSearchParams([...before].reverse().find((x) => x.method === 'POST' && x.path === '/login' && x.res.status === 302)?.body ?? ''), t = `${u.get('user') ?? ''} ${u.get('pass') ?? ''}`; out.add(!/['"]/.test(t) ? 'search' : /\bor\b|\|\||\bunion\b/i.test(t) ? 'or' : 'comment'); }
    if (l === 'badge') { const c = jar(e).badge ?? '', own = before.some((x) => x.res.headers.some(([k, v]) => k === 'Set-Cookie' && v.includes(c))); out.add(String(readJwt(c)?.head.alg).toLowerCase() === 'none' ? 'none' : own ? 'form' : 'key'); }
    if (l === 'studio') out.add(jar(e).studio === OLD ? 'session' : before.some((x) => /users\.txt/.test(x.path) && x.res.status === 200) ? 'hash' : 'guess');
  }); return [...out];
}
export const ways = { of: (l: LabId): string[] => { try { return JSON.parse(store.get('ways-' + l) ?? '[]') as string[]; } catch { return []; } }, note(l: LabId) { store.set('ways-' + l, JSON.stringify([...new Set([...ways.of(l), ...used(l)])])); } };
let on = false; export function watchWays() { if (on) return; on = true; progress.on.add((l, fresh) => { if (l) ways.note(l); else if (!fresh) LABS.forEach((x) => store.set('ways-' + x, '[]')); }); }
