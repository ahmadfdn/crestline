import * as THREE from 'three';
import { mulberry32 } from './math.js';
const mkC = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export function createTerrainTexture(sId) {
const c = mkC(256, 256), x = c.getContext('2d'), rng = mulberry32(sId === 'sera' ? 912 : sId === 'nubra' ? 408 : 517);
x.fillStyle = '#d4d9df'; x.fillRect(0, 0, 256, 256); x.lineWidth = 1;
for (let i = 0; i < 64; i++) {
const y = i * 4;
x.strokeStyle = i % 2 ? 'rgba(42,56,74,0.12)' : 'rgba(255,255,255,0.22)';
x.beginPath(); x.moveTo(0, y); x.lineTo(256, y + (rng() - 0.5) * 18); x.stroke();
}
for (let i = 0; i < 3600; i++) {
const px = rng() * 256, py = rng() * 256, w = 1 + rng() * 1.4;
x.fillStyle = rng() > 0.48 ? 'rgba(255,255,255,0.2)' : 'rgba(30,42,58,0.14)';
x.fillRect(px, py, w, w);
}
const tx = new THREE.CanvasTexture(c);
tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(28, 28); tx.colorSpace = THREE.SRGBColorSpace; return tx;
}
export function createRunwayTexture(rwyNum) {
const c = mkC(256, 1024), x = c.getContext('2d'), rng = mulberry32(7331);
x.fillStyle = '#2d3540'; x.fillRect(0, 0, 256, 1024);
for (let i = 0; i < 6000; i++) {
const w = 1 + rng() * 1.8;
x.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(8,12,18,0.2)';
x.fillRect(rng() * 256, rng() * 1024, w, w);
}
for (let y = 0; y < 1024; y += 8) {
x.fillStyle = 'rgba(242,247,252,0.6)';
x.fillRect(0, y, 8 + rng() * 14, 10); x.fillRect(256 - (8 + rng() * 14), y, 22, 10);
}
x.fillStyle = '#f2ede0'; x.fillRect(18, 12, 6, 1000); x.fillRect(232, 12, 6, 1000);
for (let i = 0; i < 6; i++) { const bx = 36 + i * 32; x.fillRect(bx, 896, 16, 84); x.fillRect(bx, 44, 16, 84); }
x.fillStyle = '#f5f0e1'; x.font = '900 74px system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
x.fillText(rwyNum, 128, 820);
x.fillRect(62, 690, 32, 58); x.fillRect(162, 690, 32, 58);
for (let y = 160; y < 740; y += 64) x.fillRect(123, y, 10, 36);
for (let i = 0; i < 42; i++) { x.fillStyle = 'rgba(12,15,20,0.24)'; x.fillRect(82 + rng() * 92, 520 + rng() * 290, 3 + rng() * 4, 30 + rng() * 70); }
const tx = new THREE.CanvasTexture(c); tx.anisotropy = 4; tx.colorSpace = THREE.SRGBColorSpace; return tx;
}
export function createAircraftTexture(af) {
const c = mkC(256, 256), x = c.getContext('2d'), rng = mulberry32(af.id.length * 919);
x.fillStyle = af.livery.primary; x.fillRect(0, 0, 256, 256);
for (let y = 0; y < 256; y += 2) { x.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(18,26,38,0.04)'; x.fillRect(0, y, 256, 1); }
x.fillStyle = af.livery.accent; x.fillRect(0, 88, 256, 52);
x.fillStyle = af.livery.stripe; x.fillRect(0, 140, 256, 12); x.fillRect(0, 76, 256, 8);
x.strokeStyle = 'rgba(20,28,38,0.28)'; x.lineWidth = 1.4;
for (let px = 32; px < 256; px += 64) { x.beginPath(); x.moveTo(px, 0); x.lineTo(px, 256); x.stroke(); }
x.fillStyle = 'rgba(20,28,38,0.24)';
for (let px = 38; px < 256; px += 64) for (let py = 12; py < 256; py += 16) x.fillRect(px, py, 2, 2);
x.fillStyle = '#182230'; x.font = '800 32px monospace'; x.fillText(af.code, 18, 206);
const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx;
}
export function createCloudTexture() {
const c = mkC(128, 128), x = c.getContext('2d'), g = x.createRadialGradient(64, 58, 8, 64, 64, 62);
g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(0.5, 'rgba(222,232,246,0.62)'); g.addColorStop(1, 'rgba(196,210,232,0)');
x.fillStyle = g; x.fillRect(0, 0, 128, 128);
const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx;
}
export function createApronTexture() {
const c = mkC(256, 256), x = c.getContext('2d'), rng = mulberry32(421);
x.fillStyle = '#4a5460'; x.fillRect(0, 0, 256, 256);
for (let i = 0; i < 3200; i++) { x.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(15,20,28,0.16)'; x.fillRect(rng() * 256, rng() * 256, 2, 2); }
x.strokeStyle = 'rgba(22,28,36,0.45)'; x.lineWidth = 2;
for (let g = 0; g <= 256; g += 64) { x.beginPath(); x.moveTo(g, 0); x.lineTo(g, 256); x.stroke(); x.beginPath(); x.moveTo(0, g); x.lineTo(256, g); x.stroke(); }
x.strokeStyle = '#e8a82c'; x.lineWidth = 5; x.setLineDash([16, 12]); x.beginPath(); x.moveTo(0, 210); x.lineTo(256, 210); x.stroke();
const tx = new THREE.CanvasTexture(c); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(3, 3); tx.colorSpace = THREE.SRGBColorSpace; return tx;
}
export function createCorrugatedTexture(base = '#c8bfb0', seam = '#6e6659') {
const c = mkC(128, 128), x = c.getContext('2d'), rng = mulberry32(base.charCodeAt(1) * 77);
x.fillStyle = base; x.fillRect(0, 0, 128, 128);
for (let px = 0; px < 128; px += 8) { x.fillStyle = 'rgba(255,255,255,0.11)'; x.fillRect(px, 0, 3, 128); x.fillStyle = 'rgba(0,0,0,0.14)'; x.fillRect(px + 4, 0, 2, 128); }
x.fillStyle = seam; x.fillRect(0, 62, 128, 3);
for (let i = 0; i < 600; i++) { x.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(15,20,28,0.1)'; x.fillRect(rng() * 128, rng() * 128, 2, 2); }
const tx = new THREE.CanvasTexture(c); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(2, 1); tx.colorSpace = THREE.SRGBColorSpace; return tx;
}
export function createWindsockTexture() {
const c = mkC(64, 128), x = c.getContext('2d');
for (let i = 0; i < 5; i++) { x.fillStyle = i % 2 === 0 ? '#ff551a' : '#f7f4ec'; x.fillRect(0, i * 26, 64, 26); }
const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx;
}
