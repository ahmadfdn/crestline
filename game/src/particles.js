import * as THREE from 'three';
import { mulberry32 } from './math.js';
import { createCloudTexture } from './textures.js';
export function createParticleSystem(sct) {
const cnt = sct.precip === 'snow' ? 380 : 210;
const arr = new Float32Array(cnt * 3), rng = mulberry32(1299);
for (let i = 0; i < cnt; i++) {
arr[i * 3] = (rng() - 0.5) * 160;
arr[i * 3 + 1] = (rng() - 0.5) * 85;
arr[i * 3 + 2] = (rng() - 0.5) * 180;
}
const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
const snowPoints = new THREE.Points(geo, new THREE.PointsMaterial({ map: createCloudTexture(), color: 0xffffff, size: sct.precip === 'snow' ? 2.25 : 1.25, transparent: true, opacity: 0.64, depthWrite: false }));
const bArr = new Float32Array(32 * 3), bVel = [];
for (let i = 0; i < 32; i++) bVel.push({ x: 0, y: 0, z: 0 });
const bGeo = new THREE.BufferGeometry(); bGeo.setAttribute('position', new THREE.BufferAttribute(bArr, 3));
const burstPoints = new THREE.Points(bGeo, new THREE.PointsMaterial({ color: 0xffd166, size: 2.6, transparent: true, opacity: 0, depthWrite: false }));
return { snowPoints, burstPoints, bVel, burstLife: 0 };
}
export function spawnRingBurst(ps, pos) {
const p = ps.burstPoints.geometry.attributes.position, rng = mulberry32(Math.round(Math.abs(pos.x * 13 + pos.z * 7)));
for (let i = 0; i < 32; i++) {
const a = (i / 32) * Math.PI * 2, spd = 12 + rng() * 18;
p.setXYZ(i, pos.x, pos.y, pos.z);
ps.bVel[i] = { x: Math.cos(a) * spd, y: Math.sin(a) * spd, z: (rng() - 0.5) * 8 };
}
p.needsUpdate = true; ps.burstLife = 1; ps.burstPoints.material.opacity = 1;
}
export function updateParticles(ps, fl, sct, dt, vis) {
ps.snowPoints.visible = vis;
if (vis) {
ps.snowPoints.position.set(fl.x, fl.y, fl.z - 40);
const pp = ps.snowPoints.geometry.attributes.position, wDx = -fl.crosswindKt * 0.45;
for (let i = 0; i < pp.count; i++) {
let px = pp.getX(i) + wDx * dt, py = pp.getY(i) - dt * (sct.precip === 'snow' ? 18 : 10), pz = pp.getZ(i) + dt * fl.speedMs * 0.8;
if (px > 80) px = -80; else if (px < -80) px = 80;
if (py < -42) py = 42;
if (pz > 90) pz = -90;
pp.setXYZ(i, px, py, pz);
}
pp.needsUpdate = true;
}
if (ps.burstLife > 0) {
ps.burstLife = Math.max(0, ps.burstLife - dt * 1.4);
ps.burstPoints.material.opacity = ps.burstLife;
const bp = ps.burstPoints.geometry.attributes.position;
for (let i = 0; i < 32; i++) bp.setXYZ(i, bp.getX(i) + ps.bVel[i].x * dt, bp.getY(i) + ps.bVel[i].y * dt, bp.getZ(i) + ps.bVel[i].z * dt);
bp.needsUpdate = true;
}
}
