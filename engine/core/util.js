// Small shared helpers. Nothing world-specific lives here.
export const TS = 16; // world units per tile

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = t => t * t * (3 - 2 * t);

// Deterministic hash in 0..1 (used for painterly noise so scenes look the same every time).
export function hash(x, y = 0, s = 0) {
  let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export function strHash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

// Seeded random for content that should vary but stay stable for a seed.
export function rng(seed) { let a = seed >>> 0 || 1; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export const pick = (arr, r = Math.random) => (arr && arr.length ? arr[Math.floor(r() * arr.length)] : undefined);
export const chance = p => Math.random() < p;

// ---- colour ----
export function hexToRgb(h) {
  h = String(h || '#888888').replace('#', '');
  if (h.length === 3) h = h.split('').map(c => c + c).join('');
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export const rgbToHex = (r, g, b) => '#' + [r, g, b].map(v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
// shade(c, 1.2) is lighter, shade(c, .8) darker
export function shade(c, f) { const [r, g, b] = hexToRgb(c); if (f >= 1) { const k = f - 1; return rgbToHex(r + (255 - r) * k, g + (255 - g) * k, b + (255 - b) * k); } return rgbToHex(r * f, g * f, b * f); }
export function mix(a, b, t) { const A = hexToRgb(a), B = hexToRgb(b); return rgbToHex(lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t)); }
export function rgba(c, a) { const [r, g, b] = hexToRgb(c); return `rgba(${r},${g},${b},${a})`; }
export const luma = c => { const [r, g, b] = hexToRgb(c); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };

// ---- text ----
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// LINES: a line may be tagged with the time of day it belongs to: { t: 'words', h: 'evening' | ['morning', 'noon'] | [from, to] }.
// One rule for every line said, thought or shown (social.sensible, the inner voice, a venue's words, a duty's): hourOk(h, tag).
export const DAY_PARTS = { dawn: [4.5, 8], morning: [5, 12], noon: [11.5, 14.5], afternoon: [12, 18.5], day: [7, 19], golden: [16.5, 21], evening: [17, 23.5], night: [20, 5], late: [23, 5] };
const inHours = (h, a, b) => (a <= b ? h >= a && h < b : h >= a || h < b);
export function hourOk(h, tag) { if (tag == null) return true; if (Array.isArray(tag) && typeof tag[0] === 'number') return inHours(h, tag[0], tag[1]);
  return [].concat(tag).some(x => DAY_PARTS[x] ? inHours(h, DAY_PARTS[x][0], DAY_PARTS[x][1]) : true); }
export const lineText = l => (typeof l === 'string' ? l : l?.t || '');
export const lineHourOk = (l, h) => typeof l === 'string' || !l || hourOk(h, l.h);
// a note signed once: `— sig` added unless the text already ends with a signature (initials like "J.E.", its own "— name", the name)
export function signOff(text, sig) { const t = String(text || '').trimEnd(), last = t.split('\n').pop().trim(); if (!sig) return t;
  if (/^—/.test(last) || /(?:^|\s)(?:[A-Z]\.){2,3}$/.test(last) || last.endsWith(sig)) return t; return `${t}\n— ${sig}`; }
export function fill(line, vars) { return String(line || '').replace(/\{(\w+)\}/g, (m, k) => (vars[k] != null ? vars[k] : m)); }
export const cap = s => (s ? s[0].toUpperCase() + s.slice(1) : s);
// "a man's oxford shirt" -> used mid-sentence; strip a leading "her/his" when someone else wears it
export function wornBy(name, isSelf) { return isSelf ? name : String(name).replace(/^(her|his) /, 'a '); }

export const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
export const $ = id => document.getElementById(id);
export function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
