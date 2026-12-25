// Collects what the room needs from the site's own data. Nothing here is written twice: change src/data and the
// room, its books, cards and desktop apps change with it.
import { SITE, STATS, METHOD, ABOUT, CERTS, PROJECTS, KIND_LABEL, TOOL_PHASES, TECHNIQUES, STACK, CONTACT_FACTS, JOURNEY, projectBySlug, writeups, toneOf, fmtDate } from '../data/site';
import { RIG, DRIVERS, HEAVY } from '../data/ai';
import { WRITEUP_FOCUS, WRITEUP_CHAIN } from '../data/og-focus';
import synced from '../data/projects.json';
import type { RoomData } from './types';

const flat = (s: string) => s.replace(/\s+/g, ' ').trim(), first = (s: string) => flat(s).match(/^.{40,}?[.!?](?=\s|$)/)?.[0] ?? flat(s);
// the synced summaries stop in the middle of a sentence: end at the last full one, or, when there is none, at the last pause
const whole = (s: string) => { const t = flat(s); if (!/(…|\.\.\.)$/.test(t)) return t; const full = t.match(/^.{30,}[.!?](?=\s+[A-Z"'/])/)?.[0]; if (full) return full; const cut = t.replace(/\s*\S*(…|\.\.\.)$/, ''), at = Math.max(cut.lastIndexOf(', '), cut.lastIndexOf('; '), cut.lastIndexOf(': '), cut.lastIndexOf(' → ')); return (at > 40 ? cut.slice(0, at) : cut).replace(/[,;:(\s]+$/, '') + '.'; };
// "8 weeks" in the kicker and "started 14 Dec 2026" in the short line give the day it ends
const ends = (c: { kicker: string; short?: string }) => { const w = c.kicker.match(/(\d+) weeks/), s = c.short?.match(/started (\d+ \w+ \d{4})/); return w && s ? new Date(Date.parse(s[1] + ' UTC') + Number(w[1]) * 7 * 864e5).toISOString().slice(0, 10) : undefined; };
export function roomData(): RoomData {
  // the short list: the featured project first, then other original tools, newest update first
  const top = PROJECTS.filter((p) => p.slug && (p.featured || p.kind === 'Original')).slice(0, 4).map((p) => p.slug!);
  return {
    name: SITE.name, role: SITE.role, focus: SITE.focus, email: SITE.email, resume: SITE.resume, report: SITE.report, appendix: SITE.appendix, linkedin: SITE.linkedin, github: SITE.github, tryhackme: SITE.tryhackme, writeupsRepo: SITE.writeupsRepo,
    statement: ABOUT.statement, thmRank: STATS.thmRank, rooms: STATS.rooms, top,
    method: METHOD, certs: CERTS,
    projects: PROJECTS.map((p) => ({ slug: p.slug, name: p.name, tagline: flat(p.tagline), kind: p.kind, group: KIND_LABEL[p.kind] ?? p.kind, language: p.language ?? '', status: p.status, href: p.href, area: p.skillArea, ...(({ upstream, stats } = {} as NonNullable<ReturnType<typeof projectBySlug>>) => ({ upstream: upstream ?? undefined, fixes: stats?.fixes || undefined, tests: stats?.tests ?? undefined }))(projectBySlug(p.slug ?? '')) })),
    writeups: writeups.map((w) => ({ slug: w.slug, title: w.title, platform: w.platform, level: w.difficulty ?? 'Lab', date: fmtDate(w.date), summary: whole(w.summary ?? ''), tone: toneOf(w.difficulty), focus: WRITEUP_FOCUS[w.slug], steps: WRITEUP_CHAIN[w.slug], tools: (w.tools as string[]).slice(0, 7), lesson: first(w.takeaway ?? '') })),
    now: JOURNEY.flatMap((r) => r.cards).filter((c) => c.now).map((c) => ({ title: c.title, until: ends(c) })), next: JOURNEY.flatMap((r) => r.cards).filter((c) => c.planned).map((c) => (c.short ? `${c.title}: ${c.short.replace(/\.$/, '').toLowerCase()}` : `${c.title}, ${c.kicker}`)),
    latest: [...synced.projects].sort((a, b) => (b.pushedAt ?? '').localeCompare(a.pushedAt ?? '')).map((p) => ({ name: p.name, slug: p.slug, when: p.pushedAt }))[0],
    skills: TOOL_PHASES.map((p) => ({ phase: p.phase, tools: p.tools.map((t) => t[0]) })), techniques: [...TECHNIQUES], stack: [...STACK], facts: CONTACT_FACTS as [string, string][],
    ai: { rig: RIG.map((r) => [r.name, r.tools.join(', ')] as [string, string]), drivers: [...DRIVERS.map((m) => ({ name: m.name, outcome: m.outcome })), { name: HEAVY.name, outcome: 'Heavy tier' }] },
    timeline: JOURNEY.flatMap((r) => r.cards.map((c) => ({ when: r.when, kicker: c.kicker, title: c.fix ? c.title.replace(c.fix[0], c.fix[1]) : c.title, body: c.body, now: c.now, planned: c.planned, lane: c.lane }))),
  };
}
