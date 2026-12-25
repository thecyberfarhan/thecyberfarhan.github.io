// The résumé as blocks, made from the file the PDF is printed from (npm run room:resume). The word processor and the handheld both set it.
import { h } from '../ui';
import cv from '../resume.json';
type Run = string | string[]; type Kind = 'name' | 'mid' | 'h' | 'job' | 'sub' | 'p' | 'li';
const runs = (L: Run[]) => L.map((x) => (typeof x === 'string' ? x : x[0] === 'a' ? h('a', { href: x[2], target: /^http/.test(x[2]) ? '_blank' : undefined, rel: /^http/.test(x[2]) ? 'noopener' : undefined }, x[1]) : h(x[0] as 'b' | 'code', null, x[1])));
export type Runs = ReturnType<typeof runs>;
/** walks through the résumé: bullets that belong together arrive as one list */
export function eachBlock(set: (kind: Exclude<Kind, 'li'> | 'list', a: Runs | HTMLElement[], b?: Runs) => Node): DocumentFragment {
  const out = document.createDocumentFragment(); let list: HTMLElement[] = []; const flush = () => { if (list.length) { out.append(set('list', list)); list = []; } };
  for (const [k, a, b] of cv.blocks as [Kind, Run[], Run[]?][]) { if (k === 'li') { list.push(h('li', null, runs(a))); continue; } flush(); out.append(set(k, runs(a), b ? runs(b) : undefined)); } flush(); return out;
}
