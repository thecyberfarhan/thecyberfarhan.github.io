import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { readFileSync, copyFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { validateCharacter } from '@bible-strong/avatar-core';

// Scout's character is checked here with the real validator, so the browser bundle can skip it
const scout = validateCharacter(JSON.parse(readFileSync(new URL('./src/data/scout.avatar.json', import.meta.url), 'utf8')));
if (!scout.ok) throw new Error(`scout.avatar.json is invalid: ${JSON.stringify(scout.errors[0])}`);

// writeup dates for the sitemap's lastmod, so search engines see which pages actually changed
const writeupDates = Object.fromEntries(JSON.parse(readFileSync(new URL('./src/data/writeups.json', import.meta.url), 'utf8')).writeups.map((w) => [w.slug, w.date]));
const newestWriteup = Object.values(writeupDates).filter(Boolean).sort().pop();

// project dates for the same reason, keyed by slug; the home page and the projects hub both
// change whenever a project is added or its README is updated
const projectDates = Object.fromEntries(JSON.parse(readFileSync(new URL('./src/data/projects.json', import.meta.url), 'utf8')).projects.map((p) => [p.slug, p.pushedAt]));
const newestProject = Object.values(projectDates).filter(Boolean).sort().pop();
const newestOverall = [newestWriteup, newestProject].filter(Boolean).sort().pop();

// the sections that are folders with an index page (/ai/, /lab/ ...); every other page is a single .html file.
// A new section needs adding here, or the sitemap will point at /name.html, which does not exist
const SECTION_INDEXES = ['/ai', '/lab', '/projects', '/room', '/writeups', '/minimal', '/minimal/achievements'];

export default defineConfig({
  site: 'https://thecyberfarhan.github.io',
  trailingSlash: 'ignore',
  // 'preserve' keeps the old public URLs exactly (writeups/internal.html), which
  // scheduled LinkedIn posts and search results already point at
  build: { format: 'preserve' },
  // Doherty threshold: a page that answers within ~400 ms keeps people in flow. Hovering (or touching)
  // a link starts loading the next page, so by the time the click lands it is usually already there
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  // a Content Security Policy on every page (as a <meta>, since GitHub Pages cannot set headers):
  // scripts only from this site or with a build-time hash, nothing loaded from anywhere else.
  // Styles allow inline because components pass colours through style="--tone: ..." attributes.
  security: {
    csp: {
      directives: [
        "default-src 'self'",
        "img-src 'self' data: blob:",
        "font-src 'self' data:",
        "connect-src 'self'",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
        "manifest-src 'self'",
        "worker-src 'self'",
        'upgrade-insecure-requests',
      ],
      styleDirective: { resources: ["'self'", "'unsafe-inline'"] },
    },
  },
  vite: {
    resolve: { alias: [{ find: /^ajv\/dist\/2020\.js$/, replacement: fileURLToPath(new URL('./src/shims/ajv-noop.js', import.meta.url)) }] },
  },
  integrations: [
    sitemap({
      // /minimal/ repeats the main pages in plain text and points its canonical links at them; only its home and
      // its achievements page stand on their own
      filter: (page) => !/\/vault\/?$/.test(page) && !/\/minimal\/(?!achievements\/?$)./.test(page),
      // with format 'preserve' the sitemap drops ".html" and index slashes; write each URL
      // the way the page's canonical link does, so search engines see one address per page
      serialize(item) {
        const url = new URL(item.url);
        if (url.pathname !== '/') {
          const p = url.pathname.replace(/\/$/, '');
          url.pathname = SECTION_INDEXES.includes(p) ? p + '/' : p + '.html';
        }
        item.url = url.href;
        // a writeup changed when it was written; the home page and the hub change whenever a writeup is added
        const writeupSlug = url.pathname.match(/^\/writeups\/([^/]+)\.html$/)?.[1];
        const projectSlug = url.pathname.match(/^\/projects\/([^/]+)\.html$/)?.[1];
        const date = writeupSlug ? writeupDates[writeupSlug]
          : projectSlug ? projectDates[projectSlug]
          : url.pathname === '/' ? newestOverall
          : url.pathname === '/writeups/' ? newestWriteup
          : url.pathname === '/projects/' ? newestProject
          : undefined;
        if (date) item.lastmod = new Date(date + 'T12:00:00Z').toISOString();
        return item;
      },
    }),
    // the old site published /sitemap.xml and Search Console still points there, so keep that address
    {
      name: 'sitemap-alias',
      hooks: {
        'astro:build:done': ({ dir }) => {
          copyFileSync(new URL('sitemap-0.xml', dir), new URL('sitemap.xml', dir));
          // the same URLs as a plain-text sitemap (one per line). Google Search Console often refuses to read
          // XML sitemaps on GitHub Pages ("Sitemap could not be read") while reading a .txt one fine
          const xml = readFileSync(new URL('sitemap-0.xml', dir), 'utf8');
          const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
          writeFileSync(new URL('sitemap.txt', dir), urls.join('\n') + '\n');
        },
      },
    },
  ],
});
