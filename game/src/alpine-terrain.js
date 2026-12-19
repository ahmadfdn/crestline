import * as THREE from 'three';
import { getAirfieldForSector } from './config.js';
import { clamp, lerp, mulberry32 } from './math.js';
import { createTerrainTexture } from './textures.js';
function hash2(ix, iz, seed) {
let n = Math.imul(ix, 374761393) + Math.imul(iz, 668265263) + Math.imul(seed, 1442695041);
n = (n ^ (n >>> 13)) >>> 0;
n = Math.imul(n, 1274126177) >>> 0;
return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
function valueNoise(x, z, seed) {
const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
const ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
return lerp(lerp(hash2(ix, iz, seed), hash2(ix + 1, iz, seed), ux), lerp(hash2(ix, iz + 1, seed), hash2(ix + 1, iz + 1, seed), ux), uz);
}
function ridgedFbm(x, z, seed) {
let sum = 0, amp = 0.55, freq = 1;
for (let i = 0; i < 4; i++) {
const r = 1 - Math.abs(valueNoise(x * freq, z * freq, seed + i * 31) * 2 - 1);
sum += r * r * amp; freq *= 2.08; amp *= 0.48;
}
return sum;
}
export function getRunwayElevationAt(af, z) {
return af.baseY + clamp((af.centerZ + af.lengthM * 0.5 - z) / af.lengthM, 0, 1) * af.lengthM * af.slopeRatio;
}
export function sampleRawHeight(x, z, sId) {
const seed = sId === 'sera' ? 202 : sId === 'nubra' ? 303 : 101;
const af = getAirfieldForSector(sId);
const vc = Math.sin(z * 0.0028 + seed) * 140;
const vw = sId === 'sera' ? 240 : sId === 'nubra' ? 340 : 300;
const cor = clamp((Math.abs(x - vc) - vw * 0.35) / vw, 0, 1);
let h = 24 + ridgedFbm(x * 0.00145, z * 0.00145, seed) * (230 + 360 * cor) + valueNoise(x * 0.0055, z * 0.0055, seed + 77) * 28;
const afF = clamp((z - (af.centerZ - 40)) / 900, 0, 1);
h = lerp(h * 0.32 + 22, h, lerp(clamp(Math.abs(x - af.centerX) / 210, 0, 1), 1, 1 - afF * 0.85));
const db = (af.centerZ - af.lengthM * 0.5) - z;
if (db > 0) {
const w = clamp(db / 620, 0, 1);
h = Math.max(h, af.baseY + 25 + w * w * (210 + ridgedFbm(x * 0.0021, z * 0.0021, seed + 55) * 440));
}
const sp = Math.max(0, Math.abs(x) - 290) / 550;
if (sp > 0) h += sp * sp * (170 + ridgedFbm(x * 0.0026, z * 0.0026, seed + 99) * 280);
const dx = Math.abs(x - af.centerX), dz = z - af.centerZ;
const rHW = af.widthM * 0.5 + 34, rHL = af.lengthM * 0.5 + 48;
if (dx < rHW + 85 && Math.abs(dz) < rHL + 90) {
const bl = Math.max(clamp((dx - rHW) / 85, 0, 1), clamp((Math.abs(dz) - rHL) / 90, 0, 1));
h = lerp(getRunwayElevationAt(af, z) - 0.35, h, bl * bl * (3 - 2 * bl));
}
const adx = Math.abs(x - (af.centerX + 52)), adz = Math.abs(z - (af.centerZ - 55));
if (adx < 70 && adz < 70) {
const bl = Math.max(clamp((adx - 42) / 28, 0, 1), clamp((adz - 42) / 28, 0, 1));
h = lerp(getRunwayElevationAt(af, af.centerZ - 55) - 0.3, h, bl * bl * (3 - 2 * bl));
}
const bt = z - (af.centerZ + af.lengthM * 0.5 + 14);
if (bt > 0 && bt < 260 && dx < 140) h = lerp(h, Math.min(h, 54), clamp(bt / 90, 0, 1) * (1 - clamp((dx - 40) / 100, 0, 1)) * 0.85);
return clamp(h, 12, 920);
}
export function getRidgeDraftFpm(x, z, sId, wKt) {
return clamp(-((sampleRawHeight(x + 35, z, sId) - sampleRawHeight(x - 35, z, sId)) / 70) * wKt * 26, -420, 420);
}
export function buildTerrainMesh(sector) {
const geo = new THREE.PlaneGeometry(2800, 2800, 124, 124); geo.rotateX(-Math.PI / 2);
const pos = geo.attributes.position, cols = new Float32Array(pos.count * 3);
const sC = new THREE.Color(sector.snowTint), rC = new THREE.Color(sector.rockTint), vC = new THREE.Color(sector.valleyTint), wC = new THREE.Color('#d2a37d'), cC = new THREE.Color('#3a506e'), tmp = new THREE.Color();
for (let i = 0; i < pos.count; i++) { const z = pos.getZ(i) - 300; pos.setZ(i, z); pos.setY(i, sampleRawHeight(pos.getX(i), z, sector.id)); }
geo.computeVertexNormals();
const norm = geo.attributes.normal;
for (let i = 0; i < pos.count; i++) {
const y = pos.getY(i), ny = norm.getY(i), nx = norm.getX(i);
if (y > 205 && ny > 0.56) tmp.copy(sC);
else if (y > 125 && ny > 0.63) tmp.copy(rC).lerp(sC, (y - 125) / 90);
else if (y < 90) tmp.copy(vC).lerp(rC, Math.max(0, (y - 25) / 75));
else tmp.copy(rC);
if (nx < -0.15 && sector.id === 'khangri') tmp.lerp(wC, 0.36);
else if (nx > 0.2) tmp.lerp(cC, 0.26);
cols[i * 3] = tmp.r; cols[i * 3 + 1] = tmp.g; cols[i * 3 + 2] = tmp.b;
}
geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: createTerrainTexture(sector.id), vertexColors: true, roughness: 0.92, metalness: 0.02 }));
mesh.receiveShadow = true; return mesh;
}
export function buildAlpinePines(sector) {
const grp = new THREE.Group(), rng = mulberry32(sector.id === 'sera' ? 88 : 44), af = getAirfieldForSector(sector.id), cnt = 135;
const lo = new THREE.InstancedMesh(new THREE.ConeGeometry(5.2, 13, 6), new THREE.MeshStandardMaterial({ color: '#1b3830', roughness: 0.95 }), cnt);
const hi = new THREE.InstancedMesh(new THREE.ConeGeometry(3.6, 11, 6), new THREE.MeshStandardMaterial({ color: '#274c41', roughness: 0.92 }), cnt);
const d1 = new THREE.Object3D(), d2 = new THREE.Object3D();
let pl = 0;
for (let i = 0; i < 650 && pl < cnt; i++) {
const x = (rng() - 0.5) * 1400, z = -900 + rng() * 1400;
if (Math.abs(x - af.centerX) < 120 && Math.abs(z - af.centerZ) < 250) continue;
const y = sampleRawHeight(x, z, sector.id);
if (y < 40 || y > 176) continue;
const s = 0.72 + rng() * 0.92, rot = rng() * Math.PI * 2;
d1.position.set(x, y + 5.5 * s, z); d1.scale.setScalar(s); d1.rotation.y = rot; d1.updateMatrix();
d2.position.set(x, y + 11.2 * s, z); d2.scale.setScalar(s); d2.rotation.y = rot + 0.5; d2.updateMatrix();
lo.setMatrixAt(pl, d1.matrix); hi.setMatrixAt(pl++, d2.matrix);
}
lo.count = hi.count = pl; grp.add(lo, hi); return grp;
}
