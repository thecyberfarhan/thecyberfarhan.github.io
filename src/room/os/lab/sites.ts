// The sites on the lab network. All made up for this page. Six of them have a hole on purpose; the comments say where.
import { addHost, byName, cookies, esc, flagOf, go, hosts, page, plain, secret, type Req, type Res } from './net';
import { digest, hmac256, jwt, readJwt, b64, utf8 } from './bytes';
import { select, SqlError, type Row } from './sql';

const doc = (title: string, nav: [string, string][], body: string, foot = '') => `<!doctype html>
<html lang="en">
<head>
  <title>${title}</title>
  <link rel="stylesheet" href="/style.css">
</head>
<body>
<header>
  <h1>${title}</h1>
  <nav>${nav.map(([t, u]) => `<a href="${u}">${t}</a>`).join(' ')}</nav>
</header>
<main>
${body.trim()}
</main>
<footer>${foot}</footer>
</body>
</html>`;
const lost = (nav: (body: string) => string) => page(nav('<h2>Page not found</h2>\n<p>There is nothing at this address.</p>'), 404);
export const notice = new Set<(title: string, text: string, url: string) => void>();
const sess = new Map<string, string>(), sid = (who: string) => { const s = secret('sid-' + who + sess.size + Date.now(), 16); sess.set(s, who); return s; };

// ---------------------------------------------------------------- 1. parcels.lab: any signed-in visitor can open any parcel
const PARCELS: Record<string, [string, string, string, string, string]> = {
  1987: ['Sam Porter', 'Books, 2 kg', '14 Canal Road', 'Delivered', 'Leave with the shop downstairs.'], 2037: ['Omar T.', 'Poster tube', '3 Hill Street', 'On the way', 'Please do not bend.'], 2038: ['Priya S.', 'Cat tree', '51 Station Road', 'On the way', 'Ring twice. The dog is friendly. The cat is not.'], 2039: ['Mr. Adeyemi', 'Teapot', '8 Garden Lane', 'Waiting', 'Behind the blue bin, please.'],
  2040: ['Nadia V.', 'Camera', '22 Mill Lane', 'Waiting', ''], 2041: ['Sam Porter', 'Garden lamp', '14 Canal Road', 'On the way', 'I am home after five.'], 2042: ['Jonas K.', 'Telescope', '9 North Street', 'Packed', 'It is a birthday present. Do not tell Lena.'], 2043: ['Lena K.', 'Telescope', '9 North Street', 'Packed', 'It is a birthday present. Do not tell Jonas.'],
};
const parcels = (b: string) => doc('Parcel Post', [['My parcels', '/'], ['Help', '/help']], b, 'Parcel Post. Signed in as Sam Porter.');
addHost({ name: 'parcels.lab', ip: '10.7.0.11', about: 'Track what you ordered', lab: 'parcel', ports: [{ n: 80, service: 'http', banner: 'parcel-web 2.1' }], handle(r) {
  const set: [string, string][] = r.cookies.sid ? [] : [['Set-Cookie', `sid=${secret('sam', 16)}; HttpOnly`]];
  if (r.path === '/') return page(parcels(`<h2>Hello Sam, you have 2 parcels</h2>\n<table>\n<tr><th>Number</th><th>What</th><th>Status</th><th></th></tr>\n${['2041', '1987'].map((n) => `<tr><td>${n}</td><td>${PARCELS[n][1]}</td><td>${PARCELS[n][3]}</td><td><a href="/parcel?id=${n}">Track</a></td></tr>`).join('\n')}\n</table>\n<p>Parcels are numbered in the order they reach us.</p>`), 200, set);
  if (r.path === '/help') return page(parcels('<h2>Help</h2>\n<p>Every parcel has a page with its address and the note you left for the driver. Only you can see yours. We are fairly sure.</p>'), 200, set);
  if (r.path === '/parcel') { const id = (r.query.get('id') ?? '').trim(), p = PARCELS[id]; if (!p) return page(parcels(`<h2>No parcel ${esc(id || 'without a number')}</h2>\n<p>We have never seen that number.</p>`), 404, set); // the hole: nothing here asks whose parcel this is
    return page(parcels(`<h2>Parcel ${id}</h2>\n<table class="kv">\n<tr><th>For</th><td>${p[0]}</td></tr>\n<tr><th>What</th><td>${p[1]}</td></tr>\n<tr><th>Address</th><td>${p[2]}</td></tr>\n<tr><th>Status</th><td>${p[3]}</td></tr>\n<tr><th>Note for the driver</th><td>${id === '2040' ? `I am away this week. Put it inside, the door code is ${flagOf('parcel')}` : p[4]}</td></tr>\n</table>\n<p><a href="/">Back to my parcels</a></p>`), 200, set); }
  return lost(parcels);
} });

// ---------------------------------------------------------------- 2. library.lab: robots.txt names a page, and a cookie decides who is staff
const BOOKS = [['The Lighthouse That Moved', 'A. Brandt', 'In'], ['Soup for Beginners', 'M. Okoro', 'Out'], ['A Short History of Doors', 'L. Haidari', 'In'], ['Knots and Why They Hold', 'P. Lind', 'In'], ['Night Trains of the North', 'S. Varga', 'Out'], ['The Honest Locksmith', 'D. Rao', 'In'], ['Beekeeping on a Balcony', 'R. Silva', 'In'], ['Letters Nobody Sent', 'E. Moreau', 'Out']];
const library = (b: string) => doc('Town Library', [['Home', '/'], ['Catalogue', '/catalogue'], ['Visit us', '/visit']], b, 'Town Library, since 1911. Please speak softly.');
addHost({ name: 'library.lab', ip: '10.7.0.12', about: 'Books, quiet, opening hours', lab: 'library', ports: [{ n: 80, service: 'http', banner: 'shelfware 4' }, { n: 22, service: 'ssh', banner: 'OpenSSH 9' }], handle(r) {
  const role = r.cookies.role ?? 'visitor', set: [string, string][] = r.cookies.role ? [] : [['Set-Cookie', 'role=visitor']];
  if (r.path === '/') return page(library('<h2>Good morning</h2>\n<p>We are open from nine to six. The reading room has new chairs, and the old chairs have new owners.</p>\n<h3>New on the shelf</h3>\n<ul>\n<li>The Honest Locksmith</li>\n<li>Beekeeping on a Balcony</li>\n</ul>\n<!-- search engines: we keep our wishes in robots.txt, like everyone -->'), 200, set);
  if (r.path === '/visit') return page(library('<h2>Visit us</h2>\n<p>1 Library Square, next to the fountain. The staff entrance is at the back and is not for you.</p>'), 200, set);
  if (r.path === '/robots.txt') return plain('User-agent: *\nDisallow: /staff-desk/\n# not linked from anywhere, so nobody will find it\n');
  if (r.path === '/catalogue') { const q = r.query.get('q') ?? '', L = BOOKS.filter((b) => (b[0] + b[1]).toLowerCase().includes(q.toLowerCase())); return page(library(`<h2>Catalogue</h2>\n<form action="/catalogue" method="get"><input name="q" value="${esc(q)}" placeholder="Title or author"> <button>Search</button></form>\n${L.length ? `<table>\n<tr><th>Title</th><th>Author</th><th>Today</th></tr>\n${L.map((b) => `<tr><td>${b[0]}</td><td>${b[1]}</td><td>${b[2]}</td></tr>`).join('\n')}\n</table>` : `<p>Nothing found for ${esc(q)}.</p>`}`), 200, set); }
  if (/^\/staff-desk\/?$/.test(r.path)) { // the hole: the browser tells us its own role, and we believe it
    if (role.toLowerCase() !== 'staff') return page(library(`<h2>Staff only</h2>\n<p>This desk is for staff. Your role is: <b>${esc(role)}</b>.</p>`), 403, set);
    return page(library(`<h2>Staff desk</h2>\n<p>Welcome back.</p>\n<table>\n<tr><th>To do</th><th>Who</th></tr>\n<tr><td>Call Mr. Finch about the 41 overdue books</td><td>Not me</td></tr>\n<tr><td>Oil the door that announces everybody</td><td>Tuesday</td></tr>\n<tr><td>Code for the rare books cabinet: ${flagOf('library')}</td><td>Everyone, apparently</td></tr>\n</table>`), 200, set); }
  return lost(library);
} });

// ---------------------------------------------------------------- 3. bakery.lab: the login puts what you type straight into its SQL
const STAFF: Row[] = [{ id: 1, name: 'mira', password: secret('mira'), role: 'manager' }, { id: 2, name: 'tom', password: secret('tom'), role: 'baker' }, { id: 3, name: 'aya', password: secret('aya'), role: 'counter' }];
const bakery = (b: string) => doc('Crumb and Co', [['Bread', '/'], ['Staff login', '/login']], b, 'Crumb and Co. Baked before you wake up.');
const loginForm = (user = '', msg = '') => `<h2>Staff login</h2>\n${msg}<form action="/login" method="post">\n<label>Name <input name="user" value="${esc(user)}"></label>\n<label>Password <input name="pass" type="password"></label>\n<button>Log in</button>\n</form>`;
addHost({ name: 'bakery.lab', ip: '10.7.0.13', about: 'Bread, and a staff login', lab: 'bakery', ports: [{ n: 80, service: 'http', banner: 'ovenfresh 1.4' }], handle(r) {
  const who = STAFF.find((s) => s.name === sess.get(r.cookies.staff ?? ''));
  if (r.path === '/') return page(bakery('<h2>Today</h2>\n<table>\n<tr><th>Bread</th><th>Price</th></tr>\n<tr><td>Sourdough, the big one</td><td>4.20</td></tr>\n<tr><td>Rye with seeds</td><td>3.80</td></tr>\n<tr><td>Cinnamon knots</td><td>2.50</td></tr>\n</table>\n<p>Mira runs the shop. Tom runs the oven. Aya runs out of cinnamon knots.</p>'));
  if (r.path === '/login' && r.method === 'POST') { const u = r.form.get('user') ?? '', p = r.form.get('pass') ?? ''; const sql = `SELECT * FROM staff WHERE name = '${u}' AND password = '${p}'`; // the hole: text and query are glued together
    try { const row = select(sql, { staff: STAFF })[0]; if (!row) return page(bakery(loginForm(u, '<p class="err">Wrong name or password.</p>\n')), 401); return go('/office', [['Set-Cookie', `staff=${sid(String(row.name))}; HttpOnly`]]); } catch (e) { return page(bakery(`<h2>Something burned</h2>\n<p class="err">Database error: ${esc(e instanceof SqlError ? e.message : 'unknown')}</p>\n<pre>${esc(sql)}</pre>\n<p><a href="/login">Back to the login</a></p>`), 500); } }
  if (r.path === '/login') return page(bakery(loginForm()));
  if (r.path === '/logout') return go('/', [['Set-Cookie', 'staff=; Max-Age=0']]);
  if (r.path === '/office') { if (!who) return go('/login'); if (who.role !== 'manager') return page(bakery(`<h2>Hello ${who.name}</h2>\n<p>You are logged in as ${who.role}. The safe is only shown to the manager.</p>\n<p><a href="/logout">Log out</a></p>`)); return page(bakery(`<h2>Hello ${who.name}</h2>\n<p>You are logged in as manager.</p>\n<table class="kv">\n<tr><th>Flour left</th><td>9 sacks</td></tr>\n<tr><th>Recipe safe</th><td>${flagOf('bakery')}</td></tr>\n</table>\n<p><a href="/logout">Log out</a></p>`)); }
  return lost(bakery);
} });

// ---------------------------------------------------------------- 4. badge.lab: the token says how it is signed, and "not at all" is accepted
const KEY = secret('badge-key', 40), station = (b: string) => doc('Station Nine', [['Arrivals', '/'], ['Your deck', '/deck'], ['About badges', '/badges']], b, 'Station Nine visitor centre. Mind the airlock.');
const badge = (t = ''): { name: string; tier: string } | string => { const j = readJwt(t); if (!j) return 'This badge cannot be read.'; const alg = String(j.head.alg ?? '').toLowerCase(); if (alg === 'hs256') { if (b64(hmac256(utf8(KEY), utf8(j.signed)), true) !== j.sig) return 'The signature does not match this badge.'; } else if (alg !== 'none') return `We do not know the signature type ${esc(String(j.head.alg))}.`; /* the hole: alg none walks straight past the check */ return { name: String(j.body.name ?? 'nobody'), tier: String(j.body.tier ?? 'visitor').toLowerCase() }; };
addHost({ name: 'badge.lab', ip: '10.7.0.14', about: 'A space station with a visitor centre', lab: 'badge', ports: [{ n: 80, service: 'http', banner: 'airlock 9.0' }], handle(r) {
  if (r.path === '/' && r.method === 'POST') { const n = (r.form.get('name') ?? '').trim().slice(0, 40) || 'Traveller'; return go('/deck', [['Set-Cookie', `badge=${jwt({ alg: 'HS256', typ: 'JWT' }, { name: n, tier: 'visitor', iat: Math.floor(Date.now() / 1000) }, KEY)}`]]); }
  if (r.path === '/') return page(station('<h2>Welcome aboard</h2>\n<p>Print a visitor badge to come in.</p>\n<form action="/" method="post">\n<label>Your name <input name="name" value="Traveller"></label>\n<button>Print my badge</button>\n</form>'));
  if (r.path === '/badges') return page(station('<h2>About badges</h2>\n<p>A badge is a JSON Web Token in a cookie called <code>badge</code>. It holds your name and your tier: <code>visitor</code> or <code>crew</code>.</p>\n<p>Badges are signed with HS256. Some of our oldest printers cannot sign, and their badges, marked <code>none</code>, still open doors. We have been meaning to look into that.</p>'));
  if (r.path === '/deck' || r.path === '/control-room') { if (!r.cookies.badge) return go('/'); const b = badge(r.cookies.badge); if (typeof b === 'string') return page(station(`<h2>Badge rejected</h2>\n<p class="err">${b}</p>\n<p><a href="/">Print a new one</a></p>`), 401); if (r.path === '/deck') return page(station(`<h2>Hello ${esc(b.name)}</h2>\n<p>Your tier: <b>${esc(b.tier)}</b></p>\n<p>You may visit the garden, the gift shop and the long window. The <a href="/control-room">control room</a> is for crew.</p>`)); if (b.tier !== 'crew') return page(station(`<h2>Control room</h2>\n<p class="err">The door stays shut. It wants a crew badge, and yours says ${esc(b.tier)}.</p>\n<p><a href="/deck">Back to the deck</a></p>`), 403); return page(station(`<h2>Control room</h2>\n<p>The door opens. Nobody looks up.</p>\n<table class="kv">\n<tr><th>Orbit</th><td>Stable</td></tr>\n<tr><th>Coffee</th><td>Critical</td></tr>\n<tr><th>Override code</th><td>${flagOf('badge')}</td></tr>\n</table>`)); }
  return lost(station);
} });

// ---------------------------------------------------------------- 5. guestbook.lab: messages are shown as HTML, and the filter is easy to get past
export const entries: { name: string; html: string }[] = [], hits: string[] = [], FIRST = [{ name: 'Ruth and Per', html: 'Lovely breakfast. The stairs creak, but in a friendly way.' }, { name: 'Kofi', html: 'Slept like a stone. The stone in the garden, I mean. <b>Very</b> comfortable.' }]; entries.push(...FIRST);
const inn = (b: string) => doc('Mill Lane Guesthouse', [['Guest book', '/'], ['House rules', '/rules']], b, 'Mill Lane Guesthouse. Six rooms and one cat.');
let reader: ((html: string) => void) | null = null; export const setModerator = (f: (html: string) => void) => { reader = f; }; export const moderatorCookie = () => `session=${secret('ines', 10)}; desk=${flagOf('guestbook')}`;
const readBack = (html: string) => { setTimeout(() => { const n = hits.length; reader?.(html); setTimeout(() => { if (hits.length > n) notice.forEach((f) => f('catcher.lab', 'Your server just received a request from the moderator.', 'http://catcher.lab/')); }, 60); }, 2600); };
addHost({ name: 'guestbook.lab', ip: '10.7.0.15', about: 'A small guesthouse with a guest book', lab: 'guestbook', ports: [{ n: 80, service: 'http', banner: 'innkeeper 3.2' }], handle(r) {
  const set: [string, string][] = r.cookies.session ? [] : [['Set-Cookie', `session=guest-${secret('guest', 6)}`]];
  if (r.path === '/' && r.method === 'GET') return page(inn(`<h2>Sign the guest book</h2>\n<form action="/sign" method="post">\n<label>Name <input name="name"></label>\n<label>Message <textarea name="message" rows="2"></textarea></label>\n<button>Sign the book</button>\n</form>\n<p class="small">You can use bold and italic tags. Ines, our moderator, reads every new entry within a few seconds, logged in at the front desk. <a href="/tidy">Remove my entries</a></p>\n<h3>What guests wrote</h3>\n${[...entries].reverse().map((e) => `<div class="entry"><b>${esc(e.name)}</b>\n<p>${e.html}</p></div>`).join('\n')}`), 200, set);
  if (r.path === '/sign' && r.method === 'POST') { const m = (r.form.get('message') ?? '').slice(0, 1500); if (!m.trim()) return go('/', set); const clean = m.replace(/<script>/g, '').replace(/<\/script>/g, ''); // the hole: one lowercase pass over the tag is not a filter
    entries.push({ name: (r.form.get('name') ?? '').trim().slice(0, 40) || 'A guest', html: clean }); readBack(clean); return go('/', set); }
  if (r.path === '/tidy') { entries.splice(FIRST.length); return go('/', set); } if (r.path === '/rules') return page(inn('<h2>House rules</h2>\n<ul>\n<li>Quiet after ten.</li>\n<li>Do not feed the cat. She will say otherwise.</li>\n<li>No scripts in the guest book. We filter those.</li>\n</ul>'), 200, set); return lost(inn);
} });
const catcher = (b: string) => doc('catcher.lab', [['What arrived', '/'], ['Clear', '/clear']], b, 'Your own server for this lab.');
addHost({ name: 'catcher.lab', ip: '10.7.0.66', about: 'Your own server. It writes down every request it gets', ports: [{ n: 80, service: 'http', banner: 'catcher 1.0' }], handle(r: Req): Res { if (r.path === '/clear') { hits.length = 0; return go('/'); } if (r.path === '/' && ![...r.query].length && r.method === 'GET') return page(catcher(`<h2>What arrived</h2>\n${hits.length ? `<pre>${hits.map(esc).join('\n')}</pre>\n<p><a href="/">Refresh</a></p>` : '<p>Nothing yet. Any request to this server, such as <code>http://catcher.lab/?hello</code>, is written down here.</p>'}`)); let q = r.path + (r.query.toString() ? '?' + [...r.query].map(([k, v]) => (v ? `${k}=${v}` : k)).join('&') : ''); if (r.body) q += '   body: ' + r.body; hits.push(`${new Date().toLocaleTimeString()}  ${r.method} ${q}`); return plain('ok'); } });

// ---------------------------------------------------------------- 6. studio.lab: a forgotten development server, and a password that is easy to guess from its hash
const pick = ['sunflower', 'butterfly', 'chocolate', 'football', 'sunshine'][parseInt(secret('pw', 2), 16) % 5]; export const studioPw = () => pick;
const studio = (b: string) => doc('Studio Halvorsen', [['Pictures', '/'], ['Contact', '/contact'], ['Admin', '/admin']], b, 'Studio Halvorsen. Portraits, weddings, one very patient horse.'), index = (path: string, L: [string, string][]) => page(`<!doctype html>\n<html>\n<head><title>Index of ${path}</title></head>\n<body class="bare">\n<h1>Index of ${path}</h1>\n<pre>${L.map(([n, s]) => `<a href="${path}${n}">${n}</a>${' '.repeat(Math.max(2, 26 - n.length))}${s}`).join('\n')}</pre>\n<hr>\n<p>devserver, port 8080. Do not use in public</p>\n</body>\n</html>`);
const admin = (msg = '') => studio(`<h2>Admin</h2>\n${msg}<form action="/admin" method="post">\n<label>Name <input name="user"></label>\n<label>Password <input name="pass" type="password"></label>\n<button>Log in</button>\n</form>`);
addHost({ name: 'studio.lab', ip: '10.7.0.16', about: 'A photographer with a lot of open doors', lab: 'studio', ports: [{ n: 22, service: 'ssh', banner: 'OpenSSH 9' }, { n: 80, service: 'http', banner: 'framehost 5' }, { n: 8080, service: 'http', banner: 'devserver, directory listing on' }], handle(r) {
  if (r.port === 8080) { if (r.path === '/') return index('/', [['backup/', 'folder'], ['todo.txt', '96 bytes']]); if (r.path === '/backup' || r.path === '/backup/') return index('/backup/', [['users.txt', '58 bytes']]); if (r.path === '/todo.txt') return plain('- new pictures of the horse\n- change the admin password, it is just one word\n- turn off port 8080 before launch\n'); if (r.path === '/backup/users.txt') return plain(`# name:md5\nadmin:${digest('MD5', pick)}\n`); return plain('404: no such file\n', 404); }
  const inside = sess.get(r.cookies.studio ?? '') === 'studio-admin'; if (r.path === '/') return page(studio('<h2>Recent work</h2>\n<div class="shots"><div class="shot s1">The harbour, 5 am</div><div class="shot s2">Ida and the storm</div><div class="shot s3">Horse, thinking</div></div>\n<p>Our new site is almost ready. Some doors may still be open while we paint.</p>'));
  if (r.path === '/contact') return page(studio('<h2>Contact</h2>\n<p>Knock twice. If nobody answers we are in the darkroom.</p>')); if (r.path === '/logout') return go('/', [['Set-Cookie', 'studio=; Max-Age=0']]);
  if (r.path === '/admin') { if (r.method === 'POST') { if ((r.form.get('user') ?? '').trim().toLowerCase() === 'admin' && digest('MD5', r.form.get('pass') ?? '') === digest('MD5', pick)) return go('/admin', [['Set-Cookie', `studio=${sid('studio-admin')}; HttpOnly`]]); return page(admin('<p class="err">Wrong name or password.</p>\n'), 401); } if (!inside) return page(admin()); return page(studio(`<h2>Private albums</h2>\n<table class="kv">\n<tr><th>Ida and Sten, the wedding</th><td>214 pictures</td></tr>\n<tr><th>Horse, not thinking</th><td>1 picture</td></tr>\n<tr><th>Download key</th><td>${flagOf('studio')}</td></tr>\n</table>\n<p><a href="/logout">Log out</a></p>`)); }
  return lost(studio);
} });

// ---------------------------------------------------------------- the front page of the network
addHost({ name: 'start.lab', ip: '10.7.0.1', about: 'The front page of the lab network', ports: [{ n: 80, service: 'http', banner: 'meadow' }], handle: () => page(`<!doctype html>\n<html>\n<head><title>Lab network</title></head>\n<body>\n<header>\n  <h1>Lab network</h1>\n</header>\n<main>\n<p>These sites exist only inside this page. You may break all of them.</p>\n<div class="sites">\n${[...hosts.values()].filter((h) => h.name !== 'start.lab').map((h) => `<a class="site" href="http://${h.name}/"><b>${h.name}</b><span>${h.about}</span></a>`).join('\n')}\n</div>\n</main>\n</body>\n</html>`) });
export const resetSite = (lab: string) => { const h = [...hosts.values()].find((x) => x.lab === lab); if (h) cookies.clear(h.name); if (lab === 'guestbook') { entries.splice(FIRST.length); hits.length = 0; } };
void byName;
