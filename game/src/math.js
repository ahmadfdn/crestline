import { METERS_TO_NM } from './config.js';
export function mulberry32(seed) {
let a = seed >>> 0;
return function nextRand() {
a = (a + 0x6d2b79f5) >>> 0;
let t = Math.imul(a ^ (a >>> 15), 1 | a);
t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
}
export const clamp = (v, mn, mx) => (v < mn ? mn : v > mx ? mx : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (c, t, l, dt) => lerp(c, t, 1 - Math.exp(-l * dt));
export function wrapDeg(deg) { const m = deg % 360; return m < 0 ? m + 360 : m; }
export function angleDiffDeg(a, b) {
let d = ((b - a + 540) % 360) - 180;
if (d < -180) d += 360;
return d;
}
export function compassLabel(deg) {
const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
return dirs[Math.round(wrapDeg(deg) / 22.5) % 16];
}
export const metersToNm = (m) => Math.max(0, m * METERS_TO_NM);
export const fmtInt = (n) => Math.round(n).toLocaleString('en-US');
export function fmtClock(sec) {
const s = Math.max(0, Math.floor(sec));
return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
export const fmtPad3 = (deg) => String(Math.round(wrapDeg(deg)) % 360).padStart(3, '0');
