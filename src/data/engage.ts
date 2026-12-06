// One made-up engagement against "Acme", told in the six steps. The map is a 900 x 900 box: the internet on the
// left, the edge in the middle, the internal network on the right. The path has the dead ends a real test has.
export type Pt = { x: number; y: number };
export const N: Record<string, Pt & { label: string; note?: string; zone: 'net' | 'edge' | 'int' | 'oos' }> = {
  me: { x: 110, y: 300, label: 'ME', zone: 'net' },
  cdn: { x: 110, y: 590, label: 'CDN', note: 'out of scope', zone: 'oos' },
  pay: { x: 110, y: 740, label: 'PAYMENTS', note: 'out of scope', zone: 'oos' },
  www: { x: 330, y: 150, label: 'www', note: '443', zone: 'edge' },
  app: { x: 490, y: 240, label: 'app · login', note: '443', zone: 'edge' },
  api: { x: 330, y: 350, label: 'api · orders', note: '443', zone: 'edge' },
  mail: { x: 490, y: 450, label: 'mail', note: '25, 443', zone: 'edge' },
  vpn: { x: 330, y: 560, label: 'vpn', note: '443', zone: 'edge' },
  stg: { x: 490, y: 690, label: 'staging', note: '22, 8080', zone: 'edge' },
  jen: { x: 700, y: 260, label: 'jenkins', zone: 'int' },
  db: { x: 810, y: 400, label: 'db', zone: 'int' },
  bak: { x: 690, y: 540, label: 'backups', zone: 'int' },
  dc: { x: 790, y: 700, label: 'dc01', zone: 'int' },
};
export const EDGE = ['www', 'app', 'api', 'mail', 'vpn', 'stg'];
export const LINKS: [string, string][] = [['www', 'app'], ['app', 'api'], ['mail', 'vpn'], ['api', 'db'], ['jen', 'bak'], ['bak', 'dc'], ['jen', 'dc'], ['db', 'bak']];
// the way in, hop by hop: staging gives the key, the key opens the API, the API reaches inside
export const PATH: [string, string][] = [['me', 'stg'], ['me', 'api'], ['api', 'jen'], ['jen', 'bak'], ['bak', 'dc']];
export const FIND = [
  { at: 'stg', id: 'F-01', sev: 'HIGH', dx: -150, dy: 44 },
  { at: 'api', id: 'F-02', sev: 'CRITICAL', dx: -178, dy: 40 },
  { at: 'jen', id: 'F-03', sev: 'CRITICAL', dx: -86, dy: -78 },
  { at: 'bak', id: 'F-04', sev: 'CRITICAL', dx: -196, dy: 34 },
];
export const HELD = [{ at: 'app', text: 'LOCKOUT HELD', left: true }, { at: 'vpn', text: 'MFA HELD', left: false }];

// what happens in each step, as short notes beside the map
export const LOG: string[][] = [
  ['Scope signed: acme.example and its internal 10.0.0.0/16', 'Out of scope: the payment provider and the CDN', 'Rules agreed: no denial of service, a fixed testing window'],
  ['Subdomain enumeration: six hosts answer', 'staging.acme.example: forgotten, and still public', 'Open ports across the edge: 22, 25, 443, 8080'],
  ['Password spray on the login: locked out after five tries. Good.', 'VPN: MFA on every account. Good.', 'staging: /.git downloads in full, an API key sits in the config', 'API: /orders/1045 returns another customer\'s order'],
  ['The API\'s import-from-URL feature fetches internal addresses', 'Jenkins on the inside: its script console needs no login', 'Backups share: an old admin password in a script', 'dc01: domain admin'],
  ['Four findings: three critical, one high', 'Each one with evidence, a risk rating and the exact fix', 'What held up goes in too: the lockout and the MFA'],
  ['Fixes shipped, every step replayed', 'The old way in now stops at the first hop', 'Closed.'],
];
