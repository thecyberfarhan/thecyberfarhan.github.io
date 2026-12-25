// Turns the synced writeup and README HTML into what the minimal pages show. Build time only.
import { createHighlighter, createCssVariablesTheme, type Highlighter } from 'shiki';
import { keepCodeTogether } from '../lib/inline-code';

// colours come from CSS variables, so one build of the page suits both themes and paper
const theme = createCssVariablesTheme({ name: 'mn', variablePrefix: '--mn-' });
const LANGS = ['bash', 'json', 'python', 'html', 'xml', 'javascript', 'php', 'sql', 'c', 'groovy', 'powershell', 'ini', 'yaml', 'http'];
const ALIAS: Record<string, string> = { sh: 'bash', shell: 'bash', zsh: 'bash', console: 'bash', py: 'python', js: 'javascript', ps1: 'powershell', cmd: 'text', yml: 'yaml' };
let highlighter: Promise<Highlighter> | null = null;
const get = () => (highlighter ??= createHighlighter({ themes: [theme], langs: LANGS }));

const unescape = (s: string) =>
  s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');

// a long command may wrap, but never inside a flag: browsers like to break after its hyphens
const keepFlags = (html: string) => html.replace(/>([^<]+)</g, (_, t: string) => `>${t.replace(/(^|\s)(-{1,2}[A-Za-z][\w-]{0,28})(?=[\s=]|$)/g, '$1<span class="nw">$2</span>')}<`);

// In the writeups, a block with a language is something typed (a command, a payload, a script) and a
// block without one is what came back. The first gets the marked edge and colours, the second stays quiet.
export async function prose(html: string) {
  if (!html) return '';
  const hl = await get();
  const out = keepCodeTogether(html).replace(/<pre><code(?: class="language-([\w+-]+)")?>([\s\S]*?)<\/code><\/pre>/g, (_, lang: string | undefined, body: string) => {
    if (!lang || lang === 'text') return `<div class="block out"><pre><code>${body}</code></pre></div>`;
    const name = ALIAS[lang] ?? lang;
    const code = hl.codeToHtml(unescape(body), { lang: hl.getLoadedLanguages().includes(name) ? name : 'text', theme: 'mn' });
    return `<div class="block cmd">${keepFlags(code.replace(/^<pre[^>]*>/, '<pre>'))}</div>`;
  });
  // *stressed* words the sync leaves as typed (outside code)
  const stressed = out.split(/(<code[\s\S]*?<\/code>)/).map((part, i) => (i % 2 ? part : part.replace(/(^|[\s(>])\*([^\s*<>][^*<>]{0,60}?)\*(?=[\s.,;:!?)<]|$)/g, '$1<em>$2</em>'))).join('');
  // a collapsed block from GitHub arrives as literal tags: keep its heading, drop the tags
  return stressed
    .replace(/<p>&lt;details&gt;\s*&lt;summary&gt;([\s\S]*?)&lt;\/summary&gt;\s*<\/p>/g, (_, t: string) => `<h3>${t.replace(/\(click to expand\)/i, '').trim()}</h3>`)
    .replace(/<p>&lt;\/details&gt;<\/p>/g, '');
}

// "(~10 mins)" under a heading is left out here, the page says how long it takes to read
export const dropTime = (html: string) => html.replace(/^\s*<p class="aside">\([^<()]{1,40}\)<\/p>/, '');

// One long block of text becomes a few short paragraphs, split between sentences and never inside a tag or bracket.
export function paragraphs(html: string, size = 260) {
  const parts: string[] = [];
  let part = '';
  for (const sentence of html.trim().split(/(?<=[.!?](?:<\/\w+>)?)\s+(?=(?:<\w+>)?[A-Z"'(])/)) {
    const whole = (['code', 'strong', 'em', 'a'] as const).every((t) => (part.match(new RegExp(`<${t}[ >]`, 'g'))?.length ?? 0) === (part.match(new RegExp(`</${t}>`, 'g'))?.length ?? 0));
    if (part && whole && part.replace(/<[^>]+>/g, '').length > size * 0.6 && (part + sentence).replace(/<[^>]+>/g, '').length > size) { parts.push(part); part = ''; }
    part += (part ? ' ' : '') + sentence;
  }
  if (part) parts.push(part);
  return parts.map((t) => `<p>${t}</p>`).join('');
}
