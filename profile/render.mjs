import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import subsetFont from 'subset-font';
import * as si from 'simple-icons';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(DIR, '..');
const CARDS = path.join(DIR, 'cards');
const cfg = JSON.parse(await fs.readFile(path.join(DIR, 'config.json'), 'utf8'));
await fs.mkdir(CARDS, { recursive: true });

/* ------------------------------------------------------------------ themes */
const THEMES = {
  light: {
    mode: 'light', card: '#FBF3EC', border: '#EAD3CC', text: '#1E0B0C', sub: '#7A5E5A',
    sq: ['#F1E2DD', '#F7C6BF', '#F08A80', '#E1141A', '#9A0B10'],
    lit: '#E1141A',
    lang: ['#9A0B10', '#E1141A', '#F08A80', '#F7C6BF', '#7A5E5A', '#EAD3CC']
  },
  dark: {
    mode: 'dark', card: '#140A0B', border: '#2E1A1C', text: '#FBF3EC', sub: '#A98F8B',
    sq: ['#24100F', '#5A0D12', '#9A1218', '#E1141A', '#FF5A5E'],
    lit: '#FF5A5E',
    lang: ['#FF5A5E', '#E1141A', '#9A1218', '#5A0D12', '#A98F8B', '#2E1A1C']
  }
};

/* ------------------------------------------------------------------- utils */
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const f1 = n => Math.round(n * 100) / 100;
function mulberry32(a) {
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
function hash7(s) { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0).toString(16).padStart(8, '0').slice(0, 7); }
const hex2rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const fmtNum = n => n >= 1000 ? (n / 1000).toFixed(1).replace('.0', '') + 'k' : String(n);
function wrapText(str, max, maxLines = 3) {
  const words = str.split(' '); const lines = []; let cur = '';
  for (const w of words) { if ((cur + ' ' + w).trim().length > max) { lines.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); }
  if (cur) lines.push(cur);
  if (lines.length > maxLines) { lines.length = maxLines; lines[maxLines - 1] = lines[maxLines - 1].replace(/.{0,2}$/, '') + '…'; }
  return lines;
}
const R = (x, y, w, h, rx, cls, delay, extra = '') =>
  `<rect class="${cls}" x="${f1(x)}" y="${f1(y)}" width="${w}" height="${h}" rx="${rx}"${delay != null ? ` style="animation-delay:${f1(delay)}s"` : ''}${extra}/>`;
const TX = (x, y, s, { size = 20, fill, w = 400, anchor = 'start', cls = '', delay } = {}) =>
  `<text x="${x}" y="${y}" font-size="${size}" font-weight="${w}" fill="${fill}" text-anchor="${anchor}"${cls ? ` class="${cls}"` : ''}${delay != null ? ` style="animation-delay:${f1(delay)}s"` : ''}>${esc(s)}</text>`;

/* ------------------------------------------------------------------- fonts */
const fontDir = path.join(ROOT, 'node_modules/@fontsource/jetbrains-mono/files');
const FONTS = {
  400: await fs.readFile(path.join(fontDir, 'jetbrains-mono-latin-400-normal.woff')),
  700: await fs.readFile(path.join(fontDir, 'jetbrains-mono-latin-700-normal.woff'))
};
const fontCache = new Map();
async function fontCss(text) {
  const chars = [...new Set(text + ' ')].join('');
  if (fontCache.has(chars)) return fontCache.get(chars);
  let css = '';
  for (const w of [400, 700]) {
    const out = await subsetFont(FONTS[w], chars, { targetFormat: 'woff2' });
    css += `@font-face{font-family:'JB';font-weight:${w};src:url(data:font/woff2;base64,${Buffer.from(out).toString('base64')}) format('woff2')}`;
  }
  fontCache.set(chars, css);
  return css;
}

/* -------------------------------------------------------------- svg shell  */
const baseCss = T => `text{font-family:'JB',ui-monospace,Menlo,Consolas,monospace}
.s,.f,.d,.fl,.gr,.lit,.cv{animation-duration:${T}s;animation-iteration-count:infinite;animation-fill-mode:both;animation-timing-function:ease-out;transform-box:fill-box;transform-origin:center}
.s{animation-name:pop}.f{animation-name:fade}.d{animation-name:drop}.fl{animation-name:flip}
.gr{animation-name:grow;transform-origin:50% 0}
.lit{animation-name:fade,glint}
.cv{animation-name:uncover;transform-origin:100% 50%;animation-timing-function:steps(24,end)}
@keyframes pop{0%{opacity:0;transform:scale(.2)}5%{opacity:1;transform:scale(1.15)}7%{opacity:1;transform:scale(1)}90%{opacity:1;transform:scale(1)}97%,100%{opacity:0;transform:scale(.2)}}
@keyframes fade{0%{opacity:0}6%{opacity:1}90%{opacity:1}97%,100%{opacity:0}}
@keyframes drop{0%{opacity:0;transform:translateY(-70px)}6%{opacity:1;transform:translateY(0)}90%{opacity:1;transform:translateY(0)}97%,100%{opacity:0;transform:translateY(0)}}
@keyframes flip{0%{opacity:0;transform:scaleY(0)}6%{opacity:1;transform:scaleY(1)}90%{opacity:1;transform:scaleY(1)}97%,100%{opacity:0;transform:scaleY(0)}}
@keyframes grow{0%{opacity:0;transform:scaleY(0)}8%{opacity:1;transform:scaleY(1)}90%{opacity:1;transform:scaleY(1)}97%,100%{opacity:0;transform:scaleY(1)}}
@keyframes glint{0%,40%{filter:brightness(1)}46%{filter:brightness(1.8)}52%,100%{filter:brightness(1)}}
@keyframes uncover{0%,3%{transform:scaleX(1)}16%,90%{transform:scaleX(0)}97%,100%{transform:scaleX(1)}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}`;
const themeCss = t => t.sq.map((c, i) => `.q${i}{fill:${c}}`).join('');

async function wrap({ w, h, t, body, T = 12, defs = '' }) {
  const text = [...body.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map(m => m[1].replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')).join('');
  const fonts = await fontCss(text);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img"><style>${fonts}${baseCss(T)}${themeCss(t)}</style>${defs ? `<defs>${defs}</defs>` : ''}<rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="18" fill="${t.card}" stroke="${t.border}" stroke-width="2"/>${body}</svg>`;
}
const pattern = (id, pitch, size, cls, x = 0, y = 0) =>
  `<pattern id="${id}" width="${pitch}" height="${pitch}" patternUnits="userSpaceOnUse" x="${x}" y="${y}"><rect width="${size}" height="${size}" rx="2" class="${cls}"/></pattern>`;
const legend = (t, x, y) => t.sq.map((_, i) => R(x + i * 20, y, 14, 14, 3, `q${i}`)).join('');
const title = (t, s) => TX(36, 50, s, { size: 20, fill: t.sub, w: 700 });

/* ------------------------------------------------------------------- icons */
const LINE = {
  generic: 'M8 4H4v16h4M16 4h4v16h-4',
  code: 'M9 7l-5 5 5 5M15 7l5 5-5 5M13 5l-2 14',
  chart: 'M4 4v16h16M8 15l3-4 3 2 4-6',
  shap: 'M4 20h16M7 20v-7M12 20V5M17 20v-10',
  xgboost: 'M12 4v5M12 9L6 14M12 9l6 5M6 14v6M18 14v6',
  mail: 'M3 6h18v12H3zM3 7l9 7 9-7',
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
  linkedin: 'M4 4h16v16H4zM8 10v6M8 7.5v.5M12 16v-6M12 12.5c0-2 4-3 4 0V16'
};
const missingIcons = [];
function getIcon(siKey, lineKey, label) {
  const i = siKey && si[siKey];
  if (i) return { kind: 'si', d: i.path };
  if (siKey) missingIcons.push(`${label} (${siKey}) -> line icon`);
  return { kind: 'line', d: LINE[lineKey] || LINE.generic };
}
function drawIcon(ic, x, y, size, color) {
  const s = size / 24;
  return ic.kind === 'si'
    ? `<g transform="translate(${f1(x)} ${f1(y)}) scale(${f1(s)})"><path d="${ic.d}" fill="${color}"/></g>`
    : `<g transform="translate(${f1(x)} ${f1(y)}) scale(${f1(s)})" fill="none" stroke="${color}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${ic.d}"/></g>`;
}

/* ------------------------------------------------------------- pixel font  */
const G = {
  A: '.###./#...#/#...#/#####/#...#/#...#/#...#', B: '####./#...#/#...#/####./#...#/#...#/####.',
  C: '.####/#..../#..../#..../#..../#..../.####', D: '####./#...#/#...#/#...#/#...#/#...#/####.',
  E: '#####/#..../#..../####./#..../#..../#####', F: '#####/#..../#..../####./#..../#..../#....',
  G: '.####/#..../#..../#.###/#...#/#...#/.###.', H: '#...#/#...#/#...#/#####/#...#/#...#/#...#',
  I: '#####/..#../..#../..#../..#../..#../#####', J: '..###/...#./...#./...#./...#./#..#./.##..',
  K: '#...#/#..#./#.#../##.../#.#../#..#./#...#', L: '#..../#..../#..../#..../#..../#..../#####',
  M: '#...#/##.##/#.#.#/#.#.#/#...#/#...#/#...#', N: '#...#/##..#/#.#.#/#..##/#...#/#...#/#...#',
  O: '.###./#...#/#...#/#...#/#...#/#...#/.###.', P: '####./#...#/#...#/####./#..../#..../#....',
  Q: '.###./#...#/#...#/#...#/#.#.#/#..#./.##.#', R: '####./#...#/#...#/####./#.#../#..#./#...#',
  S: '.####/#..../#..../.###./....#/....#/####.', T: '#####/..#../..#../..#../..#../..#../..#..',
  U: '#...#/#...#/#...#/#...#/#...#/#...#/.###.', V: '#...#/#...#/#...#/#...#/#...#/.#.#./..#..',
  W: '#...#/#...#/#...#/#.#.#/#.#.#/##.##/#...#', X: '#...#/#...#/.#.#./..#../.#.#./#...#/#...#',
  Y: '#...#/#...#/.#.#./..#../..#../..#../..#..', Z: '#####/....#/...#./..#../.#.../#..../#####',
  ' ': '...../...../...../...../...../...../.....', '.': '...../...../...../...../...../.##../.##..', '-': '...../...../...../#####/...../...../.....'
};
const glyph = ch => (G[ch] || G[' ']).split('/');

/* ------------------------------------------------------------------- data  */
function streaks(days) {
  let best = { len: 0, s: 0, e: -1 }, cur = 0, start = 0;
  days.forEach((d, i) => { if (d.count > 0) { if (cur === 0) start = i; cur++; if (cur > best.len) best = { len: cur, s: start, e: i }; } else cur = 0; });
  let k = days.length - 1; if (days[k] && days[k].count === 0) k--;
  const e = k; let c = 0; while (k >= 0 && days[k].count > 0) { c++; k--; }
  return { best, current: { len: c, s: k + 1, e } };
}
async function loadData() {
  try {
    return JSON.parse(await fs.readFile(path.join(DIR, 'data/github.json'), 'utf8'));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    console.log('No cached GitHub data. Keeping the existing stats, language and streak cards.');
    return null;
  }
}
const data = await loadData();
const fmtD = (iso, year = false) => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', ...(year ? { year: 'numeric' } : {}), timeZone: 'UTC' });

/* ------------------------------------------------------------------ avatar */
async function loadAvatar() {
  try {
    const bytes = await fs.readFile(path.join(ROOT, cfg.avatar.file));
    const mediaType = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png' }[path.extname(cfg.avatar.file).toLowerCase()];
    if (!mediaType) throw new Error('Use a JPEG or PNG avatar.');
    return `data:${mediaType};base64,${bytes.toString('base64')}`;
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return null;
  }
}

/* ----------------------------------------------------------------- 1 header */
function portraitFilter(t) {
  // Map luminance to the card palette while preserving the embedded original.
  const stops = [t.mode === 'dark' ? '#0B0506' : '#1E0B0C', '#501016', '#97181D',
    '#D33739', '#F37A70', '#FFB7A6', '#FFDDD0', '#FFF5EB'].map(hex2rgb);
  const curves = [...'RGB'].map((channel, i) => {
    const values = stops.map(rgb => (rgb[i] / 255).toFixed(4)).join(' ');
    return `<feFunc${channel} type="table" tableValues="${values}"/>`;
  });
  return `<filter id="redTone" color-interpolation-filters="sRGB">
    <feColorMatrix type="saturate" values="0"/>
    <feComponentTransfer>${curves.join('')}</feComponentTransfer>
  </filter>`;
}

async function headerCard(t, av) {
  const W = 1280, H = 480;
  let defs = '<clipPath id="portrait"><rect x="44" y="32" width="416" height="416" rx="18"/></clipPath>';
  defs += portraitFilter(t);
  let b = av
    ? `<image xmlns:xlink="http://www.w3.org/1999/xlink" xlink:href="${av}" x="44" y="32" width="416" height="416" preserveAspectRatio="xMidYMid slice" filter="url(#redTone)" clip-path="url(#portrait)"/>`
    : TX(252, 290, cfg.initials, { size: 150, fill: t.lit, w: 700, anchor: 'middle' });
  // name
  const name = (cfg.name || '').toUpperCase().slice(0, 8);
  const cols = name.length * 6 - 1, rows = 7;
  const pn = Math.min(22, Math.floor(720 / cols)), sz = pn - 3, nx = 520, ny = 122;
  defs += pattern('pb', pn, sz, 'q0', nx, ny);
  b += `<rect x="${nx}" y="${ny}" width="${cols * pn}" height="${rows * pn}" fill="url(#pb)"/>`;
  const litSet = new Set();
  [...name].forEach((ch, li) => glyph(ch).forEach((row, ry) => [...row].forEach((p, rx) => { if (p === '#') litSet.add(`${li * 6 + rx},${ry}`); })));
  const rng = mulberry32(1234);
  for (let cx = 0; cx < cols; cx++) for (let cy = 0; cy < rows; cy++) {
    const r = rng(); const lvl = r < 0.5 ? 0 : r < 0.82 ? 1 : 2;
    if (lvl > 0) b += R(nx + cx * pn, ny + cy * pn, sz, sz, 2, `q${lvl}`);
  }
  for (const key of litSet) {
    const [cx, cy] = key.split(',').map(Number);
    const d = 1 + cx * 0.05 + cy * 0.01;
    b += `<rect class="lit" x="${nx + cx * pn}" y="${ny + cy * pn}" width="${sz}" height="${sz}" rx="2" fill="${t.lit}" style="animation-delay:${f1(d)}s,${f1(d)}s"/>`;
  }
  const bottom = ny + rows * pn;
  b += TX(nx, bottom + 52, cfg.role, { size: 26, fill: t.text, w: 700, cls: 'f', delay: 2.4 });
  b += TX(nx, bottom + 90, cfg.location, { size: 21, fill: t.sub, cls: 'f', delay: 2.7 });
  if (cfg.tagline) {
    b += R(nx, bottom + 118, 14, 14, 3, `s q3`, 3.0);
    b += TX(nx + 26, bottom + 131, cfg.tagline, { size: 19, fill: t.text, cls: 'f', delay: 3.1 });
  }
  return wrap({ w: W, h: H, t, body: b, T: 14, defs });
}

/* ------------------------------------------------------------------ 2 about */
async function aboutCard(t) {
  const rows = cfg.about, pitch = 62, y0 = 130, W = 1280, H = y0 + (rows.length - 1) * pitch + 60;
  let b = '';
  [3, 2, 1].forEach((q, i) => { b += R(36 + i * 26, 32, 16, 16, 4, `q${q}`); });
  b += TX(128, 47, `~/${cfg.username.toLowerCase()} $ git log --graph --oneline`, { size: 22, fill: t.sub });
  const lastY = y0 + (rows.length - 1) * pitch;
  b += `<rect class="gr q1" x="70" y="${y0}" width="4" height="${lastY - y0}" style="animation-delay:.3s"/>`;
  rows.forEach((r, i) => {
    const y = y0 + i * pitch, d = 0.4 + i * 0.8;
    b += R(64, y - 8, 16, 16, 4, `s ${i === 0 ? 'q4' : 'q3'}`, d);
    b += TX(112, y + 8, hash7(r.msg), { size: 24, fill: t.lit, w: 700, cls: 'f', delay: d });
    let mx = 252;
    if (i === 0) { b += TX(252, y + 8, '(HEAD -> main)', { size: 24, fill: t.sq[3], w: 700, cls: 'f', delay: d }); mx = 252 + 15 * 14.4 + 12; }
    const available = W - 60 - mx - r.date.length * 12;
    const size = Math.min(24, Math.floor(available / (r.msg.length * 0.6)));
    b += TX(mx, y + 8, r.msg, { size, fill: t.text, cls: 'f', delay: d + 0.1 });
    b += TX(W - 36, y + 8, r.date, { size: 20, fill: t.sub, anchor: 'end', cls: 'f', delay: d + 0.1 });
  });
  return wrap({ w: W, h: H, t, body: b, T: 12 });
}

/* ------------------------------------------------------------------ 3 stack */
async function stackCard(t) {
  const items = cfg.stack, cols = 8, px = 150, py = 142, tw = 132, th = 124, W = 1280, top = 84;
  const rows = Math.ceil(items.length / cols), H = top + rows * py + 12;
  const left = Math.round((W - (cols * px - (px - tw))) / 2);
  let b = title(t, '~/ toolbox') + legend(t, W - 36 - 100, 36);
  items.forEach((it, i) => {
    const x = left + (i % cols) * px, y = top + Math.floor(i / cols) * py, d = 0.2 + i * 0.13;
    const ic = getIcon(it.icon, it.line, it.name);
    b += `<g class="fl" style="animation-delay:${f1(d)}s">`
      + `<rect x="${x}" y="${y}" width="${tw}" height="${th}" rx="14" fill="${t.sq[0]}" stroke="${t.border}" stroke-width="2"/>`
      + drawIcon(ic, x + tw / 2 - 24, y + 20, 48, t.text)
      + TX(x + tw / 2, y + 100, it.name, { size: 16, fill: t.text, w: 700, anchor: 'middle' })
      + '</g>';
  });
  return wrap({ w: W, h: H, t, body: b, T: 12 });
}

/* ------------------------------------------------------------------ 4 stats */
async function statsCard(t) {
  const W = 630, H = 380, s = data.stats;
  const metrics = [['commits', s.commits], ['PRs', s.prs], ['issues', s.issues], ['stars', s.stars], ['repos', s.repos]];
  let b = title(t, '~/ stats');
  const base = 300, bh = 18, bp = 22, bw = 76;
  metrics.forEach(([label, v], i) => {
    const cx = 36 + i * 112 + 56, n = v <= 0 ? 0 : Math.min(10, Math.max(1, Math.round(Math.log10(v + 1) / 4 * 10)));
    const d0 = 0.3 + i * 0.3;
    for (let k = 0; k < n; k++) {
      const lvl = 1 + Math.min(3, Math.floor(k * 4 / 10));
      b += R(cx - bw / 2, base - (k + 1) * bp + (bp - bh), bw, bh, 4, `d q${lvl}`, d0 + k * 0.08);
    }
    b += TX(cx, base - n * bp - 12, fmtNum(v), { size: 24, fill: t.text, w: 700, anchor: 'middle', cls: 'f', delay: d0 + n * 0.08 });
    b += TX(cx, 336, label, { size: 18, fill: t.sub, anchor: 'middle' });
  });
  return wrap({ w: W, h: H, t, body: b, T: 12 });
}

/* --------------------------------------------------------------- 5 languages */
async function langsCard(t) {
  const W = 630, H = 380;
  const alias = { 'Jupyter Notebook': 'Jupyter' };
  const total = data.langs.reduce((a, l) => a + l.size, 0) || 1;
  let top = data.langs.slice(0, 5).map(l => ({ name: alias[l.name] || l.name, size: l.size }));
  const other = total - top.reduce((a, l) => a + l.size, 0);
  if (other > 0) top.push({ name: 'Other', size: other });
  const raw = top.map(l => l.size / total * 100), floor = raw.map(Math.floor);
  let rest = 100 - floor.reduce((a, b) => a + b, 0);
  raw.map((r, i) => [r - floor[i], i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (rest-- > 0) floor[i]++; });
  let b = title(t, '~/ languages');
  const cells = []; floor.forEach((n, li) => { for (let k = 0; k < n; k++) cells.push(li); });
  cells.forEach((li, i) => { b += R(36 + (i % 10) * 28, 78 + Math.floor(i / 10) * 28, 24, 24, 4, 's', 0.2 + i * 0.035, ` fill="${t.lang[li]}"`); });
  top.forEach((l, i) => {
    const y = 112 + i * 38, nm = l.name.length > 13 ? l.name.slice(0, 12) + '…' : l.name;
    b += R(350, y - 15, 18, 18, 4, 'f', 0.4 + i * 0.2, ` fill="${t.lang[i]}"`);
    b += TX(380, y, nm, { size: 18, fill: t.text, cls: 'f', delay: 0.4 + i * 0.2 });
    b += TX(W - 36, y, `${floor[i]}%`, { size: 18, fill: t.sub, anchor: 'end', cls: 'f', delay: 0.4 + i * 0.2 });
  });
  return wrap({ w: W, h: H, t, body: b, T: 12 });
}

/* ------------------------------------------------------------------ 6 streak */
async function streakCard(t) {
  const W = 1280, H = 350, days = data.days, gx = 40, gy = 100, pitch = 16, sz = 13;
  const sk = streaks(days), startDow = new Date(days[0].date + 'T00:00:00Z').getUTCDay();
  const weeks = Math.ceil((startDow + days.length) / 7), total = days.reduce((a, d) => a + d.count, 0);
  let b = title(t, '~/ contributions');
  const defs = pattern('pc', pitch, sz, 'q0', gx, gy);
  b += `<rect x="${gx}" y="${gy}" width="${weeks * pitch}" height="${7 * pitch}" fill="url(#pc)"/>`;
  const pos = i => ({ x: gx + Math.floor((i + startDow) / 7) * pitch, y: gy + ((i + startDow) % 7) * pitch });
  days.forEach((d, i) => { if (d.level > 0) { const p = pos(i); b += R(p.x, p.y, sz, sz, 3, `s q${d.level}`, 0.1 + Math.floor((i + startDow) / 7) * 0.04); } });
  const step = Math.min(0.07, 4 / Math.max(1, sk.best.len));
  if (sk.best.len > 0) for (let i = sk.best.s; i <= sk.best.e; i++) {
    const p = pos(i);
    b += R(p.x - 1, p.y - 1, sz + 2, sz + 2, 3, 's', 2.6 + (i - sk.best.s) * step, ` fill="${t.lit}" stroke="${t.text}" stroke-width="2"`);
  }
  b += TX(gx, 252, 'Less', { size: 15, fill: t.sub }) + legend(t, gx + 52, 240) + TX(gx + 160, 252, 'More', { size: 15, fill: t.sub });
  const rng = sk.best.len > 0 ? `${fmtD(days[sk.best.s].date)} - ${fmtD(days[sk.best.e].date, true)}` : 'no streak yet';
  b += TX(gx, 300, `longest streak lit up above: ${rng}`, { size: 17, fill: t.sub });
  const cur = sk.current.len > 0 ? `${fmtD(days[sk.current.s].date)} - ${fmtD(days[sk.current.e].date, true)}` : '-';
  const stats = [
    [total.toLocaleString('en-US'), 'total contributions', `${fmtD(days[0].date, true)} - ${fmtD(days[days.length - 1].date, true)}`],
    [`${sk.current.len} days`, 'current streak', cur],
    [`${sk.best.len} days`, 'longest streak', rng]
  ];
  const sx = 940;
  stats.forEach(([n, l, dt], i) => {
    const y = 108 + i * 90, d = 0.6 + i * 0.4;
    b += TX(sx, y, n, { size: 40, fill: i === 2 ? t.lit : t.text, w: 700, cls: 'f', delay: d });
    b += TX(sx, y + 24, l, { size: 16, fill: t.text, cls: 'f', delay: d });
    b += TX(sx, y + 44, dt, { size: 14, fill: t.sub, cls: 'f', delay: d });
  });
  return wrap({ w: W, h: H, t, body: b, T: 14, defs });
}

/* ----------------------------------------------------------------- 7 projects */
async function projectsHead(t) {
  const W = 1280, H = 100;
  let b = TX(40, 62, '~/ selected work', { size: 30, fill: t.text, w: 700 });
  const rng = mulberry32(5);
  for (let i = 0; i < 12; i++) b += R(W - 40 - 12 * 24 + i * 24, 40, 18, 18, 4, `s q${Math.floor(rng() * 5)}`, 0.2 + i * 0.08);
  return wrap({ w: W, h: H, t, body: b, T: 12 });
}
const projectCard = (p, idx) => async t => {
  const W = 630, H = 240;
  let b = TX(36, 62, p.title, { size: 22, fill: t.text, w: 700 });
  const rng = mulberry32(100 + idx);
  for (let k = 0; k < 5; k++) b += R(W - 36 - 5 * 22 + k * 22, 44, 16, 16, 4, `s q${1 + Math.floor(rng() * 4)}`, 0.3 + k * 0.1);
  wrapText(p.desc, 46, 3).forEach((ln, i) => { b += TX(36, 110 + i * 28, ln, { size: 19, fill: t.text, cls: 'f', delay: 0.5 + i * 0.2 }); });
  b += R(36, 194, 14, 14, 3, 'q3');
  b += TX(58, 207, p.lang, { size: 17, fill: t.sub });
  let x = 58 + p.lang.length * 10.2 + 26;
  p.tags.forEach((tag, i) => {
    const w = tag.length * 9.6 + 22;
    if (x + w > W - 30) return;
    b += `<g class="f" style="animation-delay:${f1(0.9 + i * 0.15)}s"><rect x="${f1(x)}" y="188" width="${f1(w)}" height="28" rx="7" fill="${t.sq[0]}" stroke="${t.border}" stroke-width="1.5"/>${TX(f1(x + w / 2), 207, tag, { size: 15, fill: t.text, anchor: 'middle' })}</g>`;
    x += w + 10;
  });
  return wrap({ w: W, h: H, t, body: b, T: 12 });
};

/* -------------------------------------------------------------------- 8 links */
const linkCard = (l, idx) => async t => {
  const W = 300, H = 104, ic = getIcon(l.icon, l.line, l.label);
  let b = `<g class="s" style="animation-delay:${f1(0.2 + idx * 0.15)}s"><rect x="24" y="24" width="56" height="56" rx="12" fill="${t.sq[0]}" stroke="${t.border}" stroke-width="2"/>${drawIcon(ic, 36, 36, 32, t.text)}</g>`;
  b += TX(100, 50, l.label, { size: 24, fill: t.text, w: 700, cls: 'f', delay: 0.4 + idx * 0.15 });
  b += TX(100, 76, l.sub.length > 19 ? l.sub.slice(0, 18) + '…' : l.sub, { size: 14, fill: t.sub, cls: 'f', delay: 0.5 + idx * 0.15 });
  for (let k = 0; k < 3; k++) b += R(W - 24 - 3 * 14 + k * 14, 18, 10, 10, 2, `s q${1 + k}`, 0.6 + k * 0.1 + idx * 0.1);
  return wrap({ w: W, h: H, t, body: b, T: 12 });
};

/* ------------------------------------------------------------------- 9 footer */
async function footerCard(t) {
  const W = 1280, H = 200, n = 40;
  let b = TX(40, 62, '$', { size: 26, fill: t.lit, w: 700 }) + TX(72, 62, 'git push origin main', { size: 26, fill: t.text });
  b += `<rect class="cv" x="68" y="36" width="${Math.round(20 * 15.6 + 8)}" height="34" fill="${t.card}" style="animation-delay:.3s"/>`;
  b += TX(40, 124, 'Writing objects:', { size: 18, fill: t.sub });
  const defs = pattern('pf', 21, 16, 'q0', 240, 108);
  b += `<rect x="240" y="108" width="${n * 21}" height="16" fill="url(#pf)"/>`;
  for (let i = 0; i < n; i++) b += R(240 + i * 21, 108, 16, 16, 3, `s q${i < n * 0.25 ? 2 : 3}`, 1.8 + i * 0.07);
  b += TX(240 + n * 21 + 14, 124, '100%', { size: 18, fill: t.sub, cls: 'f', delay: 4.7 });
  b += R(40, 150, 16, 16, 3, 's q4', 5.0) + TX(68, 166, 'Everything up-to-date', { size: 26, fill: t.lit, w: 700, cls: 'f', delay: 5.0 });
  return wrap({ w: W, h: H, t, body: b, T: 12, defs });
}

/* ------------------------------------------------------------------- build  */
const av = await loadAvatar();
const jobs = {
  header: t => headerCard(t, av), about: aboutCard, stack: stackCard,
  ...(data && { stats: statsCard, langs: langsCard, streak: streakCard }),
  'projects-head': projectsHead, footer: footerCard
};
cfg.projects.forEach((p, i) => { jobs[`project-${i + 1}`] = projectCard(p, i); });
cfg.links.forEach((l, i) => { jobs[`link-${i + 1}`] = linkCard(l, i); });
for (const [name, fn] of Object.entries(jobs)) {
  for (const mode of ['light', 'dark']) {
    await fs.writeFile(path.join(CARDS, `${name}-${mode}.svg`), await fn(THEMES[mode]));
  }
}

/* ------------------------------------------------------------------- layout */
function layout(prefix, mode) {
  const img = (name, alt, width, href) => {
    const inner = mode
      ? `<img src="${prefix}${name}-${mode}.svg" alt="${esc(alt)}" width="${width}">`
      : `<picture><source media="(prefers-color-scheme: dark)" srcset="${prefix}${name}-dark.svg"><img src="${prefix}${name}-light.svg" alt="${esc(alt)}" width="${width}"></picture>`;
    return href ? `<a href="${esc(href)}">${inner}</a>` : inner;
  };
  const alt = {
    header: `${cfg.name} - ${cfg.role}, ${cfg.location}`,
    about: `git log of what ${cfg.name} is building and learning: ` + cfg.about.map(a => a.msg).join('; '),
    stack: 'Toolbox: ' + cfg.stack.map(s => s.name).join(', '),
    stats: 'GitHub stats: commits, pull requests, issues, stars and repos as towers of blocks',
    langs: 'Language breakdown as a 10 by 10 grid, each square is 1 percent of code',
    streak: 'Contribution graph for the past year with the longest streak highlighted',
    head: 'Selected work', footer: 'git push origin main - Everything up-to-date'
  };
  const parts = [];
  parts.push(img('header', alt.header, '100%'));
  parts.push(img('about', alt.about, '100%'));
  parts.push(img('stack', alt.stack, '100%'));
  parts.push(img('stats', alt.stats, '49%') + '\n' + img('langs', alt.langs, '49%'));
  parts.push(img('streak', alt.streak, '100%'));
  parts.push(img('projects-head', alt.head, '100%'));
  for (let i = 0; i < cfg.projects.length; i += 2) {
    parts.push([i, i + 1].filter(k => cfg.projects[k]).map(k => img(`project-${k + 1}`, `${cfg.projects[k].title}: ${cfg.projects[k].desc}`, '49%', cfg.projects[k].url)).join('\n'));
  }
  parts.push(cfg.links.map((l, i) => img(`link-${i + 1}`, `${l.label}: ${l.sub}`, '23%', l.url)).join('\n'));
  parts.push(img('footer', alt.footer, '100%'));
  return parts.join('\n<br>\n');
}
await fs.writeFile(path.join(ROOT, 'README.md'), `<div align="center">\n\n${layout('profile/cards/', null)}\n\n</div>\n`);
await fs.writeFile(path.join(DIR, 'preview.html'), `<!doctype html><meta charset="utf-8"><title>Profile preview</title>
<style>body{margin:0;display:flex;font-family:system-ui}section{flex:1;padding:24px;display:flex;justify-content:center}
.l{background:#fff}.d{background:#0d1117}.w{width:100%;max-width:896px;text-align:center}img{vertical-align:top}</style>
<section class="l"><div class="w">${layout('cards/', 'light')}</div></section>
<section class="d"><div class="w">${layout('cards/', 'dark')}</div></section>`);

console.log(`Rendered ${Object.keys(jobs).length * 2} cards${!av ? ' - missing avatar, using monogram' : ''}.`);
if (missingIcons.length) console.log('Icon fallbacks:', missingIcons.join(' | '));
