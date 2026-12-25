// The lab network. Every "server" is a function in this page: a request goes in, a response comes out, and nothing is ever sent anywhere.
// Compass, Request Desk, curl and the scanner all go through send(), so they share cookies and one history.
import { store } from '../../ui';
import { digest } from './bytes';

export interface Req { method: string; host: string; port: number; path: string; query: URLSearchParams; headers: Record<string, string>; cookies: Record<string, string>; form: URLSearchParams; body: string }
export interface Res { status: number; type: string; body: string; headers: [string, string][] }
export interface Port { n: number; service: string; banner: string }
export interface Host { name: string; ip: string; ports: Port[]; about: string; lab?: string; handle(r: Req): Res }
export interface Exchange { id: number; from: string; method: string; url: string; host: string; path: string; reqHeaders: [string, string][]; body: string; res: Res; at: number }
export class NetError extends Error {}

export const hosts = new Map<string, Host>();
export const addHost = (h: Host) => { hosts.set(h.name, h); };
export const byName = (n: string) => hosts.get(n.toLowerCase()) ?? [...hosts.values()].find((h) => h.ip === n);
const STATUS: Record<number, string> = { 200: 'OK', 302: 'Found', 400: 'Bad Request', 401: 'Unauthorized', 403: 'Forbidden', 404: 'Not Found', 405: 'Method Not Allowed', 500: 'Internal Server Error' };
export const reason = (n: number) => STATUS[n] ?? '';
export const page = (body: string, status = 200, headers: [string, string][] = []): Res => ({ status, type: 'text/html; charset=utf-8', body, headers }), plain = (body: string, status = 200, headers: [string, string][] = []): Res => ({ status, type: 'text/plain; charset=utf-8', body, headers }), go = (to: string, headers: [string, string][] = []): Res => ({ status: 302, type: 'text/html; charset=utf-8', body: '', headers: [['Location', to], ...headers] });
export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

// ---------------------------------------------------------------- cookies: one jar for the visitor
export interface Cookie { value: string; httpOnly: boolean }
const jar = new Map<string, Map<string, Cookie>>();
export const cookies = {
  of: (host: string) => jar.get(host) ?? jar.set(host, new Map()).get(host)!, set(host: string, name: string, value: string, httpOnly = false) { cookies.of(host).set(name, { value, httpOnly }); }, del(host: string, name: string) { cookies.of(host).delete(name); }, clear(host: string) { jar.delete(host); },
  header: (host: string) => [...cookies.of(host)].map(([k, v]) => `${k}=${v.value}`).join('; '), script: (host: string) => [...cookies.of(host)].filter(([, v]) => !v.httpOnly).map(([k, v]) => `${k}=${v.value}`).join('; '),
};
export const readCookies = (s = '') => Object.fromEntries(s.split(/;\s*/).filter(Boolean).map((c) => { const i = c.indexOf('='); return i < 0 ? [c.trim(), ''] : [c.slice(0, i).trim(), c.slice(i + 1).trim()]; })) as Record<string, string>;

// ---------------------------------------------------------------- history
export const history: Exchange[] = []; export const watch = new Set<(e: Exchange) => void>(); let nid = 0;
export function parseUrl(raw: string, base?: string) { let u: URL; try { u = new URL(/^[a-z]+:\/\//i.test(raw) || base ? raw : 'http://' + raw, base); } catch { throw new NetError(`"${raw}" is not an address`); } if (!/^https?:$/.test(u.protocol)) throw new NetError('Only http addresses work on the lab network'); return u; }
export interface SendOpts { method?: string; headers?: Record<string, string>; body?: string; from?: string; jar?: boolean; cookie?: string; quiet?: boolean }
export const cable = { in: true };
export function send(raw: string, o: SendOpts = {}): Exchange {
  if (!cable.in) throw new NetError('The lab network is switched off. Turn it on again in Network Connections');
  const u = parseUrl(raw), host = byName(u.hostname), port = u.port ? +u.port : u.protocol === 'https:' ? 443 : 80; if (!host) throw new NetError(`${u.hostname} is outside the lab network. Nothing was sent`); if (!host.ports.some((p) => p.n === port && /http/.test(p.service))) throw new NetError(host.ports.some((p) => p.n === port) ? `Port ${port} on ${host.name} does not speak http` : `${host.name} refused the connection on port ${port}`);
  const H: Record<string, string> = { host: host.name + (port === 80 ? '' : ':' + port) }; for (const [k, v] of Object.entries(o.headers ?? {})) H[k.toLowerCase()] = v; const useJar = o.jar !== false; if (useJar && !('cookie' in H)) { const c = cookies.header(host.name); if (c) H.cookie = c; } if (o.cookie !== undefined) H.cookie = o.cookie; const method = (o.method ?? 'GET').toUpperCase(), body = o.body ?? ''; if (body) { H['content-type'] ??= 'application/x-www-form-urlencoded'; H['content-length'] = String(body.length); }
  let path = u.pathname; try { path = decodeURIComponent(path); } catch { /* keep it as typed */ } const r: Req = { method, host: host.name, port, path, query: u.searchParams, headers: H, cookies: readCookies(H.cookie), form: new URLSearchParams(/json/.test(H['content-type'] ?? '') ? '' : body), body };
  const res = host.handle(r); if (useJar) for (const [k, v] of res.headers) if (k.toLowerCase() === 'set-cookie') { const [kv, ...at] = v.split(';'), i = kv.indexOf('='), dead = at.some((x) => /max-age=0/i.test(x)); if (dead) cookies.del(host.name, kv.slice(0, i)); else cookies.set(host.name, kv.slice(0, i), kv.slice(i + 1), at.some((x) => /httponly/i.test(x))); }
  const name = (k: string) => k.replace(/(^|-)([a-z])/g, (_, a, b) => a + b.toUpperCase()), e: Exchange = { id: ++nid, from: o.from ?? 'Compass', method, url: `http://${H.host}${u.pathname}${u.search}`, host: H.host, path: u.pathname + u.search, reqHeaders: Object.entries(H).map(([k, v]) => [name(k), v]), body, res, at: Date.now() };
  if (!o.quiet) { history.push(e); if (history.length > 200) history.shift(); watch.forEach((f) => f(e)); } return e;
}
export const rawRequest = (e: Pick<Exchange, 'method' | 'path' | 'reqHeaders' | 'body'>) => `${e.method} ${e.path} HTTP/1.1\n${e.reqHeaders.filter(([k]) => k !== 'Content-Length').map(([k, v]) => `${k}: ${v}`).join('\n')}\n\n${e.body}`;
export const rawHead = (r: Res) => `HTTP/1.1 ${r.status} ${reason(r.status)}\n${[['Content-Type', r.type], ['Content-Length', String(r.body.length)], ...r.headers].map(([k, v]) => `${k}: ${v}`).join('\n')}`;
export function parseRaw(t: string): { url: string; opts: SendOpts } { const s = t.replace(/\r/g, ''), i = s.indexOf('\n\n'), head = (i < 0 ? s : s.slice(0, i)).trim().split('\n'), body = i < 0 ? '' : s.slice(i + 2).replace(/\n+$/, ''), m = head[0]?.match(/^([A-Za-z]+)\s+(\S+)(?:\s+HTTP\/[\d.]+)?\s*$/); if (!m) throw new NetError('The first line should look like: GET /path HTTP/1.1'); const headers: Record<string, string> = {}; for (const l of head.slice(1)) { const k = l.indexOf(':'); if (k < 1) throw new NetError(`This header has no colon: ${l}`); headers[l.slice(0, k).trim()] = l.slice(k + 1).trim(); } const host = Object.entries(headers).find(([k]) => k.toLowerCase() === 'host')?.[1]; if (!host && !/^https?:/.test(m[2])) throw new NetError('Add a Host header, so the request knows where to go'); return { url: /^https?:/.test(m[2]) ? m[2] : `http://${host}${m[2].startsWith('/') ? '' : '/'}${m[2]}`, opts: { method: m[1], headers, body } }; }

// ---------------------------------------------------------------- flags: different in every browser, so they cannot be copied from a friend
const seed = store.get('seed') ?? (() => { const s = Array.from(crypto.getRandomValues(new Uint8Array(6)), (x) => x.toString(16).padStart(2, '0')).join(''); store.set('seed', s); return s; })();
export const secret = (n: string, len = 12) => digest('SHA-256', seed + ':' + n).slice(0, len);
export const LABS = ['parcel', 'library', 'bakery', 'badge', 'guestbook', 'studio'] as const; export type LabId = (typeof LABS)[number];
const WORDS: Record<LabId, string> = { parcel: 'not_your_parcel', library: 'quiet_please', bakery: 'fresh_from_the_db', badge: 'unsigned_captain', guestbook: 'thanks_for_the_cookie', studio: 'two_small_holes' };
export const flagOf = (l: LabId) => `flag{${WORDS[l]}_${secret('flag-' + l, 4)}}`;
export const progress = { all: () => { try { return JSON.parse(store.get('labs') ?? '{}') as Partial<Record<LabId, number>>; } catch { return {}; } }, done: (l: LabId) => !!progress.all()[l], on: new Set<(l: LabId | null, fresh: boolean) => void>(), solve(l: LabId) { const p = progress.all(), fresh = !p[l]; if (fresh) { p[l] = Date.now(); store.set('labs', JSON.stringify(p)); } progress.on.forEach((f) => f(l, fresh)); return fresh; }, reset() { store.set('labs', '{}'); progress.on.forEach((f) => f(null, false)); } };
export const whichFlag = (t: string) => LABS.find((l) => flagOf(l).toLowerCase() === t.trim().toLowerCase()) ?? null;
