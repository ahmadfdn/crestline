import { METERS_TO_FEET, MS_TO_KNOTS } from './config.js';
import {
clamp,
computeAirDensityRatio,
computeDensityAltitudeFt,
computeEffectiveStallKt,
computeRefitMods,
damp,
lerp,
wrapDeg,
} from './math.js';
import { getAirfieldForSector, getRidgeDraftFpm, getRunwayElevationAt, sampleRawHeight } from './terrain.js';
export function createInitialDamage() {
return {engine:100,leftFlap:100,rightFlap:100,leftAileron:100,gear:100,airframe:100};
}
export function getAirframeOverallPct(damage) {
return Math.round((damage.engine+damage.leftFlap+damage.rightFlap+damage.leftAileron+damage.gear+damage.airframe)/6);
}
export function createFlightState(airframe, sortie, sector, refitIds, damageCarry, fuelCarryPct = 0.85) {
const mods = computeRefitMods(refitIds);
const maxFuelKg = airframe.maxFuelKg + mods.fuelCapAdd;
const fuelKg = Math.round(clamp(maxFuelKg * fuelCarryPct, 35, maxFuelKg));
const af = getAirfieldForSector(sector.id);
const startZ = af.centerZ + af.lengthM * 0.5 + 880;
const startY = af.baseY + 95;
const startSpeedMs = (airframe.cruiseKt * 0.92) / MS_TO_KNOTS;
return {x:af.centerX+35,y:startY,z:startZ,vx:0,vy:-1.1,vz:-startSpeedMs,speedMs:startSpeedMs,speedKt:airframe.cruiseKt*0.92,headingDeg:af.headingDeg,visualYaw:0,pitchRad:-0.025,rollRad:0,throttle:0.62,flaps:0,gearDown:false,carbHeat:false,brakes:false,icingPct:0,engineTempC:108,gLoad:1,slipDeg:0,aoaDeg:2.2,vsFpm:-210,mslFt:8600+startY*METERS_TO_FEET,aglFt:260,densityAltFt:10100,stallKt:airframe.stallCleanKt,fuelKg,maxFuelKg,cargoKg:sortie.cargoKg,totalWeightKg:airframe.emptyMassKg+mods.emptyMassAdd+fuelKg+sortie.cargoKg,fuelFlowKgMin:airframe.burnRateKgMin*mods.burnMult*(0.35+0.62*1.05),descentTrimTimer:0,strikeCooldown:4,overheatAccum:0,enginePowerCap:sortie.type==='glide'?0.24:1,windDirDeg:sector.windDirDeg,windKt:sector.baseWindKt,crosswindKt:0,headwindKt:0,draftFpm:0,onGround:false,crashed:false,landed:false,stalling:false,propAngle:0,damage:damageCarry?{...damageCarry}:createInitialDamage(),touchdown:null,sortieTimeSec:0,gustPhase:0,lastGustEventSec:-10,carbIceCleared:false,maxMslFtReached:0,maxWindSeenKt:sector.baseWindKt,damageTakenTotal:0,mods};
}
export function stepFlightPhysics(s, input, airframe, sortie, sector, dt) {
if (s.crashed || s.landed) return null;
s.sortieTimeSec += dt;
s.gustPhase += dt * 0.9;
const af = getAirfieldForSector(sector.id);
const groundRaw = sampleRawHeight(s.x, s.z, sector.id);
const onRwyFootprint =
Math.abs(s.x - af.centerX) <= af.widthM * 0.56 &&
Math.abs(s.z - af.centerZ) <= af.lengthM * 0.52;
const groundY = onRwyFootprint ? getRunwayElevationAt(af, s.z) : groundRaw;
s.mslFt = 8600 + s.y * METERS_TO_FEET;
s.aglFt = Math.max(0, (s.y - groundY) * METERS_TO_FEET);
s.densityAltFt = computeDensityAltitudeFt(s.mslFt, 4);
s.maxMslFtReached = Math.max(s.maxMslFtReached, s.mslFt);
const sigma = computeAirDensityRatio(s.mslFt, 4);
const effectiveSigma = lerp(sigma, 1, s.mods.densityMitigation);
s.totalWeightKg = Math.max(480, airframe.emptyMassKg + s.mods.emptyMassAdd + s.fuelKg + s.cargoKg);
const inIceBand = s.mslFt > sector.iceAltFt && !s.onGround;
if (s.carbHeat) {
if (s.icingPct > 18 && s.icingPct - dt * 11 <= 18) s.carbIceCleared = true;
s.icingPct = Math.max(0, s.icingPct - dt * 11);
} else if (inIceBand) {
const rate = sortie.icingRate * 1.4 * s.mods.iceMult * (sector.precip === 'snow' ? 1.3 : 1);
s.icingPct = clamp(s.icingPct + dt * rate, 0, 100);
} else {
s.icingPct = Math.max(0, s.icingPct - dt * 1.6);
}
if (input.throttleDelta !== 0) {
s.throttle = clamp(s.throttle + input.throttleDelta * dt * 0.65, 0, 1);
}
const engHealth = clamp(s.damage.engine / 100, 0.25, 1);
const icePowerLoss = 1 - (s.icingPct / 100) * 0.28;
const carbHeatPenalty = s.carbHeat ? 1 - s.mods.heatPenalty : 1;
const glideCap = sortie.type === 'glide' ? 0.24 : 1.0;
s.enginePowerCap = Math.min(glideCap, engHealth * icePowerLoss * carbHeatPenalty);
const effectiveThrottle = s.fuelKg > 0.1 ? Math.min(s.throttle, s.enginePowerCap) : 0;
const flowBase = airframe.burnRateKgMin * s.mods.burnMult;
s.fuelFlowKgMin = s.fuelKg > 0.1 ? flowBase * (0.35 + effectiveThrottle * 1.05) : 0;
s.fuelKg = Math.max(0, s.fuelKg - (s.fuelFlowKgMin / 60) * dt);
const targetTemp = 72 + effectiveThrottle * 126 + (s.carbHeat ? 14 : 0) + (1 - sigma) * 28;
s.engineTempC = damp(s.engineTempC, targetTemp * s.mods.heatRateMult, 0.6, dt);
if (s.engineTempC > 192) {
s.overheatAccum += dt;
if (s.overheatAccum >= 2.0) { s.overheatAccum = 0; applySystemDamage(s, 'engine', 4); }
}
s.strikeCooldown = Math.max(0, s.strikeCooldown - dt);
if (s.windKt > 29 && s.aglFt < 360 && s.strikeCooldown <= 0) {
s.strikeCooldown = 14;
const p = ['engine', 'leftFlap', 'rightFlap', 'leftAileron'][Math.floor(s.sortieTimeSec) % 4];
applySystemDamage(s, p, 4);
}
const flapAsym = (s.damage.rightFlap - s.damage.leftFlap) / 100;
const flapPull = s.flaps > 0 ? flapAsym * 0.22 * s.flaps : 0;
const ailPull = ((100 - s.damage.leftAileron) / 100) * 0.14;
const authority = clamp(s.speedKt / 55, 0.35, 1.3);
const targetRoll = clamp(input.roll * 0.85 + flapPull + ailPull, -1.05, 1.05);
s.descentTrimTimer = Math.max(0, s.descentTrimTimer - dt);
const targetPitch = clamp(input.pitch * 0.44 - (s.descentTrimTimer > 0 ? 0.14 : 0), -0.45, 0.48);
if (!s.onGround) {
s.rollRad = damp(s.rollRad, targetRoll, 4.2 * authority, dt);
s.pitchRad = damp(s.pitchRad, targetPitch, 3.6 * authority, dt);
const turnRate = (-Math.sin(s.rollRad) * 0.62 + input.yaw * 0.38) * authority;
s.visualYaw += turnRate * dt;
s.headingDeg = wrapDeg(af.headingDeg - (s.visualYaw * 180) / Math.PI);
s.slipDeg = clamp((Math.abs(input.yaw) < 0.05 ? Math.sin(s.rollRad) * 2.4 : input.yaw * 14) + flapPull * 18, -18, 18);
} else {
s.rollRad = damp(s.rollRad, 0, 8, dt);
s.pitchRad = damp(s.pitchRad, clamp(input.pitch * 0.12, -0.05, 0.18), 6, dt);
s.visualYaw += input.yaw * 0.22 * dt;
s.headingDeg = wrapDeg(af.headingDeg - (s.visualYaw * 180) / Math.PI);
}
const gustWave = Math.sin(s.gustPhase) * 0.5 + Math.sin(s.gustPhase * 2.3 + 1.1) * 0.5;
s.windKt = Math.max(4, lerp(sector.baseWindKt, sortie.gustKt, clamp(0.5 + gustWave * 0.5, 0, 1)) * s.mods.gustMult);
s.maxWindSeenKt = Math.max(s.maxWindSeenKt, s.windKt);
const relWindRad = ((s.windDirDeg - s.headingDeg) * Math.PI) / 180;
s.crosswindKt = Math.sin(relWindRad) * s.windKt;
s.headwindKt = Math.cos(relWindRad) * s.windKt;
s.draftFpm = s.onGround ? 0 : getRidgeDraftFpm(s.x, s.z, sector.id, s.windKt);
s.stallKt = computeEffectiveStallKt(airframe, s.totalWeightKg, s.mslFt, s.flaps, s.icingPct, s.mods);
const thrustAccel = ((airframe.maxPowerKw * effectiveSigma * s.mods.thrustMult) / s.totalWeightKg) * 22 * effectiveThrottle;
const gravityDrag = Math.sin(s.pitchRad) * 8.4;
const flapDrag = s.flaps * 1.15;
const gearDrag = s.gearDown && !airframe.hasSkis ? 0.6 : 0;
const aeroDrag = (s.speedMs * s.speedMs) * (0.00205 + flapDrag * 0.00055 + gearDrag * 0.00035);
const brakeDrag = s.onGround && input.brakes ? 9.5 : 0;
const netAccel = thrustAccel - aeroDrag - gravityDrag - brakeDrag;
s.speedMs = clamp(s.speedMs + netAccel * dt, s.onGround ? 0 : 18, 86);
s.speedKt = s.speedMs * MS_TO_KNOTS;
s.stalling = !s.onGround && s.speedKt < s.stallKt;
s.aoaDeg = clamp((s.pitchRad * 180) / Math.PI + (s.stallKt / Math.max(30, s.speedKt)) * 4.2, -6, 22);
const liftBonus = (1 + s.flaps * 0.16) * s.mods.liftMult;
const excessPowerClimb = (effectiveThrottle - 0.36) * 2.4 * effectiveSigma * liftBonus;
const stallSink = s.stalling ? -((s.stallKt - s.speedKt) * 0.38 + 2.8) : 0;
const draftMs = s.draftFpm / 196.85;
const targetVy = s.onGround
? 0
: Math.sin(s.pitchRad) * s.speedMs + excessPowerClimb + stallSink + draftMs;
const fwdX = -Math.sin(s.visualYaw);
const fwdZ = -Math.cos(s.visualYaw);
const windDriftX = (s.crosswindKt / MS_TO_KNOTS) * 0.24 * (s.onGround ? 0.05 : 1);
s.vx = fwdX * s.speedMs * Math.cos(s.pitchRad) + windDriftX;
s.vz = fwdZ * s.speedMs * Math.cos(s.pitchRad);
s.vy = s.onGround ? 0 : damp(s.vy, targetVy, 3.8, dt);
s.vsFpm = s.vy * 196.85;
s.gLoad = clamp(1 / Math.max(0.45, Math.cos(s.rollRad)) + (input.pitch * 0.35), 0.2, 3.4);
s.x += s.vx * dt;
s.y += s.vy * dt;
s.z += s.vz * dt;
s.propAngle += dt * (10 + effectiveThrottle * 58);
const newGroundRaw = sampleRawHeight(s.x, s.z, sector.id);
const nowOnRwy =
Math.abs(s.x - af.centerX) <= af.widthM * 0.56 &&
Math.abs(s.z - af.centerZ) <= af.lengthM * 0.52;
const newGroundY = nowOnRwy ? getRunwayElevationAt(af, s.z) : newGroundRaw;
if (s.y <= newGroundY + 2.1) {
const sinkFpm = Math.max(0, -s.vsFpm);
const offClM = Math.abs(s.x - af.centerX);
const distPastThrM = (af.centerZ + af.lengthM * 0.5) - s.z;
const crabDeg = Math.abs(((s.visualYaw * 180) / Math.PI));
if (!s.onGround && nowOnRwy) {
s.y = newGroundY + 2.0;
const effectiveSink = Math.max(0, sinkFpm - s.mods.sinkBonusFpm);
let grade = 'GREASER';
let gearDmg = 0;
let frameDmg = 0;
if (effectiveSink > 760 || !s.gearDown && !airframe.hasSkis) {
grade = 'CRASH';
s.crashed = true;
gearDmg = 55 * s.mods.gearArmor;
frameDmg = 65 * s.mods.frameArmor;
} else if (effectiveSink > 520) {
grade = 'HARD';
gearDmg = 22 * s.mods.gearArmor;
frameDmg = 12 * s.mods.frameArmor;
} else if (effectiveSink > 330) {
grade = 'FIRM';
gearDmg = 7 * s.mods.gearArmor;
} else if (effectiveSink > 180) {
grade = 'SMOOTH';
}
s.damage.gear = clamp(s.damage.gear - gearDmg, 0, 100);
s.damage.airframe = clamp(s.damage.airframe - frameDmg, 0, 100);
s.damageTakenTotal += Math.round(gearDmg + frameDmg);
s.onGround = true;
s.touchdown = {
grade,
sinkFpm: Math.round(sinkFpm),
speedKt: Math.round(s.speedKt),
offClM: Number((s.x - af.centerX).toFixed(1)),
distPastThrM: Math.round(clamp(distPastThrM, 10, af.lengthM)),
crabDeg: Math.round(crabDeg),
rwyNum: af.rwyNum,
icao: af.icao,
};
if (!s.crashed) {
s.landed = true;
return { kind: 'touchdown', touchdown: s.touchdown };
}
return { kind: 'crash', reason: !s.gearDown ? 'Gear up belly impact on cliff strip' : `Excessive sink ${Math.round(sinkFpm)} fpm`, touchdown: s.touchdown };
}
if (!nowOnRwy) {
s.y = newGroundY + 2.2;
if (sinkFpm > 480 || s.speedKt > 42) {
const dmg = Math.round(35 * s.mods.frameArmor);
s.damage.airframe = clamp(s.damage.airframe - dmg, 0, 100);
s.damageTakenTotal += dmg;
s.crashed = true;
s.touchdown = {
grade: 'CRASH',
sinkFpm: Math.round(sinkFpm),
speedKt: Math.round(s.speedKt),
offClM: Number((s.x - af.centerX).toFixed(1)),
distPastThrM: Math.round(distPastThrM),
crabDeg: Math.round(crabDeg),
rwyNum: af.rwyNum,
icao: af.icao,
};
return { kind: 'crash', reason: 'Off-runway mountain terrain impact', touchdown: s.touchdown };
}
}
}
if (s.damage.airframe <= 0 || getAirframeOverallPct(s.damage) <= 0) {
s.crashed = true;
return { kind: 'crash', reason: 'Airframe structural failure (0%)', touchdown: s.touchdown };
}
if (s.fuelKg <= 0.05 && (s.onGround || s.aglFt < 14) && !s.landed) {
s.crashed = true;
return { kind: 'dry_tanks', reason: 'Dry tanks — engine flameout short of strip', touchdown: s.touchdown };
}
return null;
}
export function applySystemDamage(s, part, rawAmount) {
const mult = part === 'engine' ? s.mods.engArmor : part === 'gear' ? s.mods.gearArmor : s.mods.frameArmor;
const amt = Math.round(rawAmount * mult);
s.damage[part] = clamp(s.damage[part] - amt, 0, 100);
s.damageTakenTotal += amt;
return amt;
}
