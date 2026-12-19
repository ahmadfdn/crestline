import { clamp, lerp } from './math.js';
export const AIRFIELDS = {
khangri_27:{id:'khangri_27',icao:'VNKR',name:'KHANGRI',rwyNum:'27',headingDeg:270,centerX:0,centerZ:-520,lengthM:290,widthM:28,baseY:168,slopeRatio:0.085},
sera_09:{id:'sera_09',icao:'VNSG',name:'SERA RIDGE',rwyNum:'09',headingDeg:90,centerX:0,centerZ:-540,lengthM:270,widthM:26,baseY:192,slopeRatio:0.095},
nubra_18:{id:'nubra_18',icao:'VNNB',name:'NUBRA GLACIER',rwyNum:'18',headingDeg:180,centerX:0,centerZ:-510,lengthM:320,widthM:30,baseY:210,slopeRatio:0.06},
};
function hash2(ix, iz, seed) {
let n = Math.imul(ix, 374761393) + Math.imul(iz, 668265263) + Math.imul(seed, 1442695041);
n = (n ^ (n >>> 13)) >>> 0;
n = Math.imul(n, 1274126177) >>> 0;
return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
function valueNoise(x, z, seed) {
const ix = Math.floor(x);
const iz = Math.floor(z);
const fx = x - ix;
const fz = z - iz;
const ux = fx * fx * (3 - 2 * fx);
const uz = fz * fz * (3 - 2 * fz);
const a = hash2(ix, iz, seed);
const b = hash2(ix + 1, iz, seed);
const c = hash2(ix, iz + 1, seed);
const d = hash2(ix + 1, iz + 1, seed);
return lerp(lerp(a, b, ux), lerp(c, d, ux), uz);
}
function ridgedFbm(x, z, seed) {
let sum = 0;
let amp = 0.55;
let freq = 1;
for (let i = 0; i < 4; i++) {
const n = valueNoise(x * freq, z * freq, seed + i * 31);
const ridge = 1 - Math.abs(n * 2 - 1);
sum += ridge * ridge * amp;
freq *= 2.08;
amp *= 0.48;
}
return sum;
}
export function getAirfieldForSector(sectorId) {
if (sectorId === 'sera') return AIRFIELDS.sera_09;
if (sectorId === 'nubra') return AIRFIELDS.nubra_18;
return AIRFIELDS.khangri_27;
}
export function getRunwayElevationAt(af, z) {
const t = clamp((af.centerZ + af.lengthM * 0.5 - z) / af.lengthM, 0, 1);
return af.baseY + t * af.lengthM * af.slopeRatio;
}
export function getRunwayThresholdPos(af) {
return { x: af.centerX, y: af.baseY, z: af.centerZ + af.lengthM * 0.5 };
}
export function sampleRawHeight(x, z, sectorId) {
const seed = sectorId === 'sera' ? 202 : sectorId === 'nubra' ? 303 : 101;
const af = getAirfieldForSector(sectorId);
const valleyCenter = Math.sin(z * 0.0028 + seed) * 140;
const distFromValley = Math.abs(x - valleyCenter);
const valleyWidth = sectorId === 'sera' ? 240 : sectorId === 'nubra' ? 340 : 300;
const corridor = clamp((distFromValley - valleyWidth * 0.35) / valleyWidth, 0, 1);
const ridge = ridgedFbm(x * 0.00145, z * 0.00145, seed);
const detail = valueNoise(x * 0.0055, z * 0.0055, seed + 77) * 28;
let h = 24 + ridge * (230 + 360 * corridor) + detail;
const approachFactor = clamp((z - (af.centerZ - 40)) / 900, 0, 1);
const approachMask = clamp(Math.abs(x - af.centerX) / 210, 0, 1);
h = lerp(h * 0.32 + 22, h, lerp(approachMask, 1, 1 - approachFactor * 0.85));
const distBehind = (af.centerZ - af.lengthM * 0.5) - z;
if (distBehind > 0) {
const wall = clamp(distBehind / 620, 0, 1);
const backPeaks = ridgedFbm(x * 0.0021, z * 0.0021, seed + 55);
h = Math.max(h, af.baseY + 25 + wall * wall * (210 + backPeaks * 440));
}
const sideSpire = Math.max(0, Math.abs(x) - 290) / 550;
if (sideSpire > 0) {
h += sideSpire * sideSpire * (170 + ridgedFbm(x * 0.0026, z * 0.0026, seed + 99) * 280);
}
const dx = Math.abs(x - af.centerX);
const dz = z - af.centerZ;
const rwyHalfW = af.widthM * 0.5 + 34;
const rwyHalfL = af.lengthM * 0.5 + 48;
const apronDx = Math.abs(x - (af.centerX + 52));
const apronDz = Math.abs(z - (af.centerZ - 55));
if (dx < rwyHalfW + 85 && Math.abs(dz) < rwyHalfL + 90) {
const ex = clamp((dx - rwyHalfW) / 85, 0, 1);
const ez = clamp((Math.abs(dz) - rwyHalfL) / 90, 0, 1);
const blend = Math.max(ex, ez);
const smooth = blend * blend * (3 - 2 * blend);
const padY = getRunwayElevationAt(af, z) - 0.35;
h = lerp(padY, h, smooth);
}
if (apronDx < 70 && apronDz < 70) {
const b = Math.max(clamp((apronDx - 42) / 28, 0, 1), clamp((apronDz - 42) / 28, 0, 1));
const sm = b * b * (3 - 2 * b);
const apronY = getRunwayElevationAt(af, af.centerZ - 55) - 0.3;
h = lerp(apronY, h, sm);
}
const beforeThr = z - (af.centerZ + af.lengthM * 0.5 + 14);
if (beforeThr > 0 && beforeThr < 260 && dx < 140) {
const dropT = clamp(beforeThr / 90, 0, 1) * (1 - clamp((dx - 40) / 100, 0, 1));
h = lerp(h, Math.min(h, 54), dropT * 0.85);
}
return clamp(h, 12, 920);
}
export function getRidgeDraftFpm(x, z, sectorId, windKt) {
const hC = sampleRawHeight(x, z, sectorId);
const hW = sampleRawHeight(x - 35, z, sectorId);
const hE = sampleRawHeight(x + 35, z, sectorId);
const slopeX = (hE - hW) / 70;
const agl = clamp(hC > 0 ? 1 : 0, 0, 1);
return clamp(-slopeX * windKt * 26 * agl, -420, 420);
}
