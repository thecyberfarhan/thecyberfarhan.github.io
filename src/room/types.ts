export interface WriteupLite { slug: string; title: string; platform: string; level: string; date: string; summary: string; tone: string; focus?: string; steps?: string[]; tools: string[]; lesson: string }
export interface ProjectLite { slug?: string; name: string; tagline: string; kind: string; group: string; language: string; status: string; href?: string; area?: string; upstream?: string; fixes?: number; tests?: number }
export interface CertLite { title: string; issuer: string; when: string; result: string; detail?: string; ids: string[]; verify?: string; copyId?: string; files?: [string, string][] }
export interface RoomData {
  name: string; role: string; focus: string; email: string; resume: string; report: string; appendix: string; linkedin: string; github: string; tryhackme: string; writeupsRepo: string;
  statement: string; thmRank: number; rooms: number; top: string[];
  method: { n: string; name: string; title: string; body: string }[];
  certs: CertLite[]; projects: ProjectLite[]; writeups: WriteupLite[];
  now: { title: string; until?: string }[]; next: string[]; latest?: { name: string; slug: string; when: string };
  skills: { phase: string; tools: string[] }[]; techniques: string[]; stack: string[]; facts: [string, string][];
  ai: { rig: [string, string][]; drivers: { name: string; outcome: string }[] };
  timeline: { when: string; kicker: string; title: string; body: string; now?: boolean; planned?: boolean; lane: string }[];
}
