// Small interaction helpers shared across the site. Every one respects prefers-reduced-motion:
// the end state is applied instantly, only the movement is skipped.

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------------- rolling numbers ----------------
   Each digit is a column 0-9 that slides to its new value, so a counter going up rolls upward
   and one going down rolls downward: you see which way it moved, not just that it changed. */
export function rollNumber(el: HTMLElement, to: number, opts: { from?: number; delay?: number; laps?: number } = {}) {
  const text = String(Math.max(0, Math.round(to)));
  const stored = el.dataset.rollValue;
  // where the number starts: an explicit `from` (a first reveal from 0), the last rolled value, or what the page shows now
  const shown = Number((el.textContent ?? '').replace(/\D/g, ''));
  const prev = Math.max(0, Math.round(Number(opts.from ?? stored ?? (el.textContent?.trim() ? shown : to))));
  el.dataset.rollValue = text;
  el.setAttribute('aria-label', text);
  if (reduced() || !el.isConnected || (stored !== undefined && Number(stored) === Number(text) && !opts.laps)) { el.textContent = text; return; }
  const up = to >= prev;
  el.classList.add('roll');
  el.textContent = '';
  const runs: Animation[] = [];
  // when the number of digits changes (51 -> 1), per-digit columns would hide the move, so the whole
  // number rolls as one piece instead: still upward for a rise and downward for a drop
  if (opts.from === undefined && String(prev).length !== text.length) {
    const col = document.createElement('span');
    col.className = 'roll-col';
    col.setAttribute('aria-hidden', 'true');
    const strip = document.createElement('span');
    strip.className = 'roll-strip';
    strip.textContent = (up ? [String(prev), text] : [text, String(prev)]).join('\n');
    col.appendChild(strip);
    el.appendChild(col);
    runs.push(strip.animate([{ transform: `translateY(${up ? 0 : -1}em)` }, { transform: `translateY(${up ? -1 : 0}em)` }], { duration: 420, delay: opts.delay ?? 0, easing: 'cubic-bezier(0.2, 0.85, 0.25, 1.08)', fill: 'both' }));
    Promise.all(runs.map((r) => r.finished)).then(() => { if (el.dataset.rollValue === text) { el.classList.remove('roll'); el.textContent = text; } }).catch(() => {});
    return;
  }
  const from = String(prev).padStart(text.length, '0').slice(-text.length);
  [...text].forEach((ch, i) => {
    const col = document.createElement('span');
    col.className = 'roll-col';
    col.setAttribute('aria-hidden', 'true');
    const strip = document.createElement('span');
    strip.className = 'roll-strip';
    col.appendChild(strip);
    el.appendChild(col);
    const a = Number(from[i]), b = Number(ch);
    // ones spin the most on a first reveal, like a real odometer; higher columns spin less
    const laps = opts.laps ? Math.max(0, opts.laps - (text.length - 1 - i)) : 0;
    const count = (up ? (b - a + 10) % 10 : (a - b + 10) % 10) + laps * 10;
    const seq = Array.from({ length: count + 1 }, (_, k) => (up ? (a + k) % 10 : (a - k + 10) % 10));
    // the strip is laid out so the column always travels in the number's direction:
    // going up, the next digit rises from below; going down, it drops in from above
    strip.textContent = (up ? seq : seq.reverse()).join('\n');
    if (!count) return;
    runs.push(strip.animate([{ transform: `translateY(${up ? 0 : -count}em)` }, { transform: `translateY(${up ? -count : 0}em)` }], {
      duration: Math.min(1700, 480 + count * 45) + i * 40,
      delay: opts.delay ?? 0,
      easing: 'cubic-bezier(0.2, 0.85, 0.25, 1.08)',
      fill: 'both',
    }));
  });
  // once every column has landed, go back to plain text: proportional fonts (like the serif) space
  // digits differently from fixed columns, and plain text is also what copy-paste should get
  Promise.all(runs.map((r) => r.finished)).then(() => {
    if (el.dataset.rollValue === text) { el.classList.remove('roll'); el.textContent = text; }
  }).catch(() => { /* interrupted by a newer roll, which will tidy up itself */ });
}

/* ---------------- change blindness ----------------
   Something that updates without moving is easy to miss. A short highlight says "this just changed". */
export function pulse(el: Element | null) {
  if (!el) return;
  el.classList.remove('just-changed');
  void (el as HTMLElement).offsetWidth;
  el.classList.add('just-changed');
}

/* ---------------- exaggeration ----------------
   A wrong answer does not just print an error: the whole thing shakes, harder than real life would. */
export function shake(el: Element | null, strong = false) {
  if (!el) return;
  if (reduced()) { pulse(el); return; }
  el.animate(
    strong
      ? [{ transform: 'translateX(0) rotate(0)' }, { transform: 'translateX(-14px) rotate(-2.5deg)' }, { transform: 'translateX(12px) rotate(2deg)' },
         { transform: 'translateX(-9px) rotate(-1.4deg)' }, { transform: 'translateX(6px) rotate(0.8deg)' }, { transform: 'translateX(-3px)' }, { transform: 'translateX(0) rotate(0)' }]
      : [{ transform: 'translateX(0)' }, { transform: 'translateX(-8px)' }, { transform: 'translateX(7px)' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(0)' }],
    { duration: strong ? 560 : 380, easing: 'cubic-bezier(0.36, 0.07, 0.19, 0.97)' },
  );
}

/* ---------------- morph: a button whose label turns into a tick ---------------- */
export function confirmMorph(btn: HTMLElement, done = 'Copied', ms = 1500) {
  const label = btn.dataset.label ?? btn.textContent ?? '';
  btn.dataset.label = label;
  btn.classList.add('morphed');
  btn.innerHTML = '<svg class="tick" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12.5l5 5L20 6.5" /></svg>';
  btn.append(document.createTextNode(done));
  clearTimeout(Number(btn.dataset.morphTimer));
  btn.dataset.morphTimer = String(window.setTimeout(() => { btn.classList.remove('morphed'); btn.textContent = label; }, ms));
}
