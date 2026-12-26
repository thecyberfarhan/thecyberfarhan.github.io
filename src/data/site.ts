import data from './writeups.json';
import projectsData from './projects.json';

export const writeups = data.writeups;
export type Writeup = (typeof writeups)[number];

export const SITE = {
  url: 'https://thecyberfarhan.github.io',
  name: 'Farhan Hussain',
  role: 'Penetration tester',
  focus: 'Web & API',
  email: 'farhan736hussain@gmail.com',
  resume: '/assets/Farhan_Hussain_Resume_2026-12-25.pdf',
  report: '/assets/Sample_Pentest_Report.pdf',
  appendix: '/assets/Sample_Technical_Appendix.pdf',
  linkedin: 'https://www.linkedin.com/in/cyber-farhan-hussain/',
  github: 'https://github.com/thecyberfarhan',
  tryhackme: 'https://tryhackme.com/p/farhan.hussain',
  writeupsRepo: 'https://github.com/thecyberfarhan/CTF-Writeups',
  certId: 'ECC9251076384',
  certVerify: 'https://aspen.eccouncil.org/verify',
};

export const STATS = {
  thmRank: 2,
  rooms: 100,
  writeups: writeups.length,
};

// the six steps of a test, used by the scroll "engagement" and repeated nowhere else
export const METHOD = [
  { n: '01', name: 'Scope', title: 'Agree on the rules first', body: 'What is in bounds, what is not, when to stop and who to call. Nothing is touched before this is written down.' },
  { n: '02', name: 'Recon', title: 'Map what is exposed', body: 'Domains, open ports, forgotten pages and old services. Most findings start with something nobody remembered was public.' },
  { n: '03', name: 'Exploit', title: 'Prove the weakness, safely', body: 'A login form, an outdated plugin, an API that trusts too much. I prove it is real with the smallest safe step.' },
  { n: '04', name: 'Escalate', title: 'Show how far it goes', body: 'One foothold rarely stays small. I follow it to show the real impact: more privileges, other systems, sensitive data.' },
  { n: '05', name: 'Report', title: 'Explain it so it gets fixed', body: 'Every finding gets evidence, a risk rating and a clear fix, written so a manager can act on it as well as an engineer.' },
  { n: '06', name: 'Retest', title: 'Check the fix holds', body: 'After the fix ships, I test again and close the finding only when the way in is really gone.' },
];

export const ABOUT = {
  statement: 'I find real vulnerabilities in web apps and APIs, prove them with the smallest safe step, and explain them so the people who fix them can act.',
  columns: [
    { title: 'How I work', body: 'Hands-on labs, public writeups and a method I can explain step by step to a technical or non-technical audience.' },
    { title: 'What I build', body: 'Small Python tools that automate recon, and AI workflows on local models and agents that take the repetitive parts out of the rest.' },
    { title: 'Learning next', body: 'Deeper web and API testing (authentication and access-control flaws), Active Directory labs, and my first bug bounty reports.' },
  ],
};

// The live project list: everything tagged `portfolio-project` on GitHub, synced from each
// repo's own README by scripts/sync-projects.mjs. Every one of these has a page at
// /projects/<slug>.html, built from the same README sections.
export const syncedProjects = projectsData.projects;
export type SyncedProject = (typeof syncedProjects)[number];
export const projectBySlug = (slug: string) => syncedProjects.find((p) => p.slug === slug);

// Private or non-GitHub work: kept by hand, shown as a card with no link and no page. Never synced.
export type ManualProject = { kind: 'Original' | 'Fork' | 'Field note'; name: string; tagline: string; status: string; language?: string };
export const manualProjects: ManualProject[] = [
  { kind: 'Original', name: 'Virtual-Env Manager', tagline: 'A Python virtual-environment manager built for my own workflow, about 1,800 lines, with Rich and InquirerPy.', status: 'Private', language: 'Python' },
];

// What the home page's card grid reads: synced projects first (in the sync's own kind/name
// order), then the manual ones, each normalised to the same shape.
export type Project = { kind: 'Original' | 'Fork' | 'Field note' | 'Personal'; name: string; tagline: string; status: string; language?: string | null; href?: string; slug?: string; skillArea?: string; featured?: boolean };
// Von Restorff effect: the one item that looks different is the one people remember, so exactly one
// project is featured (listed first). Change this when something newer ships.
export const FEATURED_PROJECT = 'isitatrap';
// Display labels for the project kinds. The stored kind stays the same; these are
// what the site shows. Each project lives in exactly one of these buckets.
export const KIND_LABEL: Record<string, string> = { Original: 'Security tools', Fork: 'Forked & fixed', 'Field note': 'Field notes', Personal: 'Personal' };
export const PROJECTS: Project[] = [
  ...syncedProjects.map((p): Project => ({ kind: p.kind as Project['kind'], name: p.name, tagline: p.tagline, status: p.status, language: p.language, href: p.href, slug: p.slug, skillArea: p.skillArea, featured: p.slug === FEATURED_PROJECT })),
  ...manualProjects.map((p): Project => ({ ...p })),
].sort((a, b) => Number(!!b.featured) - Number(!!a.featured));

export const STACK =['Kali', 'Linux', 'Windows', 'Python', 'Bash', 'PowerShell', 'JavaScript', 'SQL', 'Docker', 'GitHub'];

export const TOOL_PHASES = [
  { phase: 'Recon and scanning', tools: [['Nmap', 'Port and service scans'], ['Nessus', 'Vulnerability scanning'], ['Nikto', 'Web server scanning'], ['RustScan', 'Fast port discovery'], ['Masscan', 'Large-scale scanning'], ['Subfinder', 'Subdomain discovery'], ['Shodan', 'Internet-wide search'], ['Maltego', 'OSINT link analysis']] },
  { phase: 'Web and API', tools: [['Burp Suite', 'Proxy and scanner'], ['OWASP ZAP', 'Proxy and scanner'], ['FFUF', 'Web fuzzing'], ['Feroxbuster', 'Content discovery'], ['SQLMap', 'SQL injection'], ['Caido', 'Web proxy'], ['XSStrike', 'XSS detection'], ['WPScan', 'WordPress scanning']] },
  { phase: 'Exploitation and AD', tools: [['Metasploit', 'Exploitation framework'], ['Cobalt Strike', 'C2 basics, in labs'], ['Mythic', 'C2 basics, in labs'], ['BloodHound', 'AD attack paths'], ['Impacket', 'Windows protocols'], ['NetExec', 'SMB and AD testing'], ['Mimikatz', 'Credential extraction'], ['Evil-WinRM', 'WinRM shell']] },
  { phase: 'Passwords and network', tools: [['Hydra', 'Online brute force'], ['John the Ripper', 'Password cracking'], ['Hashcat', 'GPU hash cracking'], ['Wireshark', 'Packet analysis'], ['Tcpdump', 'Packet capture'], ['Aircrack-ng', 'Wi-Fi auditing'], ['Bettercap', 'MITM framework'], ['Ligolo-ng', 'Tunneling and pivoting']] },
] as const;

export const TECHNIQUES = ['OWASP Top 10', 'SQL injection', 'XSS', 'Password spraying', 'Kerberoasting', 'AS-REP roasting', 'Pass-the-Hash', 'DCSync', 'Golden and Silver tickets', 'AMSI bypass', 'Linux privilege escalation', 'Windows privilege escalation', 'Pivoting and tunneling', 'Reverse shells', 'Lateral movement', 'Active Directory enumeration'];

// the road so far: main stops on the spine, detours bulge off it and rejoin
// links: [label, href, kind] where kind 'file' downloads a certificate and 'out' opens an issuer's page
// certificates and CTF results, each with what can be downloaded or checked
export interface Cert { title: string; issuer: string; when: string; result: string; detail?: string; ids: string[]; verify?: string; copyId?: string; files?: [string, string][] }
export const CERTS: Cert[] = [
  { title: 'CPENT', issuer: 'EC-Council', when: '10 Oct 2026', result: 'Certified', detail: 'Certified Penetration Testing Professional', ids: ['ECC9251076384'], verify: 'https://aspen.eccouncil.org/verify', copyId: 'ECC9251076384',
    files: [['Certificate', '/assets/certs/CPENT_Certificate_Farhan_Hussain.pdf']] },
  { title: 'SHINGEKI CTF 2026', issuer: 'Faseel Community', when: '12 Nov 2026', result: '1st place', detail: 'As a team, 2,950 of 3,550 points', ids: ['SHC26-A01', 'SHC26-0023'],
    files: [['Team certificate', '/assets/certs/SHINGEKI_CTF_2026_1st_Place_Team.pdf'], ['My certificate', '/assets/certs/SHINGEKI_CTF_2026_Participation_Farhan_Hussain.pdf']] },
  { title: 'HackTheWeb CTF 2026', issuer: 'Peshawar Pentesters', when: '05 Dec 2026', result: 'Participant', detail: 'Web security challenges', ids: ['HTW26-2CPV-2AVK'], verify: 'https://www.peshawarpentesters.org/verify?id=HTW26-2CPV-2AVK',
    files: [['Certificate', '/assets/certs/HackTheWeb_CTF_2026_Farhan_Hussain.pdf']] },
];

// a link on a journey card: [label, href, kind, id]. `id` is copied on click, for verify forms that ask for it
export type StopLink = [string, string, ('file' | 'out' | 'in')?, string?];
export type Lane = 'edu' | 'work' | 'ach';
// `now` marks what is happening at the moment (labelled "Currently"); `planned` has not started yet (its line is dashed)
// `fix`: [the part of the title that gets struck out, what replaces it]
// `short`: the one line shown before the card is opened; cards without it always show their full text
export type JCard = { lane: Lane; kicker: string; title: string; short?: string; body: string; meta?: string; links?: StopLink[]; now?: boolean; planned?: boolean; fix?: [string, string] };
export type JRow = { when: string; cards: JCard[]; fields?: boolean };
// the fields tried before security. depth: 3 went deep, 2 worked on it a bit, 1 barely started.
// It only sets how heavy the thread is on the line. `note` is the fact shown beside the name, `body` opens under it.
// `meta` is the small line under a title in the Journey: only for a fact the title and the year do not already say.
export type Field = { key: string; name: string; depth: 1 | 2 | 3; note: string; body: string };
export const JOURNEY_FIELDS: Field[] = [
  { key: 'fe', name: 'Front-end development', depth: 3, note: 'Responsive pages', body: 'Built with HTML, CSS, Bootstrap and JavaScript.' },
  { key: 'mk', name: 'Digital marketing', depth: 3, note: 'Two clients abroad', body: 'Ad campaigns for them and for local businesses, on Google Ads, Meta Ads and TikTok Ads.' },
  { key: 've', name: 'Video editing', depth: 3, note: 'DaVinci Resolve', body: 'Started on Premiere Pro, then After Effects, CapCut and most of the others. DaVinci Resolve is still what I open for my own edits.' },
  { key: 'gd', name: 'Graphic design', depth: 2, note: 'Photoshop and Canva', body: 'Worked on it a bit, enough to find my way around both.' },
  { key: 'gm', name: 'Game development', depth: 1, note: 'Godot, with a tutorial', body: 'My PC was not good enough for the bigger engines, so I tried Godot and followed a YouTube tutorial to make a game. Not for me either.' },
];
export const JOURNEY_START = { when: '2023', title: 'Matric', body: 'Finished school and went straight into intermediate.' };
export const JOURNEY: JRow[] = [
  { when: '2023 – 2025', fields: true, cards: [
    { lane: 'edu', kicker: 'Intermediate', meta: 'Intermediate', title: 'ICS, Al-Hayat College', short: 'Computer science, finished with 87%.', body: 'Computer science, finished with 87%. Outside class I kept trying other skills to see which one would stick.' },
    { lane: 'work', kicker: 'Alongside ICS', title: 'Five fields before security', short: 'Own projects and client work, before security.', body: 'My own projects and client work. I went deep into the first three, worked on design a bit, and barely got started with games.' },
  ] },
  { when: '2025', cards: [
    { lane: 'work', kicker: 'The one that stuck', title: "Fine. Let's try hacking.", fix: ['hacking.', 'penetration testing.'], body: 'Five fields in, none of them felt like mine, so I thought: why not hacking? Then I found out the corporate world calls it penetration testing. So I checked that out, and here I am.' },
  ] },
  { when: '2025 – now', cards: [
    { lane: 'work', kicker: 'Practice', title: 'Labs and public CTFs', short: 'TryHackMe, Hack The Box, PicoCTF, PortSwigger, Hacker101.', body: 'TryHackMe, Hack The Box, PicoCTF, PortSwigger and Hacker101. Every box I finished became a written report, and the repetitive parts became Python and Bash tools.' },
  ] },
  { when: '2026', cards: [
    { lane: 'work', kicker: 'Dec 2026 · 8 weeks · Remote', meta: '8 weeks, remote', title: 'Cybersecurity Intern, Falcon Nova Solutions', now: true, short: 'Remote, 8 weeks, started 14 Dec 2026.', body: 'Started on 14 December 2026. I support the security team with assessments, vulnerability testing, monitoring and reporting, and security documentation.' },
    { lane: 'ach', kicker: 'Oct 2026', meta: 'October', title: 'CPENT certified', body: 'EC-Council Certified Penetration Testing Professional.',
      links: [['Certificate', '/assets/certs/CPENT_Certificate_Farhan_Hussain.pdf', 'file'], ['Verify', 'https://aspen.eccouncil.org/verify', 'out', 'ECC9251076384']] },
    { lane: 'ach', kicker: 'Nov 2026', meta: 'November', title: '1st place, SHINGEKI CTF', body: 'As a team at SHINGEKI CTF 2026 (Faseel Community), 2,950 of 3,550 points.',
      links: [['Team certificate', '/assets/certs/SHINGEKI_CTF_2026_1st_Place_Team.pdf', 'file'], ['My certificate', '/assets/certs/SHINGEKI_CTF_2026_Participation_Farhan_Hussain.pdf', 'file']] },
    { lane: 'ach', kicker: 'Dec 2026', meta: 'December', title: 'HackTheWeb CTF', body: 'A web security CTF run by Peshawar Pentesters.',
      links: [['Certificate', '/assets/certs/HackTheWeb_CTF_2026_Farhan_Hussain.pdf', 'file'], ['Verify', 'https://www.peshawarpentesters.org/verify?id=HTW26-2CPV-2AVK', 'out']] },
  ] },
  { when: 'Next', cards: [
    { lane: 'edu', kicker: '2027', title: "Bachelor's degree", planned: true, meta: '2027', body: 'Starting university at The Islamia University of Bahawalpur.' },
    { lane: 'work', kicker: 'Next', title: 'Open to work', planned: true, short: 'Junior penetration testing roles.', body: 'I am looking for a junior penetration testing role. I have one to two years of hands-on offensive security practice, and now team experience too.' },
  ] },
];

export const CONTACT_FACTS = [
  ['Availability', 'Full-time, immediately'],
  ['Location', 'Remote, or on-site in Pakistan; open to relocation'],
  ['Languages', 'English (advanced), Urdu (fluent)'],
  ['Interested in', 'Web and API security, Active Directory, bug bounty'],
];

// difficulty colours: muted, readable on paper, ordered light to serious
export const DIFFICULTY_ORDER = ['Very Easy', 'Easy', 'Medium', 'Hard', 'Insane', 'Challenge'];
export const DIFF_TONE: Record<string, string> = {
  'Very Easy': '#5f7a8c',
  Easy: '#3f6e8c',
  Medium: '#a8642a',
  Hard: '#9e1b2c',
  Insane: '#6d1020',
  Challenge: '#6b5a2e',
};
export const toneOf = (d?: string | null) => DIFF_TONE[d ?? ''] ?? '#5f7a8c';

// the home-page ledger: mostly harder rooms, a couple of easy ones, newest first within each tier
export function ledger(size = 8, easySlots = 2) {
  const rank: Record<string, number> = { Insane: 5, Hard: 4, Medium: 3, Challenge: 2, Easy: 1, 'Very Easy': 0 };
  const isEasy = (w: Writeup) => (rank[w.difficulty ?? ''] ?? 2) <= 1;
  const hard = writeups.filter((w) => !isEasy(w)).sort((a, b) => (rank[b.difficulty ?? ''] ?? 2) - (rank[a.difficulty ?? ''] ?? 2) || (b.date ?? '').localeCompare(a.date ?? ''));
  const easy = writeups.filter(isEasy);
  return [...hard.slice(0, size - easySlots), ...easy.slice(0, easySlots)];
}

export const fmtDate = (d?: string | null) =>
  d ? new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) : '';

// tool names as their projects write them (the writeups are free text, so this tidies the casing)
const TOOL_CASE: Record<string, string> = {
  nmap: 'Nmap', rustscan: 'RustScan', feroxbuster: 'Feroxbuster', gobuster: 'Gobuster', ffuf: 'FFUF', sqlmap: 'SQLMap', wpscan: 'WPScan',
  netcat: 'Netcat', nc: 'Netcat', curl: 'cURL', ssh: 'SSH', ftp: 'FTP', smbclient: 'SMBClient', smbmap: 'SMBMap', tshark: 'TShark',
  tcpdump: 'Tcpdump', gdb: 'GDB', hashcat: 'Hashcat', hydra: 'Hydra', linpeas: 'LinPEAS', searchsploit: 'SearchSploit', cewl: 'CeWL',
  'enum4linux': 'Enum4linux', steghide: 'Steghide', stegseek: 'Stegseek', exiftool: 'ExifTool', binwalk: 'Binwalk', objdump: 'Objdump',
  readelf: 'Readelf', strings: 'Strings', ltrace: 'Ltrace', checksec: 'Checksec', docker: 'Docker', sqlite3: 'SQLite3', perl: 'Perl',
  bash: 'Bash', python: 'Python', python3: 'Python3', wget: 'Wget', find: 'Find', file: 'File', gpg: 'GPG', gcc: 'GCC', jq: 'jq', xxd: 'xxd',
};
export function toolName(raw: string) {
  // only the first word of each part is a tool name; asides in brackets and commands with flags stay as typed
  const asides: string[] = [];
  const flat = raw.replace(/\([^)]*\)/g, (g) => `\u0000${asides.push(g) - 1}\u0000`);
  return flat.split(/(\s[/+]\s|,\s)/).map((part) => {
    if (/\s-{1,2}\w/.test(part) || /^\s[/+]\s$|^,\s$/.test(part)) return part;
    return part.replace(/^([A-Za-z][\w.-]*)/, (w) => TOOL_CASE[w.toLowerCase()] ?? (/2john$/i.test(w) || w.includes('.') ? w : w[0].toUpperCase() + w.slice(1)));
  }).join('').replace(/\u0000(\d+)\u0000/g, (_, i) => asides[Number(i)]);
}
