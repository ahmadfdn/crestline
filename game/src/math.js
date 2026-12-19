import { BASE_ELEVATION_FT, METERS_TO_FEET, MS_TO_KNOTS, METERS_TO_NM, REFITS } from './config.js';
export function mulberry32(seed) {
let a = seed >>> 0;
return function nextRand() {
a = (a + 0x6d2b79f5) >>> 0;
let t = Math.imul(a ^ (a >>> 15), 1 | a);
t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
}
export function clamp(val, min, max) {
return val < min ? min : val > max ? max : val;
}
export function lerp(a, b, t) {
return a + (b - a) * t;
}
export function damp(current, target, lambda, dt) {
return lerp(current, target, 1 - Math.exp(-lambda * dt));
}
export function wrapDeg(deg) {
const m = deg % 360;
return m < 0 ? m + 360 : m;
}
export function angleDiffDeg(a, b) {
let d = ((b - a + 540) % 360) - 180;
if (d < -180) d += 360;
return d;
}
export function compassLabel(deg) {
const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
return dirs[Math.round(wrapDeg(deg) / 22.5) % 16];
}
export function worldYToMslFt(yMeters) {
return BASE_ELEVATION_FT + yMeters * METERS_TO_FEET;
}
export function worldYToAglFt(yMeters, groundY) {
return Math.max(0, (yMeters - groundY) * METERS_TO_FEET);
}
export function msToKt(ms) {
return Math.max(0, ms * MS_TO_KNOTS);
}
export function metersToNm(m) {
return Math.max(0, m * METERS_TO_NM);
}
export function computeAirDensityRatio(altFt, tempOffsetC = 0) {
const isaTempK = 288.15 - 0.0019812 * altFt;
const actualTempK = Math.max(210, isaTempK + tempOffsetC);
const pressureRatio = Math.pow(Math.max(0.25, 1 - 6.87558e-6 * altFt), 5.25588);
return clamp((pressureRatio * 288.15) / actualTempK, 0.42, 1.05);
}
export function computeDensityAltitudeFt(mslFt, tempOffsetC = 4) {
const sigma = computeAirDensityRatio(mslFt, tempOffsetC);
return Math.round(mslFt + (1 - sigma) * 1450);
}
export function computeEffectiveStallKt(airframe, totalWeightKg, mslFt, flaps, icingPct, mods) {
const baseStall = flaps >= 2 ? airframe.stallFlap2Kt : flaps === 1 ? lerp(airframe.stallCleanKt, airframe.stallFlap2Kt, 0.55) : airframe.stallCleanKt;
const weightFactor = Math.sqrt(clamp(totalWeightKg / airframe.maxTakeoffKg, 0.55, 1.18));
const sigma = computeAirDensityRatio(mslFt, 4);
const densityFactor = Math.pow(1 / sigma, 0.24 * (1 - (mods?.densityMitigation ?? 0)));
const icingAdd = (icingPct / 100) * 11;
const stallAdd = mods?.stallAddKt ?? 0;
return Math.max(32, baseStall * weightFactor * densityFactor + icingAdd + stallAdd);
}
export function computeRefitMods(refitIds = []) {
const mods = {burnMult:1,fuelCapAdd:0,iceMult:1,heatPenalty:0.12,stallAddKt:0,liftMult:1,thrustMult:1,densityMitigation:0,gearArmor:1,sinkBonusFpm:0,gustMult:1,scoreMult:1,heatRateMult:1,engArmor:1,frameArmor:1,ringPadM:0,speedPadKt:0,emptyMassAdd:0};
for (const id of refitIds) {
const r = REFITS.find((item) => item.id === id);
if (!r || !r.mods) continue;
for (const [k, v] of Object.entries(r.mods)) {
if (k.endsWith('Mult') || k.endsWith('Armor')) mods[k] *= v;
else if (k === 'heatPenalty') mods[k] = Math.min(mods[k], v);
else if (k === 'densityMitigation') mods[k] = Math.min(0.85, mods[k] + v);
else mods[k] += v;
}
}
return mods;
}
export function fmtInt(n) {
return Math.round(n).toLocaleString('en-US');
}
export function fmtClock(sec) {
const s = Math.max(0, Math.floor(sec));
const m = Math.floor(s / 60);
const r = s % 60;
return `${m}:${String(r).padStart(2, '0')}`;
}
export function fmtPad3(deg) {
return String(Math.round(wrapDeg(deg)) % 360).padStart(3, '0');
}
