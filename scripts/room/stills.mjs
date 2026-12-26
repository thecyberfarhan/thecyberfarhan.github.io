// Takes the picture of the desktop that the monitor shows, then the still pictures of the room used by the home page,
// the loading screen and link previews.
// Run it with the site already served (npm run dev or npm run preview): npm run room:stills -- http://localhost:4321
// Add "desk" to take only the desktop, "room" for only the room, "start" for only the picture behind the loading screen.
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
const base = process.argv[2] ?? 'http://localhost:4321', only = process.argv[3], out = new URL('../../public/room/', import.meta.url).pathname, dir = mkdtempSync(join(tmpdir(), 'stills-')), port = 9700 + Math.floor(Math.random() * 200), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const chrome = spawn(process.env.CHROME ?? 'chromium', ['--headless=new', '--no-sandbox', '--hide-scrollbars', '--enable-unsafe-swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', `--user-data-dir=${dir}`, `--remote-debugging-port=${port}`, 'about:blank'], { stdio: 'ignore' });
let ws; for (let i = 0; i < 60 && !ws; i++) { await sleep(200); try { const p = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((x) => x.type === 'page'); if (p) ws = new WebSocket(p.webSocketDebuggerUrl); } catch { /* not up yet */ } }
await new Promise((r) => ws.addEventListener('open', r)); let id = 0; const wait = new Map(); ws.addEventListener('message', (m) => { const d = JSON.parse(m.data); wait.get(d.id)?.(d.result); wait.delete(d.id); });
const send = (method, params = {}) => new Promise((r) => { wait.set(++id, r); ws.send(JSON.stringify({ id, method, params })); }), js = async (e) => (await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true })).result?.value;
await send('Page.enable'); await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
const shot = async (w, h, pose, seat = 'room') => {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false }); await send('Page.navigate', { url: `${base}/room/?dev&sky=dusk` }); for (let i = 0; i < 150 && !(await js('document.documentElement.dataset.ready === "1" && !!window.E')); i++) await sleep(200);
  await js(`document.head.append(Object.assign(document.createElement('style'), { textContent: 'body > :not(#view), astro-dev-toolbar { display: none !important }' })); E.place('${seat}'); E.setLamp(true); ${pose ? `E.snapTo(${JSON.stringify(pose)});` : ''} E.setRain(false); 0`); await sleep(2500);
  return Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).data, 'base64');
};
// the desktop: any program link opens the computer, then its window is closed again
if (only !== 'room' && only !== 'start') {
  await send('Emulation.setDeviceMetricsOverride', { width: 1024, height: 900, deviceScaleFactor: 1, mobile: false }); await send('Page.navigate', { url: `${base}/room/?dev&flat&open=calc` }); for (let i = 0; i < 150 && !(await js('document.body?.dataset.mode === "desk" && !!window.os?.wins.length')); i++) await sleep(200);
  await js(`document.head.append(Object.assign(document.createElement('style'), { textContent: 'astro-dev-toolbar, #hud, #b-back { display: none !important } #screen { position: fixed !important; inset: 0 auto auto 0 !important; width: 1024px !important; height: 768px !important }' })); os.wins.slice().forEach((w) => w.close()); dispatchEvent(new Event('resize')); 0`); await sleep(1500);
  const take = async (name, quality = 82, box) => { let s = sharp(Buffer.from((await send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: 1024, height: 768, scale: 1 } })).data, 'base64')); if (box) s = s.extract(box); await s.webp({ quality, alphaQuality: 90 }).toFile(join(out, name)); };
  await take('screen.webp');
  // the parts the page puts together when a visitor picked another background, colour or user
  const BAR = { left: 0, top: 738, width: 1024, height: 30 }; for (const s of ['olive', 'silver']) { await js(`os.look.set({ scheme: '${s}' }); 0`); await sleep(300); await take(`screen-bar-${s}.webp`, 82, BAR); }
  await js(`os.user = 'Administrator'; document.querySelector('#screen [data-app="admin"].adm').hidden = false; dispatchEvent(new Event('resize')); os.look.set({ scheme: 'blue', wall: 'night' }); 0`); await sleep(1800); await take('screen-night.webp');
  await send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } }); await js(`os.look.set({ wall: 'plain' }); document.head.append(Object.assign(document.createElement('style'), { id: 'bare', textContent: 'html, body, #screen { background: none !important } body > :not(#screen), #screen .wall { display: none !important } #screen .adm[data-app="admin"] { visibility: hidden }' })); 0`); await sleep(900); await take('screen-icons.webp', 78);
  await js(`document.getElementById('bare').textContent = 'html, body, #screen { background: none !important } body > :not(#screen), #screen .wall, #screen .bar, #screen .crt { display: none !important } #screen .things > * { visibility: hidden !important } #screen .adm[data-app="admin"] { visibility: visible !important }'; 0`); await sleep(400); await take('screen-admin.webp');
  await js(`localStorage.clear(); 0`); await send('Emulation.setDefaultBackgroundColorOverride', {}); if (only === 'desk') { ws.close(); chrome.kill(); await sleep(300); rmSync(dir, { recursive: true, force: true }); console.log('desktop pictures written'); process.exit(0); }
}
const done = async () => { ws.close(); chrome.kill(); await sleep(300); rmSync(dir, { recursive: true, force: true }); };
// where everybody starts, at the desk. Only ever seen blurred, while the room loads
await sharp(await shot(1600, 900, null, 'desk')).resize(640).webp({ quality: 70 }).toFile(join(out, 'still-blur.webp')); if (only === 'start') { await done(); console.log('start picture written'); process.exit(0); }
const wide = await shot(1600, 747, { p: [0.2, 1.42, 1.75], l: [-0.62, 0.86, -0.9], fov: 39 }); for (const w of [700, 1200]) await sharp(wide).resize(w).webp({ quality: 80 }).toFile(join(out, `still-${w}.webp`));
const still = await shot(1600, 900); await sharp(still).webp({ quality: 74 }).toFile(join(out, 'still.webp'));
await sharp(await shot(1200, 630, { p: [0.42, 1.44, 1.75], l: [-0.02, 1.13, -0.9], fov: 41 })).jpeg({ quality: 84, mozjpeg: true }).toFile(join(out, 'og.jpg'));
await done(); console.log('stills written to public/room/');
