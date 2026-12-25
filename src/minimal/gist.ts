// The one-line description in the writeup lists. The synced `summary` stops mid-sentence at a fixed length,
// so this takes the first whole sentence of the TL;DR instead, or its first whole clause when that runs long.
import type { Writeup } from '../data/site';

const MAX = 170;
const plain = (html: string) => html.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

export function gist(w: Writeup) {
  const text = plain(w.tldrHtml);
  const sentences = text.match(/.*?[.!?](?=\s+["'(]?[A-Z0-9]|$)\s*/g) ?? [text];
  let first = sentences[0].trim();
  // a very short opener gets the next sentence for company
  if (first.length < 80 && sentences[1] && first.length + sentences[1].length < MAX) first += ' ' + sentences[1].trim();
  if (first.length <= MAX) return first;
  // the last place inside the limit where the sentence can stop and still make sense
  const head = first.slice(0, MAX);
  for (const stop of ['; ', ': ', ', and ', ', so ', ', which ', ', but ', ', then ', ', ', ' and ']) {
    const at = head.lastIndexOf(stop);
    const open = (s: string) => (s.match(/\(/g)?.length ?? 0) > (s.match(/\)/g)?.length ?? 0);
    if (at > 60 && !open(head.slice(0, at))) return head.slice(0, at) + '.';
  }
  return head.slice(0, head.lastIndexOf(' ')) + '...';
}
