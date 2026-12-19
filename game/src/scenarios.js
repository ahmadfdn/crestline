import { SORTIES, getAirfieldForSector } from './config.js';
import { createCampaign } from './mission.js';
import { awardRingPoints } from './scoring-chain.js';
import { syncDerivedFlightMetrics } from './flight-model.js';
export const BASE_SORTIE_SCORES = [18200, 19850, 21500, 23150, 24800, 26450, 28100, 34750];
const gradeOf = (sc) => (sc >= 18000 ? 'S' : sc >= 11000 ? 'A' : 'B');
function populateDemoRecorder(c) {
c.recorderSamples = [];
c.recorderEvents = [
{ t: 18, label: 'GUST +14', kind: 'bad' }, { t: 46, label: 'R4', kind: 'neutral' },
{ t: 74, label: 'ICE CLR', kind: 'good' }, { t: 108, label: 'BINGO', kind: 'bad' },
{ t: 142, label: 'R8', kind: 'neutral' }, { t: 168, label: 'GREASER', kind: 'good' },
];
for (let t = 0; t <= 172; t += 4) {
const p = t / 172;
c.recorderSamples.push({ t, altFt: Math.max(9154, 10480 - p * 1240 + Math.sin(t * 0.09) * 110 - (p > 0.7 ? (p - 0.7) * 280 : 0)), speedKt: 98 - p * 40 + Math.cos(t * 0.12) * 5, fuelKg: Math.max(24, 180 - t * 0.88) });
}
}
export function applyScenario(ctx, shot, stress) {
ctx.loadSortie(0);
if (shot === 'cover') {
const c = createCampaign(108); c.sortieIndex = 7; c.stormRemainingSec = 287;
c.installedRefits = ['lean_mix', 'carb_shield', 'vortex_gen'];
c.sortieResults = SORTIES.slice(0, 7).map((s, i) => ({ id: s.id, code: s.code, name: s.name, score: BASE_SORTIE_SCORES[i], grade: gradeOf(BASE_SORTIE_SCORES[i]), timeSec: 145 + i * 8, touchdown: null, damageTaken: i === 2 ? 18 : 4 }));
c.totalScore = c.sortieResults.reduce((a, r) => a + r.score, 0);
c.rescuedCount = 7; c.totalRingsCleared = 44; c.totalCleanTurns = 28;
c.damageCarry = { engine: 74, leftFlap: 58, rightFlap: 96, leftAileron: 92, gear: 88, airframe: 89 }; c.fuelCarryPct = 0.16;
ctx.setCampaign(c); ctx.loadSortie(7);
const s = ctx.getState(), af = getAirfieldForSector(s.sector.id), thrZ = af.centerZ + af.lengthM * 0.5;
Object.assign(s.flight, { x: af.centerX + 8, y: af.baseY + 58, z: thrZ + 335, pitchRad: -0.055, rollRad: -0.14, visualYaw: 0.03, speedKt: 88, speedMs: 88 / 1.94384, throttle: 0.42, flaps: 2, gearDown: true, carbHeat: true, icingPct: 22, vsFpm: -265, fuelKg: 39 });
syncDerivedFlightMetrics(s.flight, s.airframe, s.sector, s.sortie);
s.rings.forEach((r, idx) => { if (idx < s.rings.length - 2) r.cleared = true; else if (idx === s.rings.length - 2) Object.assign(r, { x: af.centerX + 2, y: af.baseY + 34, z: thrZ + 170 }); else Object.assign(r, { x: af.centerX, y: af.baseY + 18, z: thrZ + 80 }); });
ctx.world.buildSector(s.sector, s.rings, s.drops);
for (let i = 0; i < s.rings.length - 2; i++) awardRingPoints(s.metrics, s.flight.mods.scoreMult, true);
s.metrics.calloutText = 'ON RAILS! x8';
s.metrics.calloutSub = `+${Math.round(4250 * s.flight.mods.scoreMult).toLocaleString('en-US')} ON SPEED · 8° BANK`;
s.metrics.calloutTimer = 4; s.metrics.radioSpeaker = 'tenzin';
s.metrics.radioLine = 'Flare path lit on 27, wind 310 gusting 34. Bring Seven home.';
s.metrics.activeDecision = { kind: 'bingo', title: 'BINGO FUEL · 39 KG LEFT', desc: '46 kg req for alternate — Khangri 27 ahead.', opt1: 'STRAIGHT IN (land w/ reserve)', opt2: 'PRESS ON (+1,200 pts)' };
ctx.showFlight('chase', 0.78);
} else if (shot === 'cockpit') {
const c = createCampaign(204); c.sortieIndex = 2; c.stormRemainingSec = 1458;
c.sortieResults = SORTIES.slice(0, 2).map((s, i) => ({ id: s.id, code: s.code, name: s.name, score: BASE_SORTIE_SCORES[i], grade: gradeOf(BASE_SORTIE_SCORES[i]), timeSec: 158, touchdown: null, damageTaken: 10 }));
c.totalScore = c.sortieResults.reduce((a, r) => a + r.score, 0);
c.damageCarry = { engine: 82, leftFlap: 92, rightFlap: 96, leftAileron: 94, gear: 90, airframe: 91 }; c.fuelCarryPct = 0.44;
ctx.setCampaign(c); ctx.loadSortie(2);
const s = ctx.getState(), af = getAirfieldForSector(s.sector.id), thrZ = af.centerZ + af.lengthM * 0.5;
Object.assign(s.flight, { x: af.centerX - 3, y: af.baseY + 16.5, z: thrZ + 225, pitchRad: -0.05, rollRad: 0.03, visualYaw: -0.02, speedKt: 74, throttle: 0.38, flaps: 2, gearDown: true, carbHeat: false, icingPct: 38, vsFpm: -340 });
syncDerivedFlightMetrics(s.flight, s.airframe, s.sector, s.sortie);
s.rings.forEach((r, idx) => { r.cleared = idx < s.rings.length - 1; });
Object.assign(s.rings[s.rings.length - 1], { x: af.centerX, y: af.baseY + 12, z: thrZ + 95 });
ctx.world.buildSector(s.sector, s.rings, s.drops);
for (let i = 0; i < s.rings.length - 1; i++) awardRingPoints(s.metrics, s.flight.mods.scoreMult, true);
s.metrics.calloutText = 'FINAL APPROACH';
s.metrics.calloutSub = `SERA RWY 09 · ON GLIDESLOPE · ${Math.round(Math.abs(s.flight.crosswindKt))} KT XW`;
s.metrics.calloutTimer = 4; s.metrics.radioSpeaker = 'lhamo';
s.metrics.radioLine = 'Snow squall on Sera 09. Flaps-2, carb heat [H], flare gentle.';
s.metrics.activeDecision = { kind: 'icing', title: 'CARB ICING · 38%', desc: 'Temp -8°C in cloud deck — RPM sagging.', opt1: 'CARB HEAT ON (-12% pwr)', opt2: 'DESCEND (warmer air)' };
ctx.showFlight('cockpit', 0.62);
} else if (shot === 'ramp') {
const c = createCampaign(108); c.sortieIndex = 4; c.stormRemainingSec = 1900;
c.installedRefits = ['lean_mix', 'vortex_gen', 'carb_shield'];
c.sortieResults = SORTIES.slice(0, 4).map((s, i) => ({ id: s.id, code: s.code, name: s.name, score: BASE_SORTIE_SCORES[i], grade: gradeOf(BASE_SORTIE_SCORES[i]), timeSec: 152, touchdown: null, damageTaken: 12 }));
c.totalScore = c.sortieResults.reduce((a, r) => a + r.score, 0);
c.damageCarry = { engine: 64, leftFlap: 48, rightFlap: 92, leftAileron: 88, gear: 72, airframe: 84 }; c.fuelCarryPct = 0.28;
ctx.setCampaign(c); ctx.loadSortie(4);
const s = ctx.getState(); syncDerivedFlightMetrics(s.flight, s.airframe, s.sector, s.sortie);
ctx.showRamp(-1.96, 0.42);
} else if (shot === 'debrief') {
const c = createCampaign(108); c.outcome = 'victory'; c.stormRemainingSec = 224;
c.installedRefits = ['lean_mix', 'vortex_gen', 'carbon_prop', 'tundra_bush'];
c.sortieResults = SORTIES.map((s, i) => ({ id: s.id, code: s.code, name: s.name, score: BASE_SORTIE_SCORES[i], grade: gradeOf(BASE_SORTIE_SCORES[i]), timeSec: 148 + i * 6, touchdown: null, damageTaken: i === 2 ? 18 : 4 }));
c.totalScore = c.sortieResults.reduce((a, r) => a + r.score, 0); c.bestScore = c.totalScore;
c.rescuedCount = 8; c.totalRingsCleared = 54; c.totalCleanTurns = 35; c.totalDecisionsMade = 6;
['first_touch', 'greaser', 'on_rails', 'centerline', 'thin_air', 'ice_breaker', 'full_pack', 'clean_bird', 'drop_zone', 'half_campaign', 'all_sorties', 'refit_nerd', 'gold_season'].forEach((id) => c.unlockedFeats.add(id));
c.incidentLog = ['MEDEVAC AT SERA 09: FIRM 340 fpm, gear 100% -> 95% · LAST WHITEOUT: GREASER 164 fpm'];
populateDemoRecorder(c); ctx.setCampaign(c); ctx.loadSortie(7);
const s = ctx.getState(); s.flight.fuelKg = 36; s.flight.damageTakenTotal = c.sortieResults.reduce((a, r) => a + r.damageTaken, 0);
s.flight.touchdown = { grade: 'GREASER', sinkFpm: 164, speedKt: 56, offClM: 1.2, distPastThrM: 88, crabDeg: 3, rwyNum: '27' };
ctx.showDebrief();
}
if (stress === 'extreme') {
const s = ctx.getState();
s.campaign.sortieResults = SORTIES.map((st) => ({ ...st, score: 1249999, grade: 'S', timeSec: 999, touchdown: null, damageTaken: 100 }));
s.campaign.totalScore = s.campaign.sortieResults.reduce((a, r) => a + r.score, 0); s.campaign.bestScore = s.campaign.totalScore;
s.flight.damage = { engine: 12, leftFlap: 14, rightFlap: 12, leftAileron: 12, gear: 12, airframe: 12 }; s.flight.damageTakenTotal = 100;
ctx.refreshCurrent();
} else if (stress === 'zero') {
const c = createCampaign(1); c.outcome = 'zero'; ctx.setCampaign(c); ctx.loadSortie(0);
const s = ctx.getState(); s.flight.fuelKg = 0; s.flight.speedKt = 0; s.flight.damageTakenTotal = 0;
ctx.showDebrief();
}
}
