import { BASE_ELEVATION_FT, METERS_TO_FEET, MS_TO_KNOTS, computeRefitMods, getAirfieldForSector } from './config.js';
import { clamp, damp, lerp, wrapDeg } from './math.js';
import { computeAirDensityRatio, computeDensityAltitudeFt, computeEffectiveStallKt } from './density-altitude.js';
import { getIcingPowerFactor, stepCarbIcing } from './carb-icing.js';
import { stepWindShear } from './wind-shear.js';
import { applySystemDamage, createInitialDamage, getAirframeOverallPct, gradeTouchdown, stepThermalAndGustDamage } from './damage-systems.js';
import { getRunwayElevationAt, sampleRawHeight } from './alpine-terrain.js';
export { applySystemDamage, createInitialDamage, getAirframeOverallPct };
const onStrip = (x, z, field) => Math.abs(x - field.centerX) <= field.widthM * 0.56 && Math.abs(z - field.centerZ) <= field.lengthM * 0.52;
function syncEngine(flight, airframe, sortie) {
flight.enginePowerCap = Math.min(sortie.type === 'glide' ? 0.24 : 1, clamp(flight.damage.engine / 100, 0.25, 1) * getIcingPowerFactor(flight));
const effThr = flight.fuelKg > 0.1 ? Math.min(flight.throttle, flight.enginePowerCap) : 0;
flight.fuelFlowKgMin = flight.fuelKg > 0.1 ? airframe.burnRateKgMin * flight.mods.burnMult * (0.35 + effThr * 1.05) : 0;
return effThr;
}
export function createFlightState(airframe, sortie, sector, refits, damageCarry, fuelPct = 0.85) {
const mods = computeRefitMods(refits), maxFuelKg = airframe.maxFuelKg + mods.fuelCapAdd;
const fuelKg = Math.round(clamp(maxFuelKg * fuelPct, 35, maxFuelKg)), field = getAirfieldForSector(sector.id);
const startZ = field.centerZ + field.lengthM * 0.5 + 880, startY = field.baseY + 95, speedMs = (airframe.cruiseKt * 0.92) / MS_TO_KNOTS;
return {
x: field.centerX + 35, y: startY, z: startZ, vx: 0, vy: -1.1, vz: -speedMs, speedMs, speedKt: airframe.cruiseKt * 0.92,
headingDeg: field.headingDeg, visualYaw: 0, pitchRad: -0.025, rollRad: 0, throttle: 0.62, flaps: 0, gearDown: false,
carbHeat: false, brakes: false, icingPct: 0, engineTempC: 108, gLoad: 1, slipDeg: 0, aoaDeg: 2.2, vsFpm: -210,
mslFt: BASE_ELEVATION_FT + startY * METERS_TO_FEET, aglFt: 260, densityAltFt: 10100, stallKt: airframe.stallCleanKt,
fuelKg, maxFuelKg, cargoKg: sortie.cargoKg, totalWeightKg: airframe.emptyMassKg + mods.emptyMassAdd + fuelKg + sortie.cargoKg,
fuelFlowKgMin: airframe.burnRateKgMin * mods.burnMult * 1.001, descentTrimTimer: 0, strikeCooldown: 4, overheatAccum: 0,
enginePowerCap: sortie.type === 'glide' ? 0.24 : 1, windDirDeg: sector.windDirDeg, windKt: sector.baseWindKt,
crosswindKt: 0, headwindKt: 0, draftFpm: 0, onGround: false, crashed: false, landed: false, stalling: false, propAngle: 0,
damage: damageCarry ? { ...damageCarry } : createInitialDamage(), touchdown: null, sortieTimeSec: 0, gustPhase: 0,
carbIceCleared: false, maxMslFtReached: 0, maxWindSeenKt: sector.baseWindKt, damageTakenTotal: 0, mods,
};
}
export function syncDerivedFlightMetrics(flight, airframe, sector, sortie) {
const field = getAirfieldForSector(sector.id);
flight.mslFt = BASE_ELEVATION_FT + flight.y * METERS_TO_FEET;
flight.densityAltFt = computeDensityAltitudeFt(flight.mslFt, 4);
flight.totalWeightKg = Math.max(480, airframe.emptyMassKg + flight.mods.emptyMassAdd + flight.fuelKg + flight.cargoKg);
flight.headingDeg = wrapDeg(field.headingDeg - flight.visualYaw * 57.2958);
flight.crosswindKt = Math.sin((flight.windDirDeg - flight.headingDeg) * 0.017453) * flight.windKt;
flight.stallKt = computeEffectiveStallKt(airframe, flight.totalWeightKg, flight.mslFt, flight.flaps, flight.icingPct, flight.mods);
syncEngine(flight, airframe, sortie);
}
export function stepFlightPhysics(state, input, airframe, sortie, sector, dt) {
if (state.crashed || state.landed) return null;
state.sortieTimeSec += dt;
const field = getAirfieldForSector(sector.id);
const groundY = onStrip(state.x, state.z, field) ? getRunwayElevationAt(field, state.z) : sampleRawHeight(state.x, state.z, sector.id);
state.mslFt = BASE_ELEVATION_FT + state.y * METERS_TO_FEET; state.aglFt = Math.max(0, (state.y - groundY) * METERS_TO_FEET);
state.densityAltFt = computeDensityAltitudeFt(state.mslFt, 4); state.maxMslFtReached = Math.max(state.maxMslFtReached, state.mslFt);
const sigma = computeAirDensityRatio(state.mslFt, 4), effSigma = lerp(sigma, 1, state.mods.densityMitigation);
state.totalWeightKg = Math.max(480, airframe.emptyMassKg + state.mods.emptyMassAdd + state.fuelKg + state.cargoKg);
stepCarbIcing(state, sortie, sector, dt);
if (input.throttleDelta) state.throttle = clamp(state.throttle + input.throttleDelta * dt * 0.65, 0, 1);
const effThr = syncEngine(state, airframe, sortie);
state.fuelKg = Math.max(0, state.fuelKg - (state.fuelFlowKgMin / 60) * dt);
state.engineTempC = damp(state.engineTempC, (72 + effThr * 126 + (state.carbHeat ? 14 : 0) + (1 - sigma) * 28) * state.mods.heatRateMult, 0.6, dt);
stepThermalAndGustDamage(state, dt);
const flapPull = state.flaps ? ((state.damage.rightFlap - state.damage.leftFlap) / 100) * 0.22 * state.flaps : 0;
const aileronPull = ((100 - state.damage.leftAileron) / 100) * 0.14, auth = clamp(state.speedKt / 55, 0.35, 1.3);
const targetRoll = clamp(input.roll * 0.85 + flapPull + aileronPull, -1.05, 1.05);
state.descentTrimTimer = Math.max(0, state.descentTrimTimer - dt);
const targetPitch = clamp(input.pitch * 0.44 - (state.descentTrimTimer > 0 ? 0.14 : 0), -0.45, 0.48);
if (!state.onGround) {
state.rollRad = damp(state.rollRad, targetRoll, 4.2 * auth, dt); state.pitchRad = damp(state.pitchRad, targetPitch, 3.6 * auth, dt);
state.visualYaw += (-Math.sin(state.rollRad) * 0.62 + input.yaw * 0.38) * auth * dt;
state.slipDeg = clamp((Math.abs(input.yaw) < 0.05 ? Math.sin(state.rollRad) * 2.4 : input.yaw * 14) + flapPull * 18, -18, 18);
} else {
state.rollRad = damp(state.rollRad, 0, 8, dt); state.pitchRad = damp(state.pitchRad, clamp(input.pitch * 0.12, -0.05, 0.18), 6, dt);
state.visualYaw += input.yaw * 0.22 * dt;
}
state.headingDeg = wrapDeg(field.headingDeg - state.visualYaw * 57.2958);
stepWindShear(state, sortie, sector, dt);
state.stallKt = computeEffectiveStallKt(airframe, state.totalWeightKg, state.mslFt, state.flaps, state.icingPct, state.mods);
const thrustAcc = ((airframe.maxPowerKw * effSigma * state.mods.thrustMult) / state.totalWeightKg) * 22 * effThr;
const drag = state.speedMs * state.speedMs * (0.00205 + state.flaps * 0.0006325 + (state.gearDown && !airframe.hasSkis ? 0.00021 : 0));
state.speedMs = clamp(state.speedMs + (thrustAcc - drag - Math.sin(state.pitchRad) * 8.4 - (state.onGround && input.brakes ? 9.5 : 0)) * dt, state.onGround ? 0 : 18, 86);
state.speedKt = state.speedMs * MS_TO_KNOTS; state.stalling = !state.onGround && state.speedKt < state.stallKt;
state.aoaDeg = clamp(state.pitchRad * 57.2958 + (state.stallKt / Math.max(30, state.speedKt)) * 4.2, -6, 22);
const targetVy = state.onGround ? 0 : Math.sin(state.pitchRad) * state.speedMs + (effThr - 0.36) * 2.4 * effSigma * (1 + state.flaps * 0.16) * state.mods.liftMult + (state.stalling ? -((state.stallKt - state.speedKt) * 0.38 + 2.8) : 0) + state.draftFpm / 196.85;
state.vx = -Math.sin(state.visualYaw) * state.speedMs * Math.cos(state.pitchRad) + (state.crosswindKt / MS_TO_KNOTS) * 0.24 * (state.onGround ? 0.05 : 1);
state.vz = -Math.cos(state.visualYaw) * state.speedMs * Math.cos(state.pitchRad);
state.vy = state.onGround ? 0 : damp(state.vy, targetVy, 3.8, dt); state.vsFpm = state.vy * 196.85;
state.gLoad = clamp(1 / Math.max(0.45, Math.cos(state.rollRad)) + input.pitch * 0.35, 0.2, 3.4);
state.x += state.vx * dt; state.y += state.vy * dt; state.z += state.vz * dt; state.propAngle += dt * (10 + effThr * 58);
const nowOnRwy = onStrip(state.x, state.z, field), nextG = nowOnRwy ? getRunwayElevationAt(field, state.z) : sampleRawHeight(state.x, state.z, sector.id);
if (state.y <= nextG + 2.1) {
const sinkFpm = Math.max(0, -state.vsFpm), pastM = field.centerZ + field.lengthM * 0.5 - state.z, crabDeg = Math.abs(state.visualYaw * 57.2958);
if (!state.onGround && nowOnRwy) { state.y = nextG + 2; return gradeTouchdown(state, field, airframe, sinkFpm, pastM, crabDeg); }
if (!nowOnRwy) {
state.y = nextG + 2.2;
if (sinkFpm > 480 || state.speedKt > 42) {
applySystemDamage(state, 'airframe', 35); state.crashed = true;
state.touchdown = { grade: 'CRASH', sinkFpm: Math.round(sinkFpm), speedKt: Math.round(state.speedKt), offClM: Number((state.x - field.centerX).toFixed(1)), distPastThrM: Math.round(pastM), crabDeg: Math.round(crabDeg), rwyNum: field.rwyNum, icao: field.icao };
return { kind: 'crash', reason: 'Off-runway mountain terrain impact', touchdown: state.touchdown };
}
}
}
if (state.damage.airframe <= 0 || getAirframeOverallPct(state.damage) <= 0) { state.crashed = true; return { kind: 'crash', reason: 'Airframe structural failure (0%)', touchdown: state.touchdown }; }
if (state.fuelKg <= 0.05 && (state.onGround || state.aglFt < 14) && !state.landed) { state.crashed = true; return { kind: 'dry_tanks', reason: 'Dry tanks — engine flameout short of strip', touchdown: state.touchdown }; }
return null;
}