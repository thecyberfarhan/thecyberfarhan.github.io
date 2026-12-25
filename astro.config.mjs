import { defineConfig } from 'astro/config';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { validateCharacter } from '@bible-strong/avatar-core';
import sitemaps from './scripts/sitemaps.mjs';

// Scout's character is checked here with the real validator, so the browser bundle can skip it
const scout = validateCharacter(JSON.parse(readFileSync(new URL('./src/data/scout.avatar.json', import.meta.url), 'utf8')));
if (!scout.ok) throw new Error(`scout.avatar.json is invalid: ${JSON.stringify(scout.errors[0])}`);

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
  integrations: [sitemaps()],
});
