import { BASE_ELEVATION_FT, METERS_TO_FEET, MS_TO_KNOTS, computeRefitMods, getAirfieldForSector } from './config.js';
import { clamp, damp, lerp, wrapDeg } from './math.js';
import { computeAirDensityRatio, computeDensityAltitudeFt, computeEffectiveStallKt } from './density-altitude.js';
import { getIcingPowerFactor, stepCarbIcing } from './carb-icing.js';
import { stepWindShear } from './wind-shear.js';
import { applySystemDamage, createInitialDamage, getAirframeOverallPct, gradeTouchdown, stepThermalAndGustDamage } from './damage-systems.js';
import { getRunwayElevationAt, sampleRawHeight } from './alpine-terrain.js';
export { applySystemDamage, createInitialDamage, getAirframeOverallPct };
export function createFlightState(af0, srt, sct, refits, dmgCarry, fuelPct = 0.85) {
const mods = computeRefitMods(refits);
const maxFuelKg = af0.maxFuelKg + mods.fuelCapAdd;
const fuelKg = Math.round(clamp(maxFuelKg * fuelPct, 35, maxFuelKg));
const af = getAirfieldForSector(sct.id);
const startZ = af.centerZ + af.lengthM * 0.5 + 880, startY = af.baseY + 95;
const sp = (af0.cruiseKt * 0.92) / MS_TO_KNOTS;
return { x: af.centerX + 35, y: startY, z: startZ, vx: 0, vy: -1.1, vz: -sp, speedMs: sp, speedKt: af0.cruiseKt * 0.92, headingDeg: af.headingDeg, visualYaw: 0, pitchRad: -0.025, rollRad: 0, throttle: 0.62, flaps: 0, gearDown: false, carbHeat: false, brakes: false, icingPct: 0, engineTempC: 108, gLoad: 1, slipDeg: 0, aoaDeg: 2.2, vsFpm: -210, mslFt: BASE_ELEVATION_FT + startY * METERS_TO_FEET, aglFt: 260, densityAltFt: 10100, stallKt: af0.stallCleanKt, fuelKg, maxFuelKg, cargoKg: srt.cargoKg, totalWeightKg: af0.emptyMassKg + mods.emptyMassAdd + fuelKg + srt.cargoKg, fuelFlowKgMin: af0.burnRateKgMin * mods.burnMult * (0.35 + 0.62 * 1.05), descentTrimTimer: 0, strikeCooldown: 4, overheatAccum: 0, enginePowerCap: srt.type === 'glide' ? 0.24 : 1, windDirDeg: sct.windDirDeg, windKt: sct.baseWindKt, crosswindKt: 0, headwindKt: 0, draftFpm: 0, onGround: false, crashed: false, landed: false, stalling: false, propAngle: 0, damage: dmgCarry ? { ...dmgCarry } : createInitialDamage(), touchdown: null, sortieTimeSec: 0, gustPhase: 0, carbIceCleared: false, maxMslFtReached: 0, maxWindSeenKt: sct.baseWindKt, damageTakenTotal: 0, mods };
}
export function syncDerivedFlightMetrics(fl, af0, sct, srt) {
const field = getAirfieldForSector(sct.id);
fl.mslFt = BASE_ELEVATION_FT + fl.y * METERS_TO_FEET;
fl.densityAltFt = computeDensityAltitudeFt(fl.mslFt, 4);
fl.totalWeightKg = Math.max(480, af0.emptyMassKg + fl.mods.emptyMassAdd + fl.fuelKg + fl.cargoKg);
fl.headingDeg = wrapDeg(field.headingDeg - (fl.visualYaw * 180) / Math.PI);
fl.crosswindKt = Math.sin(((fl.windDirDeg - fl.headingDeg) * Math.PI) / 180) * fl.windKt;
fl.stallKt = computeEffectiveStallKt(af0, fl.totalWeightKg, fl.mslFt, fl.flaps, fl.icingPct, fl.mods);
const engH = clamp(fl.damage.engine / 100, 0.25, 1);
fl.enginePowerCap = Math.min(srt.type === 'glide' ? 0.24 : 1, engH * getIcingPowerFactor(fl));
const effThr = fl.fuelKg > 0.1 ? Math.min(fl.throttle, fl.enginePowerCap) : 0;
fl.fuelFlowKgMin = fl.fuelKg > 0.1 ? af0.burnRateKgMin * fl.mods.burnMult * (0.35 + effThr * 1.05) : 0;
}
export function stepFlightPhysics(s, inp, af0, srt, sct, dt) {
if (s.crashed || s.landed) return null;
s.sortieTimeSec += dt;
const af = getAirfieldForSector(sct.id);
const gRaw = sampleRawHeight(s.x, s.z, sct.id);
const onRwy = Math.abs(s.x - af.centerX) <= af.widthM * 0.56 && Math.abs(s.z - af.centerZ) <= af.lengthM * 0.52;
const gY = onRwy ? getRunwayElevationAt(af, s.z) : gRaw;
s.mslFt = BASE_ELEVATION_FT + s.y * METERS_TO_FEET;
s.aglFt = Math.max(0, (s.y - gY) * METERS_TO_FEET);
s.densityAltFt = computeDensityAltitudeFt(s.mslFt, 4);
s.maxMslFtReached = Math.max(s.maxMslFtReached, s.mslFt);
const sigma = computeAirDensityRatio(s.mslFt, 4);
const effSig = lerp(sigma, 1, s.mods.densityMitigation);
s.totalWeightKg = Math.max(480, af0.emptyMassKg + s.mods.emptyMassAdd + s.fuelKg + s.cargoKg);
stepCarbIcing(s, srt, sct, dt);
if (inp.throttleDelta !== 0) s.throttle = clamp(s.throttle + inp.throttleDelta * dt * 0.65, 0, 1);
s.enginePowerCap = Math.min(srt.type === 'glide' ? 0.24 : 1, clamp(s.damage.engine / 100, 0.25, 1) * getIcingPowerFactor(s));
const eThr = s.fuelKg > 0.1 ? Math.min(s.throttle, s.enginePowerCap) : 0;
s.fuelFlowKgMin = s.fuelKg > 0.1 ? af0.burnRateKgMin * s.mods.burnMult * (0.35 + eThr * 1.05) : 0;
s.fuelKg = Math.max(0, s.fuelKg - (s.fuelFlowKgMin / 60) * dt);
s.engineTempC = damp(s.engineTempC, (72 + eThr * 126 + (s.carbHeat ? 14 : 0) + (1 - sigma) * 28) * s.mods.heatRateMult, 0.6, dt);
stepThermalAndGustDamage(s, dt);
const fPull = s.flaps > 0 ? ((s.damage.rightFlap - s.damage.leftFlap) / 100) * 0.22 * s.flaps : 0;
const aPull = ((100 - s.damage.leftAileron) / 100) * 0.14;
const auth = clamp(s.speedKt / 55, 0.35, 1.3);
const tRoll = clamp(inp.roll * 0.85 + fPull + aPull, -1.05, 1.05);
s.descentTrimTimer = Math.max(0, s.descentTrimTimer - dt);
const tPitch = clamp(inp.pitch * 0.44 - (s.descentTrimTimer > 0 ? 0.14 : 0), -0.45, 0.48);
if (!s.onGround) {
s.rollRad = damp(s.rollRad, tRoll, 4.2 * auth, dt);
s.pitchRad = damp(s.pitchRad, tPitch, 3.6 * auth, dt);
s.visualYaw += (-Math.sin(s.rollRad) * 0.62 + inp.yaw * 0.38) * auth * dt;
s.slipDeg = clamp((Math.abs(inp.yaw) < 0.05 ? Math.sin(s.rollRad) * 2.4 : inp.yaw * 14) + fPull * 18, -18, 18);
} else {
s.rollRad = damp(s.rollRad, 0, 8, dt);
s.pitchRad = damp(s.pitchRad, clamp(inp.pitch * 0.12, -0.05, 0.18), 6, dt);
s.visualYaw += inp.yaw * 0.22 * dt;
}
s.headingDeg = wrapDeg(af.headingDeg - (s.visualYaw * 180) / Math.PI);
stepWindShear(s, srt, sct, dt);
s.stallKt = computeEffectiveStallKt(af0, s.totalWeightKg, s.mslFt, s.flaps, s.icingPct, s.mods);
const tAcc = ((af0.maxPowerKw * effSig * s.mods.thrustMult) / s.totalWeightKg) * 22 * eThr;
const drag = s.speedMs * s.speedMs * (0.00205 + s.flaps * 1.15 * 0.00055 + (s.gearDown && !af0.hasSkis ? 0.6 : 0) * 0.00035);
s.speedMs = clamp(s.speedMs + (tAcc - drag - Math.sin(s.pitchRad) * 8.4 - (s.onGround && inp.brakes ? 9.5 : 0)) * dt, s.onGround ? 0 : 18, 86);
s.speedKt = s.speedMs * MS_TO_KNOTS;
s.stalling = !s.onGround && s.speedKt < s.stallKt;
s.aoaDeg = clamp((s.pitchRad * 180) / Math.PI + (s.stallKt / Math.max(30, s.speedKt)) * 4.2, -6, 22);
const tVy = s.onGround ? 0 : Math.sin(s.pitchRad) * s.speedMs + (eThr - 0.36) * 2.4 * effSig * (1 + s.flaps * 0.16) * s.mods.liftMult + (s.stalling ? -((s.stallKt - s.speedKt) * 0.38 + 2.8) : 0) + s.draftFpm / 196.85;
s.vx = -Math.sin(s.visualYaw) * s.speedMs * Math.cos(s.pitchRad) + (s.crosswindKt / MS_TO_KNOTS) * 0.24 * (s.onGround ? 0.05 : 1);
s.vz = -Math.cos(s.visualYaw) * s.speedMs * Math.cos(s.pitchRad);
s.vy = s.onGround ? 0 : damp(s.vy, tVy, 3.8, dt);
s.vsFpm = s.vy * 196.85;
s.gLoad = clamp(1 / Math.max(0.45, Math.cos(s.rollRad)) + inp.pitch * 0.35, 0.2, 3.4);
s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt;
s.propAngle += dt * (10 + eThr * 58);
const nowR = Math.abs(s.x - af.centerX) <= af.widthM * 0.56 && Math.abs(s.z - af.centerZ) <= af.lengthM * 0.52;
const nGY = nowR ? getRunwayElevationAt(af, s.z) : sampleRawHeight(s.x, s.z, sct.id);
if (s.y <= nGY + 2.1) {
const sink = Math.max(0, -s.vsFpm), past = af.centerZ + af.lengthM * 0.5 - s.z, crab = Math.abs((s.visualYaw * 180) / Math.PI);
if (!s.onGround && nowR) { s.y = nGY + 2; return gradeTouchdown(s, af, af0, sink, past, crab); }
if (!nowR) {
s.y = nGY + 2.2;
if (sink > 480 || s.speedKt > 42) {
applySystemDamage(s, 'airframe', 35); s.crashed = true;
s.touchdown = { grade: 'CRASH', sinkFpm: Math.round(sink), speedKt: Math.round(s.speedKt), offClM: Number((s.x - af.centerX).toFixed(1)), distPastThrM: Math.round(past), crabDeg: Math.round(crab), rwyNum: af.rwyNum, icao: af.icao };
return { kind: 'crash', reason: 'Off-runway mountain terrain impact', touchdown: s.touchdown };
}
}
}
if (s.damage.airframe <= 0 || getAirframeOverallPct(s.damage) <= 0) { s.crashed = true; return { kind: 'crash', reason: 'Airframe structural failure (0%)', touchdown: s.touchdown }; }
if (s.fuelKg <= 0.05 && (s.onGround || s.aglFt < 14) && !s.landed) { s.crashed = true; return { kind: 'dry_tanks', reason: 'Dry tanks — engine flameout short of strip', touchdown: s.touchdown }; }
return null;
}
