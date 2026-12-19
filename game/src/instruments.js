import { clamp, fmtPad3, wrapDeg } from './math.js';
import { getAirfieldForSector } from './terrain.js';
function drawBezel(ctx, cx, cy, r) {
const outer = ctx.createRadialGradient(cx - r * 0.25, cy - r * 0.25, r * 0.2, cx, cy, r);
outer.addColorStop(0, '#4d5866');
outer.addColorStop(0.75, '#222831');
outer.addColorStop(1, '#0d1117');
ctx.fillStyle = outer;
ctx.beginPath();
ctx.arc(cx, cy, r, 0, Math.PI * 2);
ctx.fill();
ctx.strokeStyle = '#c89b49';
ctx.lineWidth = 1.6;
ctx.beginPath();
ctx.arc(cx, cy, r - 2.5, 0, Math.PI * 2);
ctx.stroke();
const face = ctx.createRadialGradient(cx, cy - r * 0.2, r * 0.08, cx, cy, r - 4);
face.addColorStop(0, '#242933');
face.addColorStop(1, '#0e131a');
ctx.fillStyle = face;
ctx.beginPath();
ctx.arc(cx, cy, r - 4.5, 0, Math.PI * 2);
ctx.fill();
}
function drawGlassGlint(ctx, cx, cy, r) {
ctx.save();
ctx.beginPath();
ctx.arc(cx, cy, r - 5, 0, Math.PI * 2);
ctx.clip();
const g = ctx.createLinearGradient(cx - r, cy - r, cx + r * 0.5, cy + r * 0.5);
g.addColorStop(0, 'rgba(255,255,255,0.14)');
g.addColorStop(0.32, 'rgba(255,255,255,0.03)');
g.addColorStop(1, 'rgba(255,255,255,0)');
ctx.fillStyle = g;
ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
ctx.restore();
}
function drawNeedle(ctx, cx, cy, len, angleRad, color = '#f5ede0', width = 2.6) {
ctx.save();
ctx.translate(cx, cy);
ctx.rotate(angleRad);
ctx.fillStyle = color;
ctx.beginPath();
ctx.moveTo(-width * 0.6, 8);
ctx.lineTo(0, -len);
ctx.lineTo(width * 0.6, 8);
ctx.closePath();
ctx.fill();
ctx.fillStyle = '#c89b49';
ctx.beginPath();
ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
ctx.fill();
ctx.restore();
}
export function drawAirspeedGauge(canvas, speedKt, stallKt, speedBand) {
const ctx = canvas.getContext('2d');
const s = canvas.width;
const c = s / 2;
const r = c - 2;
ctx.clearRect(0, 0, s, s);
drawBezel(ctx, c, c, r);
const maxKt = 160;
const toAng = (kt) => -Math.PI * 0.78 + (clamp(kt, 0, maxKt) / maxKt) * Math.PI * 1.56;
ctx.lineWidth = 4.5;
ctx.strokeStyle = '#d94826';
ctx.beginPath();
ctx.arc(c, c, r - 9, toAng(0) - Math.PI / 2, toAng(stallKt) - Math.PI / 2);
ctx.stroke();
ctx.strokeStyle = '#38c172';
ctx.beginPath();
ctx.arc(c, c, r - 9, toAng(speedBand[0]) - Math.PI / 2, toAng(speedBand[1]) - Math.PI / 2);
ctx.stroke();
ctx.strokeStyle = '#f0a435';
ctx.beginPath();
ctx.arc(c, c, r - 9, toAng(120) - Math.PI / 2, toAng(155) - Math.PI / 2);
ctx.stroke();
ctx.strokeStyle = '#f5ecd8';
ctx.fillStyle = '#f5ecd8';
ctx.font = `700 ${Math.round(s * 0.095)}px system-ui, sans-serif`;
ctx.textAlign = 'center';
ctx.textBaseline = 'middle';
for (let kt = 20; kt <= 160; kt += 20) {
const a = toAng(kt) - Math.PI / 2;
ctx.lineWidth = kt % 40 === 0 ? 2 : 1.1;
ctx.beginPath();
ctx.moveTo(c + Math.cos(a) * (r - 15), c + Math.sin(a) * (r - 15));
ctx.lineTo(c + Math.cos(a) * (r - 10), c + Math.sin(a) * (r - 10));
ctx.stroke();
if (kt === 40 || kt === 80 || kt === 120) {
ctx.fillText(String(kt), c + Math.cos(a) * (r - 22), c + Math.sin(a) * (r - 22));
}
}
ctx.fillStyle = '#f0a435';
ctx.font = `800 ${Math.round(s * 0.08)}px system-ui, sans-serif`;
ctx.fillText('KT', c, c - r * 0.22);
ctx.fillStyle = '#090d12';
ctx.fillRect(c - 15, c + r * 0.36, 30, 13);
ctx.fillStyle = '#f8f3e4';
ctx.font = `800 ${Math.round(s * 0.11)}px monospace`;
ctx.fillText(String(Math.round(speedKt)), c, c + r * 0.43 + 1);
drawNeedle(ctx, c, c, r - 14, toAng(speedKt), '#f7f1e0', 2.6);
drawGlassGlint(ctx, c, c, r);
}
export function drawAttitudeGauge(canvas, pitchRad, rollRad) {
const ctx = canvas.getContext('2d');
const s = canvas.width;
const c = s / 2;
const r = c - 2;
ctx.clearRect(0, 0, s, s);
drawBezel(ctx, c, c, r);
ctx.save();
ctx.beginPath();
ctx.arc(c, c, r - 6, 0, Math.PI * 2);
ctx.clip();
ctx.translate(c, c);
ctx.rotate(-rollRad);
const py = clamp(pitchRad * r * 1.4, -r * 0.7, r * 0.7);
ctx.fillStyle = '#2d7fb0';
ctx.fillRect(-r, -r * 1.8 + py, r * 2, r * 1.8);
ctx.fillStyle = '#8b5d33';
ctx.fillRect(-r, py, r * 2, r * 1.8);
ctx.strokeStyle = '#f5ecd8';
ctx.lineWidth = 2;
ctx.beginPath();
ctx.moveTo(-r, py);
ctx.lineTo(r, py);
ctx.stroke();
ctx.lineWidth = 1.2;
for (const deg of [-20, -10, 10, 20]) {
const off = -(deg * Math.PI / 180) * r * 1.4 + py;
const hw = Math.abs(deg) === 10 ? r * 0.22 : r * 0.34;
ctx.beginPath();
ctx.moveTo(-hw, off);
ctx.lineTo(hw, off);
ctx.stroke();
}
ctx.restore();
ctx.strokeStyle = '#f4a632';
ctx.lineWidth = 2.6;
ctx.beginPath();
ctx.moveTo(c - r * 0.42, c);
ctx.lineTo(c - r * 0.14, c);
ctx.lineTo(c - r * 0.14, c + 5);
ctx.moveTo(c + r * 0.42, c);
ctx.lineTo(c + r * 0.14, c);
ctx.lineTo(c + r * 0.14, c + 5);
ctx.stroke();
ctx.fillStyle = '#f4a632';
ctx.beginPath();
ctx.arc(c, c, 3.2, 0, Math.PI * 2);
ctx.fill();
drawGlassGlint(ctx, c, c, r);
}
export function drawAltimeterGauge(canvas, mslFt) {
const ctx = canvas.getContext('2d');
const s = canvas.width;
const c = s / 2;
const r = c - 2;
ctx.clearRect(0, 0, s, s);
drawBezel(ctx, c, c, r);
ctx.strokeStyle = '#f5ecd8';
ctx.fillStyle = '#f5ecd8';
ctx.font = `700 ${Math.round(s * 0.11)}px system-ui, sans-serif`;
ctx.textAlign = 'center';
ctx.textBaseline = 'middle';
for (let i = 0; i < 10; i++) {
const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
ctx.lineWidth = i % 2 === 0 ? 2 : 1.1;
ctx.beginPath();
ctx.moveTo(c + Math.cos(a) * (r - 15), c + Math.sin(a) * (r - 15));
ctx.lineTo(c + Math.cos(a) * (r - 9), c + Math.sin(a) * (r - 9));
ctx.stroke();
if (i % 2 === 0) ctx.fillText(String(i), c + Math.cos(a) * (r - 23), c + Math.sin(a) * (r - 23));
}
ctx.fillStyle = '#f0a435';
ctx.font = `800 ${Math.round(s * 0.078)}px system-ui, sans-serif`;
ctx.fillText('FT', c, c - r * 0.22);
ctx.fillStyle = '#090d12';
ctx.fillRect(c - 19, c + r * 0.3, 38, 13);
ctx.fillStyle = '#f8f3e4';
ctx.font = `800 ${Math.round(s * 0.095)}px monospace`;
ctx.fillText(String(Math.round(mslFt)), c, c + r * 0.37 + 1);
const ang10k = ((mslFt % 10000) / 10000) * Math.PI * 2;
const ang1k = ((mslFt % 1000) / 1000) * Math.PI * 2;
drawNeedle(ctx, c, c, r * 0.56, ang10k, '#f0a435', 3.4);
drawNeedle(ctx, c, c, r - 15, ang1k, '#f5ecd8', 2.2);
drawGlassGlint(ctx, c, c, r);
}
export function drawTurnCoordGauge(canvas, rollRad, slipDeg) {
const ctx = canvas.getContext('2d');
const s = canvas.width;
const c = s / 2;
const r = c - 2;
ctx.clearRect(0, 0, s, s);
drawBezel(ctx, c, c, r);
ctx.strokeStyle = '#f5ecd8';
ctx.lineWidth = 2;
ctx.beginPath();
ctx.moveTo(c - r * 0.65, c);
ctx.lineTo(c - r * 0.5, c);
ctx.moveTo(c + r * 0.65, c);
ctx.lineTo(c + r * 0.5, c);
ctx.stroke();
ctx.save();
ctx.translate(c, c - 4);
ctx.rotate(clamp(rollRad * 0.75, -0.55, 0.55));
ctx.fillStyle = '#f5ecd8';
ctx.fillRect(-r * 0.44, -2, r * 0.88, 4);
ctx.fillRect(-2, -10, 4, 14);
ctx.restore();
const tubeY = c + r * 0.34;
ctx.fillStyle = '#f5ecd8';
ctx.fillRect(c - r * 0.44, tubeY - 6, r * 0.88, 12);
const ballX = c + clamp(slipDeg / 18, -1, 1) * r * 0.34;
ctx.fillStyle = '#18202a';
ctx.beginPath();
ctx.arc(ballX, tubeY, 5.2, 0, Math.PI * 2);
ctx.fill();
ctx.strokeStyle = '#18202a';
ctx.lineWidth = 1.6;
ctx.beginPath();
ctx.moveTo(c - 7, tubeY - 7);
ctx.lineTo(c - 7, tubeY + 7);
ctx.moveTo(c + 7, tubeY - 7);
ctx.lineTo(c + 7, tubeY + 7);
ctx.stroke();
ctx.fillStyle = '#f0a435';
ctx.font = `700 ${Math.round(s * 0.085)}px system-ui, sans-serif`;
ctx.textAlign = 'center';
ctx.fillText('TURN', c, c - r * 0.48);
drawGlassGlint(ctx, c, c, r);
}
export function drawHeadingGauge(canvas, headingDeg, bugDeg) {
const ctx = canvas.getContext('2d');
const s = canvas.width;
const c = s / 2;
const r = c - 2;
ctx.clearRect(0, 0, s, s);
drawBezel(ctx, c, c, r);
ctx.save();
ctx.translate(c, c);
ctx.rotate((-headingDeg * Math.PI) / 180);
ctx.strokeStyle = '#f5ecd8';
ctx.fillStyle = '#f5ecd8';
ctx.font = `700 ${Math.round(s * 0.11)}px system-ui, sans-serif`;
ctx.textAlign = 'center';
ctx.textBaseline = 'middle';
const labels = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' };
for (let d = 0; d < 360; d += 30) {
const a = (d * Math.PI) / 180 - Math.PI / 2;
ctx.lineWidth = d % 90 === 0 ? 2.2 : 1.1;
ctx.beginPath();
ctx.moveTo(Math.cos(a) * (r - 13), Math.sin(a) * (r - 13));
ctx.lineTo(Math.cos(a) * (r - 7), Math.sin(a) * (r - 7));
ctx.stroke();
if (labels[d]) {
ctx.fillStyle = '#f4a632';
ctx.fillText(labels[d], Math.cos(a) * (r - 19), Math.sin(a) * (r - 19));
}
}
const ba = (bugDeg * Math.PI) / 180 - Math.PI / 2;
ctx.fillStyle = '#3ec1d3';
ctx.beginPath();
ctx.arc(Math.cos(ba) * (r - 9), Math.sin(ba) * (r - 9), 3.6, 0, Math.PI * 2);
ctx.fill();
ctx.restore();
ctx.strokeStyle = 'rgba(244,166,50,0.45)';
ctx.lineWidth = 1.6;
ctx.beginPath();
ctx.moveTo(c, c - 13);ctx.lineTo(c, c + 12);
ctx.moveTo(c - 12, c);ctx.lineTo(c + 12, c);
ctx.stroke();
ctx.fillStyle = '#090d12';
ctx.fillRect(c - 15, c - 6, 30, 12);
ctx.fillStyle = '#f8f3e4';
ctx.font = `800 ${Math.round(s * 0.095)}px monospace`;
ctx.textAlign = 'center';
ctx.fillText(`${fmtPad3(headingDeg)}°`, c, c + 1);
drawGlassGlint(ctx, c, c, r);
}
export function drawVsiGauge(canvas, vsFpm) {
const ctx = canvas.getContext('2d');
const s = canvas.width;
const c = s / 2;
const r = c - 2;
ctx.clearRect(0, 0, s, s);
drawBezel(ctx, c, c, r);
const clamped = clamp(vsFpm, -2000, 2000);
const toAng = (f) => -Math.PI * 0.5 + (f / 2000) * Math.PI * 0.85;
ctx.strokeStyle = '#f5ecd8';
ctx.fillStyle = '#f5ecd8';
ctx.font = `700 ${Math.round(s * 0.095)}px system-ui, sans-serif`;
ctx.textAlign = 'center';
ctx.textBaseline = 'middle';
for (const f of [-2000, -1000, 0, 1000, 2000]) {
const a = toAng(f) - Math.PI / 2;
ctx.beginPath();
ctx.moveTo(c + Math.cos(a) * (r - 17), c + Math.sin(a) * (r - 17));
ctx.lineTo(c + Math.cos(a) * (r - 9), c + Math.sin(a) * (r - 9));
ctx.stroke();
ctx.fillText(String(Math.abs(f) / 1000), c + Math.cos(a) * (r - 27), c + Math.sin(a) * (r - 27));
}
ctx.fillStyle = '#f0a435';
ctx.font = `800 ${Math.round(s * 0.072)}px system-ui, sans-serif`;
ctx.fillText('VS', c, c - r * 0.22);
ctx.fillStyle = '#090d12';
ctx.fillRect(c - 19, c + r * 0.24, 38, 14);
ctx.fillStyle = clamped < -600 ? '#ff7c61' : '#f5ecd8';
ctx.font = `800 ${Math.round(s * 0.095)}px monospace`;
ctx.fillText(`${vsFpm >= 0 ? '+' : ''}${Math.round(vsFpm)}`, c, c + r * 0.32 + 1);
drawNeedle(ctx, c, c, r - 15, toAng(clamped), clamped < -600 ? '#ff6b4a' : '#f5ecd8', 2.4);
drawGlassGlint(ctx, c, c, r);
}
export function drawMiniChart(canvas, flight, sector, rings, stormRatio) {
const ctx = canvas.getContext('2d');
const s = canvas.width;
const c = s / 2;
const r = c - 4;
ctx.clearRect(0, 0, s, s);
ctx.save();
ctx.beginPath();
ctx.arc(c, c, r, 0, Math.PI * 2);
ctx.clip();
const bg = ctx.createRadialGradient(c, c, 8, c, c, r);
bg.addColorStop(0, '#2a4d5c');
bg.addColorStop(1, '#182c3a');
ctx.fillStyle = bg;
ctx.fillRect(0, 0, s, s);
ctx.strokeStyle = 'rgba(200, 224, 232, 0.22)';
ctx.lineWidth = 1;
for (const cr of [r * 0.35, r * 0.65, r * 0.92]) {
ctx.beginPath();
ctx.arc(c, c, cr, 0, Math.PI * 2);
ctx.stroke();
}
const stormY = -10 + stormRatio * s * 0.42;
ctx.fillStyle = 'rgba(84, 62, 138, 0.55)';
ctx.fillRect(0, 0, s, Math.max(12, stormY));
ctx.strokeStyle = '#f0a435';
ctx.lineWidth = 2;
ctx.beginPath();
ctx.moveTo(0, Math.max(12, stormY));
ctx.lineTo(s, Math.max(12, stormY));
ctx.stroke();
const scale = 0.048;
const mapPt = (wx, wz) => ({
x: c + (wx - flight.x) * scale,
y: c + (wz - flight.z) * scale,
});
const af = getAirfieldForSector(sector.id);
const p1 = mapPt(af.centerX, af.centerZ - af.lengthM * 0.5);
const p2 = mapPt(af.centerX, af.centerZ + af.lengthM * 0.5);
ctx.strokeStyle = '#f4ede0';
ctx.lineWidth = 4;
ctx.beginPath();
ctx.moveTo(p1.x, p1.y);
ctx.lineTo(p2.x, p2.y);
ctx.stroke();
for (const rg of rings) {
if (rg.cleared) continue;
const rp = mapPt(rg.x, rg.z);
ctx.fillStyle = '#f4a632';
ctx.beginPath();
ctx.arc(rp.x, rp.y, 3.2, 0, Math.PI * 2);
ctx.fill();
}
ctx.translate(c, c);
ctx.rotate(-flight.visualYaw);
ctx.fillStyle = '#ff6b35';
ctx.strokeStyle = '#ffffff';
ctx.lineWidth = 1.2;
ctx.beginPath();
ctx.moveTo(0, -7);
ctx.lineTo(5, 6);
ctx.lineTo(0, 3);
ctx.lineTo(-5, 6);
ctx.closePath();
ctx.fill();
ctx.stroke();
ctx.restore();
ctx.strokeStyle = '#1b222c';
ctx.lineWidth = 4;
ctx.beginPath();
ctx.arc(c, c, r, 0, Math.PI * 2);
ctx.stroke();
ctx.strokeStyle = '#d4a34a';
ctx.lineWidth = 1.4;
ctx.beginPath();
ctx.arc(c, c, r - 2, 0, Math.PI * 2);
ctx.stroke();
}
export function renderAirframeSvg(damage) {
const col = (p) => (p >= 80 ? '#2fa85a' : p >= 55 ? '#e59524' : '#e04a2b');
return `<svg viewBox="0 0 110 72" width="104" height="68" aria-hidden="true"><rect x="49" y="6" width="12" height="58" rx="5" fill="${col(damage.airframe)}" stroke="#141a22" stroke-width="2"/><rect x="6" y="25" width="44" height="11" rx="3" fill="${col(damage.leftAileron)}" stroke="#141a22" stroke-width="2"/><rect x="60" y="25" width="44" height="11" rx="3" fill="${col(damage.airframe)}" stroke="#141a22" stroke-width="2"/><rect x="20" y="34" width="24" height="6" rx="2" fill="${col(damage.leftFlap)}" stroke="#141a22" stroke-width="1.6"/><rect x="66" y="34" width="24" height="6" rx="2" fill="${col(damage.rightFlap)}" stroke="#141a22" stroke-width="1.6"/><rect x="38" y="54" width="34" height="7" rx="2" fill="${col(damage.airframe)}" stroke="#141a22" stroke-width="1.8"/><circle cx="55" cy="12" r="6" fill="${col(damage.engine)}" stroke="#141a22" stroke-width="2"/><circle cx="42" cy="40" r="4" fill="${col(damage.gear)}" stroke="#141a22" stroke-width="1.6"/><circle cx="68" cy="40" r="4" fill="${col(damage.gear)}" stroke="#141a22" stroke-width="1.6"/></svg>`;
}
export function renderCrewPortraitSvg(crew) {
return `<svg viewBox="0 0 48 48" width="44" height="44" aria-hidden="true">
<rect width="48" height="48" rx="6" fill="#233447" stroke="#141b24" stroke-width="2"/>
<path d="M4 48 L12 33 L36 33 L44 48 Z" fill="${crew.color}" stroke="#141b24" stroke-width="1.6"/>
<path d="M16 33 L24 41 L32 33 L28 31 L20 31 Z" fill="${crew.hat}" stroke="#141b24" stroke-width="1.2"/>
<path d="M16 18 L18 11 L30 11 L32 18 L30 28 L24 32 L18 28 Z" fill="#dfa97e" stroke="#141b24" stroke-width="1.4"/>
<path d="M24 11 L30 11 L32 18 L30 28 L24 32 Z" fill="rgba(70,40,20,0.16)"/>
<path d="M14 17 L16 9 L32 9 L34 17 L28 15 L20 15 Z" fill="${crew.hat}" stroke="#141b24" stroke-width="1.4"/>
<rect x="16" y="13" width="7" height="4.2" rx="1.2" fill="#8fd3e8" stroke="#141b24" stroke-width="1.2"/>
<rect x="25" y="13" width="7" height="4.2" rx="1.2" fill="#8fd3e8" stroke="#141b24" stroke-width="1.2"/>
<rect x="13" y="18" width="3.5" height="8" rx="1.5" fill="#273240" stroke="#141b24" stroke-width="1"/>
<rect x="31.5" y="18" width="3.5" height="8" rx="1.5" fill="#273240" stroke="#141b24" stroke-width="1"/>
<path d="M14 24 L22 27.5" stroke="#141b24" stroke-width="1.5" stroke-linecap="round"/>
<rect x="21.5" y="26.3" width="3.2" height="2.4" rx="1" fill="#141b24"/>
<path d="M19 20.5 L22 20.8 M26 20.8 L29 20.5 M24 21 L23.5 24.5 L25 24.5" stroke="#141b24" stroke-width="1.3" fill="none" stroke-linecap="round"/>
</svg>`;
}
export function renderAirframeThumbSvg(af) {
const gear = af.hasSkis
? `<rect x="24" y="22" width="16" height="2.4" rx="1" fill="${af.livery.accent}"/>`
: `<circle cx="30" cy="22" r="3.6" fill="#181f27" stroke="#c8d2de" stroke-width="0.9"/>`;
const prop = af.engines === 2
? `<rect x="26" y="10" width="9" height="4" rx="1.5" fill="${af.livery.accent}"/><line x1="25" y1="6" x2="25" y2="18" stroke="#dbe5f0" stroke-width="1.4"/>`
: `<line x1="48" y1="7" x2="48" y2="21" stroke="#dbe5f0" stroke-width="1.4"/>`;
return `<svg viewBox="0 0 56 28" width="46" height="22" aria-hidden="true">
<path d="M8 10 L11 4 L16 4 L15 12 L42 12 L47 13 L47 18 L12 18 Z" fill="${af.livery.primary}" stroke="#141b24" stroke-width="1.2"/>
<path d="M8 10 L11 4 L16 4 L15 11 Z" fill="${af.livery.accent}"/>
<rect x="22" y="8" width="18" height="2.6" rx="1" fill="${af.livery.accent}"/>
<rect x="14" y="14.2" width="32" height="1.8" fill="${af.livery.stripe}"/>
${prop}${gear}</svg>`;
}
export function renderFeatIconSvg(idx) {
const paths = ['M2 10 L10 3 L12 10 Z', 'M2 9 L6 4 L10 9 Z', 'M2 6 L10 6 M6 2 L6 10', 'M6 1 L8 5 L12 6 L8 7 L6 11 L4 7 L0 6 L4 5 Z'];
return `<svg viewBox="0 0 12 12" width="9" height="9" aria-hidden="true"><path d="${paths[idx % 4]}" fill="currentColor"/></svg>`;
}
export function drawFlightRecorderChart(canvas, samples, events) {
const ctx = canvas.getContext('2d');
const w = canvas.width;
const h = canvas.height;
ctx.clearRect(0, 0, w, h);
ctx.fillStyle = '#fcf8ec';
ctx.fillRect(0, 0, w, h);
const padL = 44;
const padR = 40;
const padT = 26;
const padB = 26;
const pw = w - padL - padR;
const ph = h - padT - padB;
ctx.strokeStyle = 'rgba(42, 34, 24, 0.14)';
ctx.lineWidth = 1;
for (let i = 0; i <= 5; i++) {
const gy = padT + (i / 5) * ph;
ctx.beginPath();
ctx.moveTo(padL, gy);
ctx.lineTo(padL + pw, gy);
ctx.stroke();
}
for (let i = 0; i <= 8; i++) {
const gx = padL + (i / 8) * pw;
ctx.beginPath();
ctx.moveTo(gx, padT);
ctx.lineTo(gx, padT + ph);
ctx.stroke();
}
if (!samples || samples.length < 2) {
ctx.fillStyle = '#574636';
ctx.font = '700 13px system-ui, sans-serif';
ctx.textAlign = 'center';
ctx.fillText('No telemetry recorded yet — fly a sortie to plot Flight Recorder data.', w / 2, h / 2);
return;
}
const maxT = Math.max(10, samples[samples.length - 1].t);
const alts = samples.map((s) => s.altFt);
const spds = samples.map((s) => s.speedKt);
const minAlt = Math.max(0, Math.min(...alts) - 200);
const maxAlt = Math.max(minAlt + 500, Math.max(...alts) + 200);
const minSpd = 20;
const maxSpd = Math.max(120, Math.max(...spds) + 15);
const xOf = (t) => padL + (clamp(t, 0, maxT) / maxT) * pw;
const yAlt = (a) => padT + (1 - (a - minAlt) / (maxAlt - minAlt)) * ph;
const ySpd = (v) => padT + (1 - (v - minSpd) / (maxSpd - minSpd)) * ph;
ctx.beginPath();
ctx.moveTo(xOf(samples[0].t), padT + ph);
for (const s of samples) ctx.lineTo(xOf(s.t), yAlt(s.altFt));
ctx.lineTo(xOf(samples[samples.length - 1].t), padT + ph);
ctx.closePath();
ctx.fillStyle = 'rgba(29, 108, 128, 0.14)';
ctx.fill();
ctx.strokeStyle = '#134d5c';
ctx.lineWidth = 2.6;
ctx.beginPath();
samples.forEach((s, i) => (i === 0 ? ctx.moveTo(xOf(s.t), yAlt(s.altFt)) : ctx.lineTo(xOf(s.t), yAlt(s.altFt))));
ctx.stroke();
ctx.strokeStyle = '#b52d14';
ctx.lineWidth = 2.2;
ctx.beginPath();
samples.forEach((s, i) => (i === 0 ? ctx.moveTo(xOf(s.t), ySpd(s.speedKt)) : ctx.lineTo(xOf(s.t), ySpd(s.speedKt))));
ctx.stroke();
for (const ev of events.slice(0, 7)) {
const ex = xOf(ev.t);
ctx.strokeStyle = ev.kind === 'bad' ? '#b52d14' : ev.kind === 'good' ? '#1b6e3a' : '#4a3869';
ctx.setLineDash([4, 3]);
ctx.lineWidth = 1.4;
ctx.beginPath();
ctx.moveTo(ex, padT);
ctx.lineTo(ex, padT + ph);
ctx.stroke();
ctx.setLineDash([]);
ctx.fillStyle = ctx.strokeStyle;
ctx.beginPath();
ctx.arc(ex, padT + 4, 4, 0, Math.PI * 2);
ctx.fill();
ctx.save();
ctx.font = '700 9px monospace';
ctx.textAlign = 'center';
ctx.fillText(ev.label, ex, padT - 7);
ctx.restore();
}
ctx.fillStyle = '#134d5c';
ctx.font = '800 9px monospace';
ctx.textAlign = 'left';
ctx.fillText(`ALT FT (${Math.round(maxAlt).toLocaleString('en-US')})`, 6, padT + 4);
ctx.fillText(`${Math.round(minAlt).toLocaleString('en-US')}`, 6, padT + ph);
ctx.fillStyle = '#b52d14';
ctx.textAlign = 'right';
ctx.fillText(`${Math.round(maxSpd)} KT`, w - 4, padT + 4);
ctx.fillText(`${Math.round(minSpd)} KT`, w - 4, padT + ph);
ctx.fillStyle = '#574636';
ctx.textAlign = 'center';
for (let i = 0; i <= 4; i++) {
const tVal = (maxT * i) / 4;
ctx.fillText(`${Math.floor(tVal / 60)}:${String(Math.floor(tVal % 60)).padStart(2, '0')}`, padL + (pw * i) / 4, h - 8);
}
ctx.fillStyle = '#134d5c';
ctx.textAlign = 'left';
ctx.fillText('— ALT FT', padL + 4, padT + ph - 6);
ctx.fillStyle = '#b52d14';
ctx.fillText('— SPEED KT', padL + 74, padT + ph - 6);
}
export function drawTouchdownPlan(canvas, td) {
const ctx = canvas.getContext('2d');
const w = canvas.width;
const h = canvas.height;
ctx.clearRect(0, 0, w, h);
ctx.fillStyle = '#2f5d5b';
ctx.fillRect(0, 0, w, h);
ctx.fillStyle = '#363f4c';
ctx.fillRect(10, 14, w - 20, h - 28);
ctx.strokeStyle = '#f5ecd8';
ctx.lineWidth = 2;
ctx.setLineDash([10, 8]);
ctx.beginPath();
ctx.moveTo(22, h / 2);
ctx.lineTo(w - 22, h / 2);
ctx.stroke();
ctx.setLineDash([]);
ctx.fillStyle = 'rgba(218, 152, 42, 0.42)';
ctx.fillRect(Math.round(w * 0.2), 16, Math.round(w * 0.36), h - 32);
ctx.fillStyle = '#f5ecd8';
ctx.font = '800 12px monospace';
ctx.textAlign = 'left';
ctx.fillText(td.rwyNum || '27', 16, 28);
const px = clamp(24 + (td.distPastThrM / 290) * (w - 48), 28, w - 28);
const py = clamp(h / 2 + (td.offClM / 14) * ((h - 36) / 2), 20, h - 20);
ctx.fillStyle = td.grade === 'CRASH' ? '#e03e2d' : '#f4a632';
ctx.strokeStyle = '#141a22';
ctx.lineWidth = 2;
ctx.beginPath();
ctx.moveTo(px, py - 8);
ctx.lineTo(px + 8, py);
ctx.lineTo(px, py + 8);
ctx.lineTo(px - 8, py);
ctx.closePath();
ctx.fill();
ctx.stroke();
ctx.save();
ctx.translate(w - 66, h / 2 + 2);
ctx.rotate(-0.14);
ctx.fillStyle = '#f4ebd4';
ctx.strokeStyle = td.grade === 'CRASH' ? '#c93022' : '#1b5e3f';
ctx.lineWidth = 2.4;
ctx.fillRect(-44, -13, 88, 26);
ctx.strokeRect(-44, -13, 88, 26);
ctx.fillStyle = td.grade === 'CRASH' ? '#c93022' : '#1b5e3f';
ctx.font = '900 12px system-ui, sans-serif';
ctx.textAlign = 'center';
ctx.textBaseline = 'middle';
ctx.fillText(td.grade || 'SMOOTH', 0, 0);
ctx.restore();
}
