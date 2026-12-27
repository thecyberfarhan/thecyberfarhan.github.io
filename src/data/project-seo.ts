// What search engines and link previews say about each project, on the main site and on /minimal/.
//   title  what it is, in the words somebody would search for. The page title becomes "name: title | Farhan Hussain",
//          so keep all of it under about 65 characters
//   about  the description: one or two plain sentences, 160 characters at most, only what the README backs up
//   card   the big line on the preview picture, about 45 characters
// A new project works without an entry: it gets a title from its kind and a description from its README's tagline.
// The build names every project that still waits for its own lines.
import { syncedProjects, KIND_LABEL } from './site';

type Seo = { title: string; about: string; card: string };
type P = { slug: string; name: string; tagline: string; kind: string; upstream?: string | null };

const PROJECT_SEO: Record<string, Seo> = {
  authzcheck: {
    title: 'BOLA and BFLA testing tool',
    about: "Finds broken access control in APIs by replaying several users' requests against each other. A finding only counts as confirmed with proof in hand.",
    card: 'Proves broken access control in APIs',
  },
  surfaceproof: {
    title: 'Android exported component tester',
    about: "Tests an Android app's exported components, deep links and WebViews by sending real intents over adb, and shows which ones can really be abused.",
    card: 'Proves which Android components can be abused',
  },
  scry: {
    title: 'phishing awareness training lab',
    about: 'A phishing and social engineering lab for your own machine or local network. It shows what one Allow or one login gives away. Authorized training only.',
    card: 'What one click on Allow gives away',
  },
  airkit: {
    title: 'Wi-Fi security auditor',
    about: "Wi-Fi security auditor for networks you own or may test: checks your adapter, reads each network's security and keeps the aircrack-ng steps behind a gate.",
    card: 'Checks the Wi-Fi around you for weak security',
  },
  apicheck: {
    title: 'API misconfiguration checker',
    about: 'Read-only checks for web and API misconfigurations: security headers, cookies, CORS, leftover files, GraphQL introspection, TLS and open endpoints.',
    card: 'Finds web and API misconfigurations',
  },
  idorproof: {
    title: 'IDOR and BOLA scanner',
    about: "Proves IDOR and broken object-level authorization by replaying one user's requests with another user's ids. Its successor is authzcheck.",
    card: "Proves one user can read another user's data",
  },
  isitatrap: {
    title: 'job offer scam checker',
    about: "Paste a job or internship offer and find out if it's a scam: the wording, the age of the company's domain, and what the coding-test repo runs.",
    card: 'Paste a job offer, find out if it is a scam',
  },
  reconkit: {
    title: 'port scan and recon tool',
    about: 'Scans ports, detects services and TLS, probes HTTP and finds subdomains for one host or a whole list, in one Markdown or JSON report. Plain Python.',
    card: 'Ports, headers and subdomains in one report',
  },
  resumap: {
    title: 'resume interrupted nmap scans',
    about: 'nmap port scans that pick up where they stopped. Same options, same results, but Ctrl+C, a crash or a dropped VPN no longer costs you the scan.',
    card: 'nmap scans that pick up where they stopped',
  },
  arjun: {
    title: 'HTTP parameter finder, fixed fork',
    about: 'My fork of Arjun, which finds hidden HTTP parameters with a large wordlist. What was broken, how I fixed it and how to use it.',
    card: 'Discovers hidden HTTP parameters',
  },
  corsy: {
    title: 'CORS scanner, fixed fork',
    about: "My fork of Corsy, a CORS misconfiguration scanner. Parallel scans no longer mix up each other's headers. What I fixed and how to use it.",
    card: 'Scans for CORS misconfigurations',
  },
  'jwt-tool': {
    title: 'JWT testing tool, fixed fork',
    about: 'My fork of jwt_tool, for testing and attacking JSON Web Tokens. It no longer crashes on its first run with Python 3.14. What I fixed and how to use it.',
    card: 'Tests and attacks JSON Web Tokens',
  },
  'king-phisher': {
    title: 'working fork for Python 3.12+',
    about: 'My fork of King Phisher, a phishing toolkit for security awareness tests. The mail server is rebuilt, so it runs on Python 3.12 and newer.',
    card: 'Phishing toolkit, revived on modern Python',
  },
  paramspider: {
    title: 'Wayback URL parameters, fixed fork',
    about: 'My fork of ParamSpider, which collects URL parameters from the Wayback Machine without touching the target. What I fixed and how to use it.',
    card: 'Mines Wayback URLs for fuzzing parameters',
  },
  sherlock: {
    title: 'username search, fixed fork',
    about: 'My fork of Sherlock, which finds a username across hundreds of sites. It tells a confident hit from a false positive. What I fixed and how to use it.',
    card: 'Username OSINT with false-positive filtering',
  },
  'lab-reports': {
    title: 'sample penetration test report',
    about: 'Penetration test reports from my own isolated lab, against apps built to be broken, starting with DVWA. Findings, evidence, risk ratings and fixes.',
    card: 'Professional pentest reports from my lab',
  },
  'caelestia-pentest-dotfiles': {
    title: 'Arch pentest VM',
    about: 'Dotfiles for an Arch Linux pentest VM: Hyprland with the Caelestia shell, and a foot, fish and tmux terminal for CTFs. Colours follow the wallpaper.',
    card: 'My pentest desktop and terminal, ready to copy',
  },
  'mlbb-linux': {
    title: 'play Mobile Legends on Linux',
    about: 'Play Mobile Legends: Bang Bang on Linux with a keyboard and mouse, the way BlueStacks does it on Windows. Runs in Waydroid, with KDE Plasma integration.',
    card: 'Mobile Legends on Linux with keyboard and mouse',
  },
};

const waiting = syncedProjects.filter((p) => !PROJECT_SEO[p.slug]).map((p) => p.slug);
if (waiting.length) console.warn(`[project-seo] no title, description and card line yet in src/data/project-seo.ts: ${waiting.join(', ')}`);

const MAX = 160;
/** At most 160 characters, ending where a sentence or a part of it ends. Never cut with dots. */
export function whole(text: string, max = MAX) {
  const t = text.replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  const head = t.slice(0, max);
  const sentence = Math.max(head.lastIndexOf('. '), head.lastIndexOf('? '), head.lastIndexOf('! '));
  if (sentence > 60) return head.slice(0, sentence + 1);
  const part = Math.max(...['; ', ': ', ', '].map((s) => head.lastIndexOf(s)));
  return `${head.slice(0, part > 60 ? part : head.lastIndexOf(' '))}.`;
}

// a fork is somebody else's tool: without an upstream it is his own, whatever the README forgot to say
export const isFork = (p: P) => p.kind === 'Fork' && !!p.upstream;
const NOUN: Record<string, string> = { Original: 'security tool', Fork: 'security tool', 'Field note': 'field notes', Personal: 'personal project' };

export const projectTitle = (p: P) => `${p.name}: ${PROJECT_SEO[p.slug]?.title ?? (isFork(p) ? 'fixed fork' : NOUN[p.kind] ?? (KIND_LABEL[p.kind] ?? p.kind).toLowerCase())}`;
export const projectAbout = (p: P) => PROJECT_SEO[p.slug]?.about ?? whole(p.tagline);
// the picture shrinks its type for a long line, so the fallback is the tagline's whole first sentence
export const projectCard = (p: P) => PROJECT_SEO[p.slug]?.card ?? /^.*?[.!?](?=\s|$)/.exec(p.tagline)?.[0] ?? p.tagline;
