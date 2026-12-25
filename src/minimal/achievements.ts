// Everything on /minimal/achievements/, and the few lines of it on the home page. Certificates, ranking, labs,
// internship and school come from src/data/site.ts, projects from the synced list, so they stay right by themselves.
// Only the fixes accepted by other projects are written here: add one when it is merged, never while it is under review.
import { CERTS, JOURNEY, SITE, STATS, syncedProjects, writeups, type Cert } from '../data/site';

export interface Item { big: string; title: string; text: string; ids?: string[]; links?: [label: string, href: string, spoken?: string][] }
export interface Group { id: string; name: string; items: Item[] }

const UPSTREAM: Item[] = [
  { big: 'Merged', title: 'nuclei-templates', text: 'A fix for false positives in the package.json check. December 2026.', links: [['Pull request', 'https://github.com/projectdiscovery/nuclei-templates/pull/18614', 'Pull request 18614 in nuclei-templates']] },
  { big: 'Shipped', title: 'Sherlock', text: 'Two fixes for exports that lost results. December 2026.', links: [['What I sent', 'https://github.com/sherlock-project/sherlock/pull/3172', 'What I sent to Sherlock, pull request 3172'], ['Where it shipped', 'https://github.com/sherlock-project/sherlock/pull/3331', 'Where it shipped in Sherlock, pull request 3331']] },
];

const day = (when: string) => when.replace(/^0/, '');
const team = (c: Cert) => !!c.detail?.startsWith('As a team, ');
const fromCert = (c: Cert): Item => {
  const exam = c.result === 'Certified';
  return {
    big: exam ? c.title : c.result === 'Participant' ? 'Took part' : c.result,
    title: exam ? c.detail ?? c.title : c.title,
    text: [!exam && c.detail && (team(c) ? c.detail.replace('As a team, ', 'With my team, ') : c.detail), `${c.issuer}, ${day(c.when)}`].filter(Boolean).join('. ') + '.',
    ids: c.ids,
    links: [
      ...(c.files ?? []).map(([label, href]): [string, string, string] => [label, href, `${label}, ${c.title} (PDF)`]),
      ...(c.verify ? [['Verify', c.verify, `Verify ${c.title}`] as [string, string, string]] : []),
    ],
  };
};

const cards = JOURNEY.flatMap((r) => r.cards.map((c) => ({ ...c, when: r.when })));
const job = cards.find((c) => c.now);
const [role, place] = job?.title.split(', ') ?? [];
const school = cards.find((c) => c.lane === 'edu' && !c.planned);
const mark = /(\d+%)/.exec(school?.body ?? '')?.[1];
const own = syncedProjects.filter((p) => p.kind === 'Original');
const forks = syncedProjects.filter((p) => p.kind === 'Fork' && p.stats?.fixes);
const hard = writeups.filter((w) => w.difficulty === 'Hard' || w.difficulty === 'Insane').length;
const list = (names: string[]) => names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;

export const ACHIEVEMENTS: Group[] = [
  { id: 'certificates', name: 'Certificates', items: CERTS.filter((c) => c.result === 'Certified').map(fromCert) },
  { id: 'ctfs', name: 'CTFs', items: CERTS.filter((c) => c.result !== 'Certified').map(fromCert) },
  { id: 'practice', name: 'Practice', items: [
    { big: `Top ${STATS.thmRank}%`, title: 'TryHackMe', text: 'My place in the global ranking.', links: [['Profile', SITE.tryhackme, 'My TryHackMe profile']] },
    { big: `${STATS.rooms}+`, title: 'Labs', text: 'Finished on TryHackMe, Hack The Box and PortSwigger.' },
    { big: `${STATS.writeups}`, title: 'Writeups', text: `All public, ${hard} of them on hard boxes.`, links: [['Read them', '/minimal/writeups/', 'Read them, all writeups']] },
  ] },
  { id: 'open-source', name: 'Open source', items: [
    ...UPSTREAM,
    { big: `${own.length} tools`, title: 'My own', text: `${list(own.map((p) => p.name))}.`, links: [['See them', '/minimal/projects/', 'See them, my own tools']] },
    { big: `${forks.length} forks`, title: 'Fixed', text: `Bugs fixed in ${list(forks.map((p) => p.name))}.`, links: [['See them', '/minimal/projects/#forks', 'See them, the forks I fixed']] },
  ] },
  { id: 'work', name: 'Work, school', items: [
    ...(job ? [{ big: 'Intern', title: place, text: `${role}. ${job.short ?? job.body}` }] : []),
    ...(school ? [{ big: mark ?? 'Done', title: school.title, text: `${school.kicker} in computer science, ${school.when.replace(/\s*–\s*/, ' to ')}.` }] : []),
  ] },
];

// the home page: the certificates and results, then the ranking
export const ON_HOME: { title: string; text: string; when: string; href: string }[] = [
  ...CERTS.map((c) => ({
    title: c.result === '1st place' ? `1st place, ${c.title.replace(/ \d{4}$/, '')}` : c.title.replace(/ \d{4}$/, ''),
    text: c.result === 'Certified' ? `${c.detail}.` : team(c) ? 'With my team.' : `${c.detail}.`,
    when: c.when.replace(/^\d+ /, ''),
    href: c.result === 'Certified' ? '#certificates' : '#ctfs',
  })),
  { title: `Top ${STATS.thmRank}% on TryHackMe`, text: `${STATS.rooms}+ labs finished.`, when: '', href: '#practice' },
];
