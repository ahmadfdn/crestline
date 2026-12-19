import { FEATS, REFITS, SORTIES } from './config.js';
import { clamp, mulberry32 } from './math.js';
import { getAirfieldForSector, getRunwayElevationAt, sampleRawHeight } from './terrain.js';
export const DISCIPLINE_TIERS = [
{ mult: 1, label: 'STEADY' },
{ mult: 2, label: 'SMOOTH' },
{ mult: 4, label: 'IN THE GROOVE' },
{ mult: 8, label: 'ON RAILS' },
];
export function generateSortieRings(sortie, sector, seed = 9001) {
const rng = mulberry32(seed + sortie.id * 97);
const af = getAirfieldForSector(sector.id);
const thrZ = af.centerZ + af.lengthM * 0.5;
const rings = [];
for (let i = 0; i < sortie.ringCount; i++) {
const t = (i + 1) / (sortie.ringCount + 0.35);
const z = thrZ + 125 + (1 - t) * 760;
const x = af.centerX + Math.sin(t * Math.PI * 1.45 + sortie.id * 0.6) * (10 + (1 - t) * 42) + (i === sortie.ringCount - 1 ? 0 : (rng() - 0.5) * 14);
const groundY = sampleRawHeight(x, z, sector.id);
const glideY = af.baseY + (z - thrZ) * 0.088 + 14;
const y = Math.max(groundY + 26, glideY + (i === sortie.ringCount - 1 ? -6 : (rng() - 0.5) * 18));
rings.push({
id: i + 1,
x: i === sortie.ringCount - 1 ? af.centerX : x,
y: i === sortie.ringCount - 1 ? af.baseY + 20 : y,
z: i === sortie.ringCount - 1 ? thrZ + 120 : z,
radius: 19,
speedBand: sortie.speedBand,
cleared: false,
onSpeed: false,
});
}
return rings;
}
export function generateDropZones(sortie, sector, seed = 404) {
if (sortie.type !== 'drop') return [];
const rng = mulberry32(seed + sortie.id * 31);
const af = getAirfieldForSector(sector.id);
const drops = [];
for (let i = 0; i < 3; i++) {
const z = af.centerZ + 320 + i * 210;
const x = af.centerX + (i % 2 === 0 ? -42 : 46) + (rng() - 0.5) * 16;
const y = sampleRawHeight(x, z, sector.id) + 1.5;
drops.push({ id: i + 1, x, y, z, radius: 42, delivered: false });
}
return drops;
}
export function createCampaign(seed = 108) {
return {seed,airframeIndex:0,sortieIndex:0,stormRemainingSec:64*60,totalScore:0,bestScore:0,totalRingsCleared:0,totalCleanTurns:0,totalDecisionsMade:0,rescuedCount:0,installedRefits:[],unlockedFeats:new Set(),sortieResults:[],incidentLog:[],recorderSamples:[],recorderEvents:[],damageCarry:null,fuelCarryPct:0.85,outcome:'zero'};
}
export function createRunMetrics(sortie) {
return {sortieScore:0,ringPoints:0,speedGateBonus:0,turnBonus:0,dropPoints:0,landingBonus:0,disciplineStreak:0,bestTierIndex:0,cleanTurns:0,cleanTurnAccum:0,ringsCleared:0,ringsOnSpeed:0,dropsDelivered:0,activeDecision:null,decisionResolvedCount:0,lastSampleSec:-1,calloutText:'',calloutSub:'',calloutTimer:0,radioSpeaker:'tenzin',radioLine:sortie.radioBrief};
}
export function getDisciplineTier(streak) {
if (streak >= 10) return 3;
if (streak >= 6) return 2;
if (streak >= 3) return 1;
return 0;
}
export function reconcileSortieScore(m) {
const sum = m.ringPoints + m.speedGateBonus + m.turnBonus + m.dropPoints + m.landingBonus;
m.sortieScore = sum;
return sum;
}
export function checkRingPass(flight, rings, metrics, campaign, onSound) {
const pad = flight.mods.ringPadM ?? 0;
for (const r of rings) {
if (r.cleared) continue;
const dx = flight.x - r.x;
const dy = flight.y - r.y;
const dz = flight.z - r.z;
const dist = Math.hypot(dx, dy, dz);
if (dist <= r.radius + 9 + pad) {
r.cleared = true;
metrics.ringsCleared += 1;
campaign.totalRingsCleared += 1;
const inBand =
flight.speedKt >= r.speedBand[0] - flight.mods.speedPadKt &&
flight.speedKt <= r.speedBand[1] + flight.mods.speedPadKt;
r.onSpeed = inBand;
const tier = getDisciplineTier(metrics.disciplineStreak);
const mult = DISCIPLINE_TIERS[tier].mult;
const basePts = 1000 * mult * flight.mods.scoreMult;
metrics.ringPoints += Math.round(basePts);
if (inBand) {
metrics.ringsOnSpeed += 1;
metrics.speedGateBonus += Math.round(500 * flight.mods.scoreMult);
metrics.disciplineStreak += 2;
} else {
metrics.disciplineStreak += 1;
}
metrics.bestTierIndex = Math.max(metrics.bestTierIndex, getDisciplineTier(metrics.disciplineStreak));
reconcileSortieScore(metrics);
metrics.calloutText = inBand ? `ON RAILS! x${DISCIPLINE_TIERS[getDisciplineTier(metrics.disciplineStreak)].mult}` : 'RING CLEARED';
metrics.calloutSub = `+${Math.round(basePts + (inBand ? 500 * flight.mods.scoreMult : 0)).toLocaleString('en-US')} ${inBand ? 'ON SPEED' : 'PASS'}`;
metrics.calloutTimer = 2.6;
campaign.recorderEvents.push({ t: flight.sortieTimeSec, label: `R${r.id}`, kind: inBand ? 'good' : 'neutral' });
onSound?.('ring');
return r;
}
}
return null;
}
export function triggerDrop(flight, drops, metrics, campaign, onSound) {
for (const d of drops) {
if (d.delivered) continue;
const horiz = Math.hypot(flight.x - d.x, flight.z - d.z);
if (horiz <= d.radius + 55 && flight.aglFt <= 450) {
d.delivered = true;
metrics.dropsDelivered += 1;
const pts = Math.round(1800 * flight.mods.scoreMult);
metrics.dropPoints += pts;
reconcileSortieScore(metrics);
metrics.calloutText = 'CRATE ON TARGET';
metrics.calloutSub = `+${pts.toLocaleString('en-US')} AIRDROP`;
metrics.calloutTimer = 2.5;
campaign.unlockedFeats.add('drop_zone');
campaign.recorderEvents.push({ t: flight.sortieTimeSec, label: 'DROP', kind: 'good' });
onSound?.('drop');
return d;
}
}
return null;
}
export function buildTurnaroundOptions(campaign, airframe, damage) {
const maxFuel = airframe.maxFuelKg;
const curFuel = Math.round(maxFuel * campaign.fuelCarryPct);
const availRefits = REFITS.filter((r) => !campaign.installedRefits.includes(r.id));
const pickRefit = availRefits[campaign.sortieIndex % Math.max(1, availRefits.length)] ?? REFITS[0];
const parts = Object.entries(damage || { engine: 100, leftFlap: 100, gear: 100, airframe: 100 });
parts.sort((a, b) => a[1] - b[1]);
const worstPart = parts[0];
const labelMap = {
engine: 'ENGINE',
leftFlap: 'LEFT FLAP',
rightFlap: 'RIGHT FLAP',
leftAileron: 'L AILERON',
gear: 'TUNDRA GEAR',
airframe: 'AIRFRAME',
};
return [
{
key: '1',
kind: 'refuel',
title: 'REFUEL',
stat: `${Math.round(campaign.fuelCarryPct * 100)}% → 96%`,
detail: `+${Math.max(0, Math.round(maxFuel * 0.96) - curFuel)} kg avgas (heavier climb)`,
costMin: 9,
},
{
key: '2',
kind: 'repair',
title: 'REPAIR',
partKey: worstPart[0],
stat: `${labelMap[worstPart[0]]} ${Math.round(worstPart[1])}% → 94%`,
detail: 'Clears roll pull & restores thrust',
costMin: 11,
},
{
key: '3',
kind: 'refit',
title: 'REFIT',
refit: pickRefit,
stat: pickRefit.name,
detail: `${pickRefit.desc} · ${pickRefit.family}`,
costMin: pickRefit.costMin,
},
];
}
export function evaluateSeasonGrade(campaign) {
const cleared = campaign.sortieResults.length;
if (cleared >= 8 && campaign.totalScore >= 160000) return 'S';
if (cleared >= 6 && campaign.totalScore >= 95000) return 'A';
if (cleared >= 3) return 'B';
return 'C';
}
