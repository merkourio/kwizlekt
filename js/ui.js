// Shared look: themes, corner letters, stars, the mascot, masks and helpers.

/* ---------- Themes (poster colourways). Colours live in css/base.css. ---------- */
export const THEMES = [
  { id: 'kollekt', name: 'Kollekt' },
  { id: 'daylight', name: 'Daylight' },
  { id: 'midnight', name: 'Midnight' },
  { id: 'mint', name: 'Mint' },
  { id: 'newsprint', name: 'Newsprint' },
];
const THEME_KEY = 'kwizlekt.theme';
export const themeId = (id) => (THEMES.some((t) => t.id === id) ? id : THEMES[0].id);
export const savedTheme = () => { try { return themeId(localStorage.getItem(THEME_KEY)); } catch { return THEMES[0].id; } };
export function applyTheme(id, remember = false) {
  const t = themeId(id);
  document.documentElement.dataset.theme = t;
  if (remember) { try { localStorage.setItem(THEME_KEY, t); } catch { /* private mode */ } }
  return t;
}

/* ---------- Answers are lettered corners ---------- */
export const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

export const star = (cls = 'star') =>
  `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 1.6l3.1 6.6 7.2.9-5.3 5 1.4 7.2L12 17.8l-6.4 3.5 1.4-7.2-5.3-5 7.2-.9z"/></svg>`;

/** A star-flanked line of small capitals, the poster's date-and-venue line. */
export const dateline = (...parts) =>
  `<p class="dateline">${star()}${parts.filter(Boolean).map((p) => `<span>${p}</span>`).join(star())}${star()}</p>`;

export const wordmark = () => `<span class="brand">${star()}<span class="wm">Kwizlekt</span>${star()}</span>`;

/* ---------- Bantam, the mascot: a small boxing chick ----------
   Drawn flat in the theme's colours. Each pose is a separate drawing, so a
   change of mood is one swap rather than an animation. */
const glove = (x, y, flip = 1) => `
  <g transform="translate(${x} ${y}) scale(${flip} 1)">
    <rect x="-12" y="14" width="24" height="15" rx="4" fill="var(--m-paper)" stroke="var(--m-line)" stroke-width="5"/>
    <circle r="22" fill="var(--m-glove)" stroke="var(--m-line)" stroke-width="6"/>
    <path d="M-20 -6a11 11 0 0 1 14 -12" fill="none" stroke="var(--m-line)" stroke-width="5" stroke-linecap="round"/>
  </g>`;
const dot = (x, y) => `<circle cx="${x}" cy="${y}" r="8" fill="var(--m-eye)"/><circle cx="${x + 3}" cy="${y - 3}" r="2.6" fill="var(--m-paper)"/>`;
const arc = (x, y) => `<path d="M${x - 9} ${y + 3}q9 -13 18 0" fill="none" stroke="var(--m-eye)" stroke-width="6" stroke-linecap="round"/>`;
const cross = (x, y) => `<path d="M${x - 7} ${y - 7}l14 14m0 -14l-14 14" stroke="var(--m-eye)" stroke-width="6" stroke-linecap="round"/>`;
const beak = (open) => (open
  ? `<path d="M89 113h22l-11 9z" /><path d="M92 125h16l-8 9z"/>`
  : `<path d="M90 115h20l-10 13z"/>`);
const miniStar = (x, y, s) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 -10l3 6.5 7 .8-5.2 4.8 1.4 7L0 5.6l-6.2 3.5 1.4-7-5.2-4.8 7-.8z" fill="var(--m-body)" stroke="var(--m-line)" stroke-width="2.5" stroke-linejoin="round"/>`;

const POSES = {
  guard: () => ({ eyes: dot(80, 104) + dot(120, 104) + `<path d="M68 88l20 6m44 -6l-20 6" stroke="var(--m-eye)" stroke-width="5" stroke-linecap="round"/>`, beak: beak(false), gloves: glove(48, 130) + glove(152, 130, -1) }),
  think: () => ({ eyes: dot(84, 99) + dot(124, 99) + `<path d="M108 84l22 -4" stroke="var(--m-eye)" stroke-width="5" stroke-linecap="round"/>`, beak: beak(false), gloves: glove(46, 146) + glove(132, 150, -1) }),
  cheer: () => ({ eyes: arc(80, 102) + arc(120, 102), beak: beak(true), gloves: glove(34, 64) + glove(166, 64, -1) }),
  ko: () => ({ eyes: cross(80, 104) + cross(120, 104), beak: beak(false), gloves: glove(42, 158) + glove(160, 150, -1), tilt: 12, extra: miniStar(36, 52, 1.3) + miniStar(160, 36, 1) + miniStar(176, 92, 0.8) }),
  champ: () => ({
    eyes: arc(80, 100) + arc(120, 100), beak: beak(true), gloves: glove(34, 64) + glove(166, 64, -1),
    belt: `<path d="M43 132q57 22 114 0l-3 24q-54 20 -108 0z" fill="var(--m-eye)" stroke="var(--m-line)" stroke-width="5" stroke-linejoin="round"/><circle cx="100" cy="153" r="16" fill="var(--m-paper)" stroke="var(--m-line)" stroke-width="5"/>${miniStar(100, 153, 0.85)}`,
  }),
};

export function mascot(pose = 'guard', cls = '') {
  const p = (POSES[pose] || POSES.guard)();
  return `<svg class="mascot ${cls}" data-pose="${pose}" viewBox="0 0 200 200" role="img" aria-label="Bantam, the Kwizlekt mascot">
    <g ${p.tilt ? `transform="rotate(${p.tilt} 100 130)"` : ''} stroke-linejoin="round">
      <g fill="var(--m-glove)" stroke="var(--m-line)" stroke-width="5">
        <rect x="79" y="40" width="13" height="32" rx="6.5"/><rect x="93.500" y="27" width="13" height="44" rx="6.5"/><rect x="108" y="45" width="13" height="28" rx="6.5"/>
      </g>
      <path d="M84 166v20m-12 0h20M116 166v20m-8 0h20" fill="none" stroke="var(--m-line)" stroke-width="6" stroke-linecap="round"/>
      <ellipse cx="100" cy="116" rx="60" ry="56" fill="var(--m-body)" stroke="var(--m-line)" stroke-width="6"/>
      ${p.belt || ''}
      ${p.eyes}
      <g fill="var(--m-glove)" stroke="var(--m-line)" stroke-width="4">${p.beak}</g>
      ${p.gloves}
    </g>
    ${p.extra || ''}
  </svg>`;
}

/* ---------- Player avatars: wrestling masks ---------- */
const INK = '#0C0936';
const EMBLEMS = [
  'M32 6.500l2.500 5.200 5.700.700-4.200 3.900 1.100 5.600L32 19.200l-5.100 2.700 1.100-5.600-4.200-3.900 5.700-.700z',
  'M35 5l-8 12h5l-2 8 9-12h-5z',
  'M32 6l7 9-7 9-7-9z',
  'M28.500 4h7v20h-7z',
  'M32 5c5 5 7 9 5 13-1.200 3-8.800 3-10 0-1.500-4 1.500-7 5-13z',
  'M23 22V10l5 5 4-8 4 8 5-5v12z',
  'M32 23c-10-7-7-15 0-10 7-5 10 3 0 10z',
  'M29 6h6v5.500h5.500v6H35V23h-6v-5.500h-5.500v-6H29z',
];
const PAIRS = [
  ['#FF4F4F', '#FFFFFF'], ['#2A46FF', '#42E794'], ['#42E794', '#0C0936'], ['#FFC933', '#FF4F4F'],
  ['#3D1CBD', '#FFC933'], ['#0C0936', '#42E794'], ['#FFFFFF', '#2A46FF'], ['#FF7EB6', '#3D1CBD'],
];
export const AVATARS = Array.from({ length: 16 }, (_, i) => {
  const [a, b] = PAIRS[(i * 3 + (i >> 3)) % PAIRS.length];
  return { id: `a${i}`, a, b, emblem: EMBLEMS[i % EMBLEMS.length] };
});
export const avatarById = (id) => AVATARS.find((a) => a.id === id) || AVATARS[0];

export function avatarHtml(id, cls = '') {
  const m = avatarById(id);
  const head = 'M32 4C47 4 58 14 58 30 58 46 48 60 32 60 16 60 6 46 6 30 6 14 17 4 32 4z';
  return `<svg class="avatar ${cls}" viewBox="0 0 64 64" aria-hidden="true">
    <path d="${head}" fill="#fff" stroke="#fff" stroke-width="6" stroke-linejoin="round"/>
    <path d="${head}" fill="${m.a}" stroke="${INK}" stroke-width="2.5"/>
    <path d="${m.emblem}" fill="${m.b}" stroke="${INK}" stroke-width="1.500" stroke-linejoin="round"/>
    <g stroke="${INK}" stroke-width="1.500">
      <ellipse cx="21" cy="32" rx="10.500" ry="7.500" transform="rotate(-14 21 32)" fill="${m.b}"/>
      <ellipse cx="43" cy="32" rx="10.500" ry="7.500" transform="rotate(14 43 32)" fill="${m.b}"/>
      <ellipse cx="21.500" cy="32.500" rx="6" ry="4" transform="rotate(-14 21.500 32.500)" fill="#fff"/>
      <ellipse cx="42.500" cy="32.500" rx="6" ry="4" transform="rotate(14 42.500 32.500)" fill="#fff"/>
      <rect x="23.500" y="44" width="17" height="8.500" rx="4.250" fill="${m.b}"/>
    </g>
    <circle cx="22.500" cy="32.500" r="2.300" fill="${INK}"/><circle cx="41.500" cy="32.500" r="2.300" fill="${INK}"/>
    <rect x="27" y="47.200" width="10" height="2" rx="1" fill="${INK}"/>
  </svg>`;
}

/* ---------- Helpers ---------- */
export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export const fmt = (n) => Math.round(n || 0).toLocaleString('en-US');

export function ordinal(n) {
  const s = ['th', 'st', 'nd', 'rd'], v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

/** Shrink text until it fits its box. Mark elements with data-fit="max[,min]" (px).
    One-line boxes are fitted to their width; wrapping boxes to their height. */
export function fitAll(root = document) {
  for (const el of root.querySelectorAll('[data-fit]')) {
    const [max, min = 20] = el.dataset.fit.split(',').map(Number);
    const oneLine = getComputedStyle(el).whiteSpace === 'nowrap';
    let size = max;
    el.style.fontSize = `${size}px`;
    // Tall display faces overhang their line box a little; that is not overflow.
    const over = () => (oneLine ? el.scrollWidth > el.clientWidth + 1 : el.scrollHeight > el.clientHeight + size * 0.22);
    while (size > min && over()) {
      size -= Math.max(1, Math.round(size * 0.04));
      el.style.fontSize = `${size}px`;
    }
  }
  // Elements sharing a data-fit-group all take the smallest size in the group.
  const groups = {};
  for (const el of root.querySelectorAll('[data-fit-group]')) (groups[el.dataset.fitGroup] ||= []).push(el);
  for (const els of Object.values(groups)) {
    const size = Math.min(...els.map((el) => parseFloat(el.style.fontSize)));
    for (const el of els) el.style.fontSize = `${size}px`;
  }
}
