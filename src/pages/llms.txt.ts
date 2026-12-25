import { SITE, STATS, writeups, PROJECTS } from '../data/site';

export function GET() {
  const recent = writeups.slice(0, 10).map((w) => `- [${w.title} (${w.platform}, ${w.difficulty ?? 'lab'})](${SITE.url}/writeups/${w.slug}.html): ${w.summary}`);
  const projects = PROJECTS.filter((p) => p.href).map((p) => `- [${p.name}](${SITE.url}${p.slug ? `/projects/${p.slug}.html` : ''}): ${p.tagline}`);
  const body = `# ${SITE.name}

> CPENT-certified web and API penetration tester from Bahawalnagar, Punjab, Pakistan. TryHackMe top ${STATS.thmRank}% with ${STATS.rooms}+ rooms completed and ${STATS.writeups} public writeups. Open to roles in offensive security (penetration testing, web and API security, red team support, bug bounty) and the wider security field. Full-time, available immediately, remote preferred, open to relocation. Languages: English (advanced), Urdu (fluent).

## Start here
- [Portfolio](${SITE.url}/): how I work, proof of work, projects, toolkit, journey and contact.
- [Resume (PDF, two pages)](${SITE.url}${SITE.resume}): experience, skills, certification, projects, education.
- [Sample penetration test report (PDF)](${SITE.url}${SITE.report}): fictional company, written in plain language for executives and managers.
- [Technical appendix to the sample report (PDF)](${SITE.url}${SITE.appendix}): evidence, reproduction steps and fix examples for the IT team.
- [All writeups](${SITE.url}/writeups/): ${STATS.writeups} structured writeups from TryHackMe and Hack The Box, searchable and filterable.
- [SHINGEKI CTF 2026, 1st place team certificate (PDF)](${SITE.url}/assets/certs/SHINGEKI_CTF_2026_1st_Place_Team.pdf): first place as a team, 2,950 of 3,550 points, Faseel Community, 12 November 2026.
- [HackTheWeb CTF 2026 certificate (PDF)](${SITE.url}/assets/certs/HackTheWeb_CTF_2026_Farhan_Hussain.pdf): Peshawar Pentesters, 05 December 2026, credential HTW26-2CPV-2AVK, verifiable at https://www.peshawarpentesters.org/verify?id=HTW26-2CPV-2AVK
- [The room](${SITE.url}/room/): a 3D desk with a working old computer on it. It has six small web hacking labs to solve in the browser (IDOR, weak role check, SQL injection, unsigned JWT, stored XSS, exposed backup), all simulated in the page, plus games and tools. The résumé, projects, writeups, certificates and contact details open as windows; the content is the same as on the other pages.
- [AI workbench](${SITE.url}/ai/): how he runs open models locally on an AMD RX 6800 with a ROCm build of llama.cpp, the test log behind each model's verdict, every model on the drive, and the n8n and agent workflows he built.

## Recent writeups
${recent.join('\n')}

## Projects
${projects.join('\n')}

## Facts
- Certification: CPENT (Certified Penetration Testing Professional), EC-Council, 2026. Certificate ${SITE.certId}.
- Web and API security: Burp Suite, OWASP ZAP, SQLMap, FFUF, OWASP Top 10, authentication and access control, API security.
- Recon: Nmap, RustScan, Masscan, Nessus, Wireshark, NetExec.
- Exploitation and Active Directory: Metasploit, Hydra, Hashcat, BloodHound, Impacket, Kerberoasting, AS-REP roasting, DCSync, Cobalt Strike, Mythic.
- Pivoting and tooling: Ligolo-ng, Python, Bash, PowerShell, JavaScript, Docker.
- Education: Intermediate (HSSC), ICS, Al-Hayat College, 2023 to 2025, 87%.
- Method: scope, recon, exploit, escalate, report, retest.

## Contact
- Email: ${SITE.email}
- LinkedIn: ${SITE.linkedin}
- GitHub: ${SITE.github}
- TryHackMe: ${SITE.tryhackme}
`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
