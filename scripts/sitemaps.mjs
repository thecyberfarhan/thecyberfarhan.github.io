// The sitemaps, written from the finished pages at the end of every build, so a new page or section is in them by itself.
// A page is listed when its canonical link is its own address and it is not marked noindex: that is Google's rule (only the address
// you want to see in the results), and it keeps out /old/, /vault/ and the copies under /minimal/.
// The names are deliberate. Search Console kept saying "Couldn't fetch" for a valid sitemap.xml, sitemap-index.xml and sitemap.txt, which
// others on GitHub Pages report too and got past with another file name: github.com/orgs/community/discussions/199426
// Submitted in Search Console: the four files below. They never need to be submitted again.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, relative } from 'node:path';

const INDEX = 'all-sitemaps.xml', FILES = { writeups: 'writeups-sitemap.xml', projects: 'projects-sitemap.xml', pages: 'pages-sitemap.xml' };
const HEAD = '<?xml version="1.0" encoding="UTF-8"?>\n', NS = 'xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"';
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
const row = (tag, loc, date) => `  <${tag}>\n    <loc>${esc(loc)}</loc>\n${date ? `    <lastmod>${date}</lastmod>\n` : ''}  </${tag}>\n`;
const data = (name) => JSON.parse(readFileSync(new URL(`../src/data/${name}.json`, import.meta.url), 'utf8'))[name];
const newest = (dates) => dates.filter(Boolean).sort().pop();

export default function sitemaps() {
  let site = '';
  return {
    name: 'sitemaps',
    hooks: {
      'astro:config:done': ({ config }) => { site = config.site.replace(/\/$/, ''); },
      'astro:build:done': ({ dir, logger }) => {
        const root = fileURLToPath(dir), writeups = data('writeups'), projects = data('projects'), day = (d) => d?.slice(0, 10);
        // Google only trusts lastmod when it is true, so a page without a known date gets none
        const dates = new Map([...writeups.map((w) => [`/writeups/${w.slug}.html`, day(w.date)]), ...projects.map((p) => [`/projects/${p.slug}.html`, day(p.pushedAt)])]);
        dates.set('/writeups/', newest(writeups.map((w) => day(w.date)))); dates.set('/projects/', newest(projects.map((p) => day(p.pushedAt))));
        dates.set('/', newest([dates.get('/writeups/'), dates.get('/projects/')]));
        // tools with an address of their own on this host, built from their own repository. They need a canonical link to themselves
        for (const slug of ['isitatrap']) dates.set(`/${slug}/`, day(projects.find((p) => p.slug === slug)?.pushedAt));
        const lists = { writeups: [], projects: [], pages: ['/isitatrap/'] };
        for (const f of readdirSync(root, { recursive: true, withFileTypes: true })) {
          if (!f.isFile() || !f.name.endsWith('.html')) continue;
          const file = join(f.parentPath, f.name), path = '/' + relative(root, file).replaceAll('\\', '/').replace(/(^|\/)index\.html$/, '$1'), html = readFileSync(file, 'utf8');
          const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1], robots = html.match(/<meta name="robots" content="([^"]+)"/)?.[1] ?? '';
          if (canonical !== site + path || /noindex/.test(robots)) continue;
          lists[/^\/(writeups|projects)\//.exec(path)?.[1] ?? 'pages'].push(path);
        }
        // a page that silently drops out of the sitemap is worse than a build that stops
        const all = new Set(Object.values(lists).flat()), lost = [...dates.keys()].filter((p) => !all.has(p));
        if (lost.length) throw new Error(`missing from the sitemaps: ${lost.join(', ')}`);
        for (const [name, paths] of Object.entries(lists)) writeFileSync(join(root, FILES[name]), `${HEAD}<urlset ${NS}>\n${paths.sort().map((p) => row('url', site + p, dates.get(p))).join('')}</urlset>\n`);
        writeFileSync(join(root, INDEX), `${HEAD}<sitemapindex ${NS}>\n${Object.entries(lists).map(([n, paths]) => row('sitemap', `${site}/${FILES[n]}`, newest(paths.map((p) => dates.get(p))))).join('')}</sitemapindex>\n`);
        logger.info(Object.entries(lists).map(([n, l]) => `${l.length} ${n}`).join(', '));
      },
    },
  };
}
