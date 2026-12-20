import { clamp, lerp } from './math.js';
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
return Math.max(32, baseStall * weightFactor * densityFactor + icingAdd + (mods?.stallAddKt ?? 0));
}