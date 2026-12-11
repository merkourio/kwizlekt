// Shared look: answer colours and shapes, avatars, logo, small helpers.

export const CHOICES = [
  { name: 'blue',   shape: 'triangle' },
  { name: 'coral',  shape: 'diamond'  },
  { name: 'amber',  shape: 'circle'   },
  { name: 'mint',   shape: 'square'   },
  { name: 'violet', shape: 'star'     },
  { name: 'cyan',   shape: 'hexagon'  },
];

const SHAPES = {
  triangle: 'M12 3.2 21.8 20.3H2.2z',
  diamond:  'M12 1.8 22.2 12 12 22.2 1.8 12z',
  circle:   'M12 2.4a9.6 9.6 0 1 1 0 19.2 9.6 9.6 0 0 1 0-19.2z',
  square:   'M3.4 3.4h17.2v17.2H3.4z',
  star:     'M12 1.9l3 6.6 7.2.8-5.4 4.9 1.5 7.1L12 17.7l-6.3 3.6 1.5-7.1-5.4-4.9 7.2-.8z',
  hexagon:  'M12 1.8l8.9 5.1v10.2L12 22.2l-8.9-5.1V6.9z',
};

export function shapeSvg(i) {
  return `<svg class="shape" viewBox="0 0 24 24" aria-hidden="true"><path d="${SHAPES[CHOICES[i].shape]}" fill="currentColor"/></svg>`;
}

const AV_BG = ['#2A46FF', '#FF4F5E', '#FFB21E', '#3FE08F', '#8B5CF6', '#1EC8E8'];
export const AVATARS = ['🦊','🐼','🐸','🦁','🐙','🦄','🐧','🐨','🐯','🐵','🦉','🐢','🦖','🐝','🐳','🦩']
  .map((e, i) => ({ id: `a${i}`, e, bg: AV_BG[(i * 5) % AV_BG.length] }));

export const avatarById = (id) => AVATARS.find((a) => a.id === id) || AVATARS[0];

export function avatarHtml(id, cls = '') {
  const a = avatarById(id);
  return `<span class="avatar ${cls}" style="--av:${a.bg}"><span class="e">${a.e}</span></span>`;
}

// Three rounded bars, after the Kollekt mark. Tallest in the middle, so the
// logo is also a podium: 2nd, 1st, 3rd.
export function logoSvg(cls = 'mark') {
  return `<svg class="${cls}" viewBox="0 0 30 26" aria-hidden="true">
    <rect x="0" y="8" width="8" height="18" rx="4" fill="var(--mark-a, #3FE08F)"/>
    <rect x="11" y="0" width="8" height="26" rx="4" fill="var(--mark-b, #fff)"/>
    <rect x="22" y="13" width="8" height="13" rx="4" fill="var(--mark-c, #FF4F5E)"/>
  </svg>`;
}

export const wordmark = () => `<span class="brand">${logoSvg()}<span class="wm">KWIZLEKT</span></span>`;

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export const fmt = (n) => Math.round(n || 0).toLocaleString('en-US');

export function ordinal(n) {
  const s = ['th', 'st', 'nd', 'rd'], v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}
