# sync-writeups.mjs

Pulls every writeup from [CTF-Writeups](https://github.com/thecyberfarhan/CTF-Writeups) (the `TryHackme/` and `HackTheBox/` folders), parses the template they're written in, and writes `src/data/writeups.json`. Astro builds every writeup page, the writeup count, the home-page ledger, the sitemap and `llms.txt` from that one file, so nothing on the site is patched by find-and-replace.

- Every writeup gets a page, all difficulties included.
- Nothing is append-only: a writeup renamed or deleted upstream disappears on the next build.
- The file is only rewritten when a writeup actually changed, so CI does not commit noise.

Run it locally:

```bash
npm run sync
GITHUB_TOKEN=$(gh auth token) npm run sync   # higher GitHub API rate limit
```

## Automation

`.github/workflows/site.yml` runs the sync, commits the JSON if it changed, builds and deploys. It runs on every push to `main`, every 3 hours, on manual dispatch, and on a `repository_dispatch` event of type `writeups-updated`.

### Optional: instant sync instead of a 3-hour wait

If you want a push to CTF-Writeups to trigger this site's sync immediately instead of waiting for the next scheduled run, add this workflow to the **CTF-Writeups** repo (not this one):

`.github/workflows/notify-portfolio.yml` in `thecyberfarhan/CTF-Writeups`:

```yaml
name: Notify portfolio
on:
  push:
    branches: [main]
jobs:
  notify:
    runs-on: ubuntu-latest
    steps:
      - run: |
          curl -X POST \
            -H "Authorization: Bearer ${{ secrets.PORTFOLIO_DISPATCH_TOKEN }}" \
            -H "Accept: application/vnd.github.v3+json" \
            https://api.github.com/repos/thecyberfarhan/thecyberfarhan.github.io/dispatches \
            -d '{"event_type":"writeups-updated"}'
```

That needs a one-time setup step only you can do (creating a token requires GitHub's own UI, not something that can be scripted from here):

1. On GitHub: Settings -> Developer settings -> Personal access tokens -> Fine-grained tokens -> **New token**.
2. Resource owner: your account. Repository access: **Only select repositories** -> `thecyberfarhan.github.io`.
3. Permissions: Repository permissions -> **Contents: Read and write** (that's what `repository_dispatch` needs).
4. Generate it, then in `CTF-Writeups` -> Settings -> Secrets and variables -> Actions -> **New repository secret** -> name it `PORTFOLIO_DISPATCH_TOKEN`, paste the token.

Without this, the 3-hour scheduled run still covers it -- this step is purely for "instant" instead of "within a few hours."

## Template assumptions

The parser handles both templates used so far: the older one (`**Difficulty:**` line, bullet list under "Tools Used", headings like "Shell / Access") and the newer one (difficulty in the ASCII banner, a `| Tool | Purpose |` table, "Shell / Initial Access", "Escalation Path", dates in the Changelog table). Section headings are matched by aliases in `SECTION_ORDER`; a writeup with a heading it does not know simply leaves that section out rather than failing the build.

## sync-projects.mjs

Finds every public repo under `github.com/thecyberfarhan` tagged with the GitHub topic
`portfolio-project`, reads its README (which follows
[docs/tool-readme-standard.md](../docs/tool-readme-standard.md)) and writes
`src/data/projects.json`. Astro builds every project page, the home page's cards, the sitemap
and `llms.txt` from that one file.

To add a project to the site: write its README to the standard, then add the `portfolio-project`
topic to the repo. To take one off the site: remove the topic. A private project is never
synced — list it by hand in `src/data/site.ts` instead, where it shows as a card with no page.

Run: `npm run sync:projects` (`GITHUB_TOKEN` optional locally, used in CI for rate limits).

## lint-readmes.mjs

Checks every `portfolio-project` repo's README against the standard: an H1 and tagline, an
"At a glance" table with a `Kind`, and every section that kind requires. Read-only.

Run: `npm run lint:readmes` (every repo), or `npm run lint:readmes -- corsy` (one repo).

# The room (`/room/`)

A 3D room with a working old computer, built from the site's own data. Page: `src/pages/room/index.astro`. Code: `src/room/`.

| To change | Edit | Then run |
|---|---|---|
| Projects, writeups, certificates, contact, method | nothing here, the room reads `src/data/` | nothing |
| Words on posters, notes and cards | `src/room/art.ts` | nothing |
| The three game pages on the right wall | `src/room/games.ts` | nothing |
| The books: shape, wear | `src/room/book.ts`, `paintSpine` in `src/room/art.ts` | nothing |
| Detail seen from close by | `src/room/fine.ts` | nothing |
| The snake poster | `src/room/snake.ts` | nothing |
| The small figures (fighter, car, soldier, headband) | `src/room/toys.ts` | `npm run room:bake -- 32` |
| The mouse pointers inside the computer | `scripts/room/cursors.py` | run it with Python 3 and Pillow, it writes `public/room/cursors/` |
| What an object says or does | the `things` list in `src/room/main.ts` | nothing |
| A program on the computer | `src/room/os/registry.ts` (list) and `src/room/os/apps/` (one file per group) | nothing |
| How windows, the taskbar or the Start menu look | `src/room/os/os.css`; inside the programs: `src/room/os/apps.css` | nothing |
| The hacking labs | texts: `src/room/os/lab/desk.ts`; the sites and their holes: `src/room/os/lab/sites.ts` | nothing |
| Small icons | `src/room/os/icons.ts` (drawn as SVG in code) | nothing |
| Shape or place of an object | `src/room/scene.ts`, `src/room/layout.ts` | `npm run room:bake`, then `npm run room:stills` |
| The lawn wallpaper and the big desktop objects | `scripts/room/meadow.c`, `scripts/room/meadow-objects.h` | `npm run room:wallpaper` (about 20 minutes; add names to redo only some) |
| The dunes wallpaper | `scripts/room/dunes.c` | `npm run room:wallpaper -- dunes` |

How the light works: the browser does not light the room. `scripts/room/bake.c` is a small path tracer that works out how much light every surface gets from each source (sun, sky, desk lamp, string and shelf lights, monitor, hall door) and saves one small picture per source. The page adds up the ones that are switched on, which is why the lamp and the time of day can change instantly, even on a phone. A bake needs a C compiler with OpenMP and takes 10 to 15 minutes; `npm run room:bake -- 8 1024` gives a rough one in under a minute. If surfaces are added or removed without a new bake, the page falls back to the plain desktop.

The computer is called Meadow. It looks like a desktop from 2001 but shares nothing with a real product: every icon, picture, sound and game was made for it. It is plain HTML on top of the 3D glass, so text stays sharp and works with a keyboard and a screen reader. Each program loads the first time it is opened.

The labs run entirely inside the page. `src/room/os/lab/net.ts` holds the made-up network: a request goes to a function and the answer comes back, and nothing is ever sent. Other addresses are refused. Lab pages are rebuilt tag by tag from an allowed list (`render.ts`), and scripts a visitor writes are never given to the browser; `script.ts` reads a few harmless statements itself. Flags differ per browser.

Handy links: `/room/?open=labs` or `/room/?open=labs/parcel` (also `library`, `bakery`, `badge`, `guestbook`, `studio`) opens the labs. `?open=` also takes `resume`, `projects`, `writeups`, `contact`, `writeups/<slug>` and any program name from the registry. `/room/?sky=night` picks the time of day.

Everything in the room was made for this site: no copied models, textures, icons or sounds. Third party: three.js (MIT); Caveat (SIL OFL 1.1); small subsets of DejaVu Sans Condensed and DejaVu Sans Mono in `src/room/fonts/` (free licence, included there), used only where Tahoma is missing. The idea of a portfolio inside an old computer in a 3D room comes from [Kayzee XP](https://github.com/lefotugrapher/kayzee-xp) by Kshitiz Mittal; none of its code or art is used.

Everybody starts sitting at the desk, and the label under the button leads into the whole room (so does one step back with the wheel). Both views, the way of the chair, the moment each small bulb comes on and what one step of the wheel does are in `src/room/seat.ts`, tried against the real shapes in `scripts/room/seat.test.mjs`. The string lights are off at the desk. `/room/?at=ball` starts in the room when a thing cannot be seen from the desk.

Coming closer (wheel, two fingers, plus and minus) is in `src/room/zoom.ts`: the eye walks along the line of sight and back the same way. `npm run room:test` sends 600 visitors through the room and fails if one of them gets too near to anything. `src/room/rays.ts` finds what a line of sight meets first, quickly enough for the first turn of the wheel.

What a surface shows from close by (pores of the wood, threads, grains of cork, creases of paper, the lines of the pages) is in `src/room/fine.ts`. It is worked out in the browser the first time somebody comes near, costs no download, and is faded out beyond 1.75 m, so the starting view never changes with it. A new kind of surface gets a name in `MAT` (`src/room/geo.ts`) and a line in `FINE`. The shape of a book is in `src/room/book.ts`, the wear on its back in `paintSpine` (`src/room/art.ts`).

The crumpled paper can be picked up, carried and thrown: `src/room/paper.ts` works that out against the real triangles of the room, and `npm run room:test` throws it 400 times and fails if it sinks into anything, passes through anything or never comes to rest, or slips down between the balls in the bin. It leaves no shadow in the baked light, its shadow is drawn live. The note under the keyboard is `NOTE` in `src/room/layout.ts`, its handwriting `draw.cheats` in `src/room/art.ts`.

The monitor in the room is alive: `src/room/monitor.ts` draws the clouds, the grass and the objects of the desktop on the graphics card, by the same sums and the same clock as the desktop itself (`src/room/os/live.ts`), and `src/room/os/snap.ts` takes one picture of everything that does not move (labels, windows, taskbar). Right in front of the monitor that picture is shown dot for dot, so the real desktop can take its place unseen. After a change to how something moves on the desktop, change it in `monitor.ts` too. Where a browser cannot do this, the still pictures from `npm run room:stills` are shown as before.

The needle and the speakers of the cassette player: the room's own music is really measured. A song from Spotify cannot be, its sound never passes through the page. So they follow the place in the song that Spotify reports and the published tempo (`bpm` in `src/room/tapes.ts`, only where two sources agree). A song without `bpm` shows no beat.

How the room stays quick, for whoever changes it:

- The page shows the room only after the graphics card has prepared its programs, and that happens while files load and the furniture is built (`prepare` in `engine.ts`). A new kind of material adds to that time, so use the room's one material where possible.
- Everything in the room shares one material. A thing gets its own only while it is pointed at or lit up (`tune`).
- Near things are drawn first, walls and the street last (`LATE`). A new large piece of furniture belongs in that list.
- The six light pictures are put into two on the graphics card, so each point needs two look-ups instead of six.
- The wallpaper of the computer is fetched after the room is up, and Spotify's cards when the pointer reaches the radio or the tapes, or after five seconds in the room, but never while somebody is at the computer.
- `still-blur.webp` is what lies blurred behind the loading screen, the view from the desk. `npm run room:stills` makes it with the others, and `npm run room:stills -- <address> start` only this one.
- The loading screen only waits for what can be seen from the desk. The rest is drawn along in the first pictures, three things in each (`prepareRest` in `engine.ts`), so that nothing is sent to the graphics card during the flight into the room.

# The minimal site

`/minimal/` is a second version of the site: few words, plain pages, his name in large pixel letters. Black is the default and there is a switch to white. It reads the same files in `src/data/` as the main site, so new writeups, projects and certificates appear there by themselves.

| To change | Edit |
| --- | --- |
| Colours, spacing, type, hover and focus | `src/minimal/minimal.css` (all of it is nested under `.mn`, so nothing reaches the main site). Titles only use multiples of 11 pixels, the grid Departure Mono is drawn on |
| Header, footer, theme switch, copy buttons, search and preview tags | `src/layouts/Minimal.astro` |
| The one line beside a writeup or project | `src/minimal/short.ts`. Add one for each new writeup or project, about 56 characters at most; until then its own first sentence is shown. A writeup's description, here and on the main site, starts with the same line |
| Achievements | `src/minimal/achievements.ts`. Nearly all of it comes from `src/data/`; only fixes merged by other projects are written there by hand |
| How writeup and README HTML is shown | `src/minimal/prose.ts` |
| The tab icon and the link preview pictures (one for the home page, one per section; writeups and projects get theirs at build time from `src/lib/og-card-minimal.ts`) | `python3 scripts/minimal/look.py` (needs Pillow, fonttools and brotli), which writes `public/minimal/`. Give the icon files new names when the icon changes, browsers keep old ones for a long time |

The home page and `/minimal/achievements/` are pages of their own for search engines: the canonical link is their own address, both are in the sitemaps (`scripts/sitemaps.mjs`), and their titles and descriptions must stay different from the main home page. All other pages repeat one of the main site, point to it with a canonical link and stay out of the sitemap. Writeup and project pages use the same preview cards as the main site (`/og/`), the others use `public/minimal/preview.jpg`. The fonts (Departure Mono, IBM Plex Sans, IBM Plex Mono) are under the SIL Open Font License; the licences sit next to them in `src/minimal/fonts/`.

## Sample report PDFs and Scout's answers

- `node scripts/report/build.mjs [folder]` prints the two sample PDFs from `scripts/report/report.html` and `appendix.html` (default folder: `public/assets`). When the number of pages changes, change "Page 1 of 5" in `src/components/About.astro` too.
- `npm run room:test` tries real questions on Scout in the room's Messenger, and checks that nothing in the room passes through anything else. Patterns are in `src/room/os/scout.ts`, answers in `src/room/os/apps/messenger.ts`.
- `npm run room:resume -- path/to/resume.html` turns the résumé file (the HTML the PDF is printed from) into the document the word processor and the handheld show. Run it whenever the PDF changes. It stops if any word would be left out.
- What lies in the desk drawers is in `src/room/drawers.ts`. After any change to it, `scene.ts` or `layout.ts`: `npm run room:bake`, then `npm run room:stills`.

## Titles, descriptions and link previews

| What | Where |
| --- | --- |
| Title, description and picture line of a project | `src/data/project-seo.ts`, for the main site and `/minimal/`. A new project works without an entry; the build names the ones that still wait for one |
| Description of a writeup | made in `src/minimal/short.ts` from its one line, platform, level and tools |
| The steps on a writeup's picture | `src/data/og-focus.ts`; the build names the writeups without steps |
| Which picture belongs to which page, and what is on it | `src/lib/og-cards.ts`. Its address changes with its text, because WhatsApp, Facebook and LinkedIn keep a picture for as long as the address stays the same. After a change to the drawing itself, raise `LOOK` there |
| Structured data | `src/lib/jsonld.ts` |

Rules behind it: a title says what the page is and stays under about 65 characters, a description is one or two whole sentences of at most 160, every search page has its own, and pictures are 1200 by 630 and under 300 KB. `og:title` leaves out the site name, `og:url` is always the page's own address, also where the canonical link points to the main site, so a Minimal link shows a Minimal preview.

## Sitemaps

`scripts/sitemaps.mjs` writes four files at the end of every build: `pages-sitemap.xml`, `writeups-sitemap.xml`, `projects-sitemap.xml`, and `all-sitemaps.xml`, which points at the other three. It reads the finished pages, so there is no list to keep: a page is in when its canonical link is its own address and it is not `noindex`. The build stops when a writeup or project is missing.

A new section on this site needs nothing. A tool with its own path on this host and its own repository (`/isitatrap/`) goes into the short list in `sitemaps.mjs` and needs a canonical link to itself. A new domain needs its own sitemap, the `Sitemap:` line in its robots.txt, and submitting once in Search Console.
