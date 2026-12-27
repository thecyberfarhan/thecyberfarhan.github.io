import { toolName } from '../data/site';

// The one line beside each writeup and project in the lists, and at the top of its page. Written from the
// TL;DR or README itself, short enough to stay on one line at 1280 pixels (about 56 characters).
// A writeup's line also opens the description of its page, here and on the main site, for search engines and link previews.
// What search engines and previews say about a project is in src/data/project-seo.ts.
// Something new works without an entry here: it gets the start of its own text until a line is written.
export const WRITEUP_LINES: Record<string, string> = {
  'retro-writeup-md': 'A blog post gives away the WordPress password.',
  differentctf: 'One shared folder turns a dead upload into a shell.',
  enterprise: 'A password left on GitHub, then a writable service.',
  operationendgame: 'Anonymous LDAP to Domain Admin, account by account.',
  razorblack: 'An open NFS share leads to the whole domain.',
  startup: 'Upload a shell over FTP, open it in the browser.',
  uraniumctf: 'A cron job runs any attachment with the right name.',
  ra: "A staff photo's file name answers the reset question.",
  takeoff: 'Template injection in a PDF leaks the signing token.',
  anonymousplayground: 'A cookie, a cipher, an overflow and a tar wildcard.',
  relevant: 'A writable SMB share that the web server runs.',
  ultratech: 'Command injection in a ping API, then Docker to root.',
  wekor: 'SQL injection in a coupon field opens WordPress.',
  internal: 'WordPress first, then a Jenkins hidden in a container.',
  jackpot: "Reverse an ATM's activation code and empty the vault.",
  overpass: 'Any cookie at all unlocks the admin page.',
  unified: 'Log4Shell in UniFi, then MongoDB with no password.',
  oopsie: 'Change one cookie and become the admin.',
  vaccine: 'A cracked ZIP, a cracked hash, then SQL injection.',
  cap: "Someone else's network capture holds the password.",
  archetype: 'An open backups share holds the SQL Server login.',
  brooklynninenine: "Jake's weak password, then sudo less to root.",
  red: 'File inclusion, with a rival who kills my shells.',
  anonymous: 'Overwrite a scheduled script over anonymous FTP.',
  billing: 'One request to MagnusBilling, then fail2ban to root.',
  chillhack: 'The command filter forgot about find.',
  ignite: 'Fuel CMS names itself, and the exploit is public.',
  basicpentesting: 'Weak passwords, from SMB names to an SSH key.',
  tomghost: 'Ghostcat reads the SSH login out of Tomcat.',
  boilerctf: 'A decoy in robots.txt, and SSH on port 55007.',
  mrrobot: 'robots.txt gives away a key and a wordlist.',
  watcher: 'Six hops from www-data to root, seven flags.',
  blog: 'WordPress 5.0, and a checker that trusts a variable.',
  silverplatter: 'Change a message ID and read the SSH login.',
  team: "File inclusion finds Dale's SSH key in a comment.",
  cyborg: 'An exposed Squid password opens the backups.',
  publisher: 'Slip past AppArmor with one line of Perl.',
  source: 'Webmin shipped with a backdoor. One run, root.',
  wgel: 'A public .ssh folder, and a wget that reads as root.',
  fowsniff: 'Leaked passwords open a mailbox with the SSH login.',
  anonforce: 'FTP serves the whole disk, shadow backup included.',
  mustacchio: 'A forgotten backup, XXE, and a hijacked tail.',
  w1seguy: 'Known plaintext gives up the XOR key.',
  bountyhacker: 'FTP hands over the username and the wordlist.',
  bruteit: 'A username in a comment, a key behind the login.',
  lianyu: 'Repair a broken PNG to find the SSH password.',
  rootme: '.php is blocked, .phtml is not.',
  cyberheros: 'The whole login sits in the page source.',
  neighbour: 'Change guest to admin in the URL. That is all.',
  picklerick: 'Username in a comment, password in robots.txt.',
  simplectf: 'SQL injection in an old CMS, then sudo vim.',
  '0day': 'Shellshock for the shell, an old kernel for root.',
};

export const PROJECT_LINES: Record<string, string> = {
  airkit: 'Checks the Wi-Fi around you for weak security.',
  apicheck: 'Read-only checks for web and API misconfigurations.',
  authzcheck: 'Proves broken access control across users and roles.',
  idorproof: 'Proves broken access control between two users.',
  isitatrap: 'Paste a job offer, find out if it is a scam.',
  reconkit: 'Recon for a host or a list, in one clean report.',
  resumap: 'nmap scans that pick up where they stopped.',
  scry: 'Shows what one Allow click or login gives away.',
  surfaceproof: 'Proves which parts of an Android app can be exploited.',
  arjun: 'Finds hidden HTTP parameters.',
  corsy: 'Finds CORS mistakes.',
  'jwt-tool': 'Tests and attacks JSON Web Tokens.',
  'king-phisher': 'Phishing campaigns for security awareness tests.',
  paramspider: 'Collects URL parameters from the Wayback Machine.',
  sherlock: 'Finds a username across hundreds of sites.',
  'lab-reports': 'Pentest reports from my own lab.',
  'caelestia-pentest-dotfiles': 'My pentest desktop and terminal, ready to copy.',
  'mlbb-linux': 'Mobile Legends on Linux, with keyboard and mouse.',
  'Virtual-Env Manager': 'Looks after my Python virtual environments.',
};

const MAX = 90;
const plain = (html: string) => html.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

// the first sentence, or as much of it as makes sense alone; never cut with dots
function opening(html: string) {
  const first = /^.*?[.!?](?=\s+["'(]?[A-Z0-9]|$)/.exec(plain(html))?.[0] ?? plain(html);
  if (first.length <= MAX) return first;
  for (const stop of ['; ', ': ', ', and ', ', so ', ', which ', ', but ', ', ', ' and ']) {
    const at = first.slice(0, MAX).lastIndexOf(stop);
    if (at > 30) return first.slice(0, at) + '.';
  }
  return first;
}
export const writeupLine = (w: { slug: string; tldrHtml: string }) => WRITEUP_LINES[w.slug] ?? opening(w.tldrHtml);
export const projectLine = (p: { slug?: string; name: string; tagline: string }) => PROJECT_LINES[p.slug ?? p.name] ?? opening(p.tagline);

// the description: the line, then what a stranger needs to know about the page
export function writeupAbout(w: { slug: string; tldrHtml: string; title: string; platform: string; difficulty: string | null; tools: string[] }) {
  const tools = [...new Set(w.tools.map((t) => toolName(t.split(/\s*[(/+]/)[0].trim())))].filter((t) => /^[\w.-]{3,16}$|^John the Ripper$|^Burp Suite$/.test(t) && !/^CVE|shell|^(browser|file|osint|base64|strings|find|nano|ssh|ftp)$/i.test(t)).slice(0, 3);
  const used = tools.length > 1 ? ` with ${tools.slice(0, -1).join(', ')} and ${tools.at(-1)}` : '';
  const line = writeupLine(w), box = `${w.title} on ${w.platform}${w.difficulty ? ` (${w.difficulty})` : ''}, solved step by step`;
  // search engines and previews show about 160 characters, so a long line costs the tools first
  return [`${line} ${box}${used}.`, `${line} ${box}.`, `${box}${used}.`].find((t) => t.length <= 160) ?? `${box}.`;
}
