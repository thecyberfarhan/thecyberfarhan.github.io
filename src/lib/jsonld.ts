// The structured data of the main site's pages. Only what the page itself shows, and only types that fit:
// no ratings, prices or app types that Google asks proof for.
import { SITE } from '../data/site';

const abs = (path: string) => new URL(path, SITE.url).href;
export const ME = { '@type': 'Person', '@id': `${SITE.url}/#me`, name: SITE.name, url: `${SITE.url}/` };

/** The way from the home page to this page. The last one is the page itself. */
export const crumbs = (...way: [name: string, path: string][]) => ({
  '@type': 'BreadcrumbList',
  itemListElement: [['Home', '/'] as [string, string], ...way].map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: abs(path) })),
});

export const graph = (...items: object[]) => ({ '@context': 'https://schema.org', '@graph': items });

export const article = (a: { headline: string; description: string; path: string; image: string; published?: string | null; modified?: string | null; about: string[]; extra?: object }) => ({
  '@type': 'TechArticle',
  headline: a.headline,
  description: a.description,
  image: abs(a.image),
  ...(a.published && { datePublished: a.published }),
  ...(a.modified && { dateModified: a.modified }),
  author: ME,
  url: abs(a.path),
  mainEntityOfPage: abs(a.path),
  about: a.about,
  ...a.extra,
});

export const listPage = (p: { type?: string; name: string; description: string; path: string }) => ({
  '@type': p.type ?? 'CollectionPage', name: p.name, description: p.description, url: abs(p.path), isPartOf: { '@id': `${SITE.url}/#site` }, author: ME,
});
