import { clamp } from './math.js';
export function createInitialDamage() {
return { engine: 100, leftFlap: 100, rightFlap: 100, leftAileron: 100, gear: 100, airframe: 100 };
}
export function getAirframeOverallPct(d) {
return Math.round((d.engine + d.leftFlap + d.rightFlap + d.leftAileron + d.gear + d.airframe) / 6);
}
export function applySystemDamage(s, part, raw) {
const mult = part === 'engine' ? s.mods.engArmor : part === 'gear' ? s.mods.gearArmor : s.mods.frameArmor;
const amt = Math.round(raw * mult);
s.damage[part] = clamp(s.damage[part] - amt, 0, 100); s.damageTakenTotal += amt; return amt;
}
export function stepThermalAndGustDamage(s, dt) {
if (s.engineTempC > 192) {
s.overheatAccum += dt;
if (s.overheatAccum >= 2) { s.overheatAccum = 0; applySystemDamage(s, 'engine', 4); }
}
s.strikeCooldown = Math.max(0, s.strikeCooldown - dt);
if (s.windKt > 29 && s.aglFt < 360 && s.strikeCooldown <= 0) {
s.strikeCooldown = 14;
applySystemDamage(s, ['engine', 'leftFlap', 'rightFlap', 'leftAileron'][Math.floor(s.sortieTimeSec) % 4], 4);
}
}
export function gradeTouchdown(s, af, af0, sink, past, crab) {
const eff = Math.max(0, sink - s.mods.sinkBonusFpm);
let grade = 'GREASER', gD = 0, fD = 0;
if (eff > 760 || (!s.gearDown && !af0.hasSkis)) { grade = 'CRASH'; s.crashed = true; gD = 55 * s.mods.gearArmor; fD = 65 * s.mods.frameArmor; }
else if (eff > 520) { grade = 'HARD'; gD = 22 * s.mods.gearArmor; fD = 12 * s.mods.frameArmor; }
else if (eff > 330) { grade = 'FIRM'; gD = 7 * s.mods.gearArmor; }
else if (eff > 180) grade = 'SMOOTH';
s.damage.gear = clamp(s.damage.gear - gD, 0, 100); s.damage.airframe = clamp(s.damage.airframe - fD, 0, 100);
s.damageTakenTotal += Math.round(gD + fD); s.onGround = true;
s.touchdown = { grade, sinkFpm: Math.round(sink), speedKt: Math.round(s.speedKt), offClM: Number((s.x - af.centerX).toFixed(1)), distPastThrM: Math.round(clamp(past, 10, af.lengthM)), crabDeg: Math.round(crab), rwyNum: af.rwyNum, icao: af.icao };
if (!s.crashed) { s.landed = true; return { kind: 'touchdown', touchdown: s.touchdown }; }
return { kind: 'crash', reason: !s.gearDown ? 'Gear up belly impact on cliff strip' : `Excessive sink ${Math.round(sink)} fpm`, touchdown: s.touchdown };
}
