// Turns the résumé (the HTML file the PDF is printed from) into the document the room's word processor opens, word for word.
// Run it whenever the résumé changes: npm run room:resume -- ~/Downloads/Farhan_Hussain_Resume_2026-12-24.html
import { readFileSync, writeFileSync } from 'node:fs';
const src = process.argv[2]; if (!src) { console.error('Which file? npm run room:resume -- path/to/resume.html'); process.exit(1); }
const all = readFileSync(src, 'utf8'), body = all.slice(all.indexOf('<body')).replace(/<(script|style)[\s\S]*?<\/\1>/g, ''), out = [];
const ENT = { nbsp: ' ', amp: '&', ndash: '–', middot: '·', rsquo: '’', lsquo: '‘', quot: '"', lt: '<', gt: '>' };
// text with only bold, code and links left in it: plain pieces are strings, the others are [tag, text, address]
const text = (s) => s.replace(/<[^>]+>/g, '').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&(\w+);/g, (m, k) => ENT[k] ?? m).replace(/[\s\u00a0]+/g, ' ');
const rich = (s) => { const L = []; let at = 0; for (const m of s.matchAll(/<(b|code|a)\b([^>]*)>([\s\S]*?)<\/\1>/g)) { const t = text(s.slice(at, m.index)); if (t) L.push(t); L.push(m[1] === 'a' ? ['a', text(m[3]), m[2].match(/href="([^"]+)"/)?.[1] ?? ''] : [m[1], text(m[3])]); at = m.index + m[0].length; } const t = text(s.slice(at)); if (t) L.push(t); if (typeof L[0] === 'string') L[0] = L[0].trimStart(); if (typeof L.at(-1) === 'string') L[L.length - 1] = L.at(-1).trimEnd(); return L.filter((x) => x !== ''); };
// every kind of block the résumé uses, in the order they appear
const re = /<div class="name">([\s\S]*?)<\/div>|<div class="role">([\s\S]*?)<\/div>|<div class="contact">([\s\S]*?)<\/div>|<h2>([\s\S]*?)<\/h2>|<div class="row"><span class="left">([\s\S]*?)<\/span><span class="right">([\s\S]*?)<\/span><\/div>|<div class="sub">([\s\S]*?)<\/div>|<p class="(?:body-text|intro-line)">([\s\S]*?)<\/p>|<li>([\s\S]*?)<\/li>|<div class="(?:col )?label-line">([\s\S]*?)<\/div>/g;
for (const m of body.matchAll(re)) { const [, name, role, contact, h, a, b, sub, p, li, label] = m;
  if (name) out.push(['name', rich(name)]); else if (role) out.push(['mid', rich(role)]); else if (contact) contact.split(/<br\s*\/?>/).forEach((l) => out.push(['mid', rich(l)])); else if (h) out.push(['h', rich(h)]); else if (a) out.push(['job', rich(a), rich(b)]); else if (sub) out.push(['sub', rich(sub)]); else if (li) out.push(['li', rich(li)]); else out.push(['p', rich(p ?? label)]); }
const flat = (L) => L.map((x) => (typeof x === 'string' ? x : x[1])).join(''), got = out.flatMap((x) => x.slice(1).map(flat)).join(' ').replace(/\s/g, ''), want = text(body).replace(/\s/g, '');
if (got !== want) { let i = 0; while (got[i] === want[i]) i++; console.error(`Something in the résumé was not understood, near: ${want.slice(Math.max(0, i - 40), i + 60)}`); process.exit(1); }
writeFileSync(new URL('../../src/room/resume.json', import.meta.url), JSON.stringify({ from: src.split('/').pop(), blocks: out }) + '\n'); console.log(`${out.length} blocks, ${flat(out.flatMap((x) => x.slice(1).flat())).split(/\s+/).length} words, nothing left out`);
