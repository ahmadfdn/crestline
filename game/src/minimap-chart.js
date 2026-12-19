import { getAirfieldForSector } from './config.js';
import { clamp } from './math.js';
export function drawMiniChart(cv, fl, sct, rings, sr) {
const x = cv.getContext('2d'), s = cv.width, c = s / 2, r = c - 3;
x.clearRect(0, 0, s, s); x.save(); x.beginPath(); x.arc(c, c, r, 0, Math.PI * 2); x.clip();
const bg = x.createRadialGradient(c, c, 6, c, c, r); bg.addColorStop(0, '#2a4d5c'); bg.addColorStop(1, '#162836');
x.fillStyle = bg; x.fillRect(0, 0, s, s); x.strokeStyle = 'rgba(200,224,232,0.22)'; x.lineWidth = 1;
for (const cr of [r * 0.35, r * 0.65, r * 0.92]) { x.beginPath(); x.arc(c, c, cr, 0, Math.PI * 2); x.stroke(); }
const sy = Math.max(10, -8 + sr * s * 0.44);
x.fillStyle = 'rgba(84,62,138,0.58)'; x.fillRect(0, 0, s, sy);
x.strokeStyle = '#f0a435'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, sy); x.lineTo(s, sy); x.stroke();
const sc = 0.044, mp = (wx, wz) => ({ x: c + (wx - fl.x) * sc, y: c + (wz - fl.z) * sc });
const af = getAirfieldForSector(sct.id), p1 = mp(af.centerX, af.centerZ - af.lengthM * 0.5), p2 = mp(af.centerX, af.centerZ + af.lengthM * 0.5);
x.strokeStyle = '#f4ede0'; x.lineWidth = 3.5; x.beginPath(); x.moveTo(p1.x, p1.y); x.lineTo(p2.x, p2.y); x.stroke();
for (const rg of rings) { if (rg.cleared) continue; const rp = mp(rg.x, rg.z); x.fillStyle = '#f4a632'; x.beginPath(); x.arc(rp.x, rp.y, 2.8, 0, Math.PI * 2); x.fill(); }
x.translate(c, c); x.rotate(-fl.visualYaw); x.fillStyle = '#ff6b35'; x.strokeStyle = '#fff'; x.lineWidth = 1.1;
x.beginPath(); x.moveTo(0, -6); x.lineTo(4.5, 5); x.lineTo(0, 2.5); x.lineTo(-4.5, 5); x.closePath(); x.fill(); x.stroke(); x.restore();
x.strokeStyle = '#1b222c'; x.lineWidth = 3.5; x.beginPath(); x.arc(c, c, r, 0, Math.PI * 2); x.stroke();
x.strokeStyle = '#d4a34a'; x.lineWidth = 1.3; x.beginPath(); x.arc(c, c, r - 2, 0, Math.PI * 2); x.stroke();
}
export function drawFlightRecorderChart(cv, samples, events) {
const x = cv.getContext('2d'), w = cv.width, h = cv.height;
x.clearRect(0, 0, w, h); x.fillStyle = '#fcf8ec'; x.fillRect(0, 0, w, h);
const pL = 44, pR = 40, pT = 26, pB = 26, pw = w - pL - pR, ph = h - pT - pB;
x.strokeStyle = 'rgba(42,34,24,0.14)'; x.lineWidth = 1;
for (let i = 0; i <= 5; i++) { const gy = pT + (i / 5) * ph; x.beginPath(); x.moveTo(pL, gy); x.lineTo(pL + pw, gy); x.stroke(); }
for (let i = 0; i <= 8; i++) { const gx = pL + (i / 8) * pw; x.beginPath(); x.moveTo(gx, pT); x.lineTo(gx, pT + ph); x.stroke(); }
if (!samples || samples.length < 2) {
x.fillStyle = '#574636'; x.font = '700 13px system-ui,sans-serif'; x.textAlign = 'center';
x.fillText('No telemetry recorded yet — fly a sortie to plot Flight Recorder data.', w / 2, h / 2); return;
}
const maxT = Math.max(10, samples[samples.length - 1].t);
const alts = samples.map((s) => s.altFt), spds = samples.map((s) => s.speedKt);
const minA = Math.max(0, Math.min(...alts) - 200), maxA = Math.max(minA + 500, Math.max(...alts) + 200);
const minS = 20, maxS = Math.max(120, Math.max(...spds) + 15);
const xO = (t) => pL + (clamp(t, 0, maxT) / maxT) * pw;
const yA = (a) => pT + (1 - (a - minA) / (maxA - minA)) * ph;
const yS = (v) => pT + (1 - (v - minS) / (maxS - minS)) * ph;
x.beginPath(); x.moveTo(xO(samples[0].t), pT + ph);
for (const s of samples) x.lineTo(xO(s.t), yA(s.altFt));
x.lineTo(xO(samples[samples.length - 1].t), pT + ph); x.closePath();
x.fillStyle = 'rgba(29,108,128,0.14)'; x.fill();
x.strokeStyle = '#134d5c'; x.lineWidth = 2.6; x.beginPath();
samples.forEach((s, i) => (i === 0 ? x.moveTo(xO(s.t), yA(s.altFt)) : x.lineTo(xO(s.t), yA(s.altFt)))); x.stroke();
x.strokeStyle = '#b52d14'; x.lineWidth = 2.2; x.beginPath();
samples.forEach((s, i) => (i === 0 ? x.moveTo(xO(s.t), yS(s.speedKt)) : x.lineTo(xO(s.t), yS(s.speedKt)))); x.stroke();
for (const ev of events.slice(0, 7)) {
const ex = xO(ev.t), col = ev.kind === 'bad' ? '#b52d14' : ev.kind === 'good' ? '#1b6e3a' : '#4a3869';
x.strokeStyle = col; x.setLineDash([4, 3]); x.lineWidth = 1.4;
x.beginPath(); x.moveTo(ex, pT); x.lineTo(ex, pT + ph); x.stroke(); x.setLineDash([]);
x.fillStyle = col; x.beginPath(); x.arc(ex, pT + 4, 4, 0, Math.PI * 2); x.fill();
x.font = '700 9px monospace'; x.textAlign = 'center'; x.fillText(ev.label, ex, pT - 7);
}
x.fillStyle = '#134d5c'; x.font = '800 9px monospace'; x.textAlign = 'left';
x.fillText(`ALT FT (${Math.round(maxA).toLocaleString('en-US')})`, 6, pT + 4); x.fillText(`${Math.round(minA).toLocaleString('en-US')}`, 6, pT + ph);
x.fillStyle = '#b52d14'; x.textAlign = 'right'; x.fillText(`${Math.round(maxS)} KT`, w - 4, pT + 4); x.fillText(`${Math.round(minS)} KT`, w - 4, pT + ph);
x.fillStyle = '#574636'; x.textAlign = 'center';
for (let i = 0; i <= 4; i++) { const tv = (maxT * i) / 4; x.fillText(`${Math.floor(tv / 60)}:${String(Math.floor(tv % 60)).padStart(2, '0')}`, pL + (pw * i) / 4, h - 8); }
x.fillStyle = '#134d5c'; x.textAlign = 'left'; x.fillText('— ALT FT', pL + 4, pT + ph - 6);
x.fillStyle = '#b52d14'; x.fillText('— SPEED KT', pL + 74, pT + ph - 6);
}
export function drawTouchdownPlan(cv, td) {
const x = cv.getContext('2d'), w = cv.width, h = cv.height;
x.clearRect(0, 0, w, h); x.fillStyle = '#2f5d5b'; x.fillRect(0, 0, w, h);
x.fillStyle = '#363f4c'; x.fillRect(10, 14, w - 20, h - 28);
x.strokeStyle = '#f5ecd8'; x.lineWidth = 2; x.setLineDash([10, 8]);
x.beginPath(); x.moveTo(22, h / 2); x.lineTo(w - 22, h / 2); x.stroke(); x.setLineDash([]);
x.fillStyle = 'rgba(218,152,42,0.42)'; x.fillRect(Math.round(w * 0.2), 16, Math.round(w * 0.36), h - 32);
x.fillStyle = '#f5ecd8'; x.font = '800 12px monospace'; x.textAlign = 'left'; x.fillText(td.rwyNum || '27', 16, 28);
const px = clamp(24 + (td.distPastThrM / 290) * (w - 48), 28, w - 28), py = clamp(h / 2 + (td.offClM / 14) * ((h - 36) / 2), 20, h - 20);
x.fillStyle = td.grade === 'CRASH' ? '#e03e2d' : '#f4a632'; x.strokeStyle = '#141a22'; x.lineWidth = 2;
x.beginPath(); x.moveTo(px, py - 8); x.lineTo(px + 8, py); x.lineTo(px, py + 8); x.lineTo(px - 8, py); x.closePath(); x.fill(); x.stroke();
x.save(); x.translate(w - 66, h / 2 + 2); x.rotate(-0.14);
x.fillStyle = '#f4ebd4'; x.strokeStyle = td.grade === 'CRASH' ? '#c93022' : '#1b5e3f'; x.lineWidth = 2.4;
x.fillRect(-44, -13, 88, 26); x.strokeRect(-44, -13, 88, 26);
x.fillStyle = x.strokeStyle; x.font = '900 12px system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
x.fillText(td.grade || 'SMOOTH', 0, 0); x.restore();
}
