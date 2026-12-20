import { getAirfieldForSector } from './config.js';
import { mulberry32 } from './math.js';
import { sampleRawHeight } from './alpine-terrain.js';
import { awardRingPoints, DISCIPLINE_TIERS, getDisciplineTier, reconcileSortieScore } from './scoring-chain.js';
export { DISCIPLINE_TIERS, getDisciplineTier, reconcileSortieScore };
export function generateSortieRings(srt, sct, seed = 9001) {
const rng = mulberry32(seed + srt.id * 97), af = getAirfieldForSector(sct.id), thrZ = af.centerZ + af.lengthM * 0.5;
const rings = [];
for (let i = 0; i < srt.ringCount; i++) {
const t = (i + 1) / (srt.ringCount + 0.35), z = thrZ + 125 + (1 - t) * 760;
const x = af.centerX + Math.sin(t * Math.PI * 1.45 + srt.id * 0.6) * (10 + (1 - t) * 42) + (i === srt.ringCount - 1 ? 0 : (rng() - 0.5) * 14);
const gY = sampleRawHeight(x, z, sct.id), glY = af.baseY + (z - thrZ) * 0.088 + 14;
const y = Math.max(gY + 26, glY + (i === srt.ringCount - 1 ? -6 : (rng() - 0.5) * 18));
rings.push({ id: i + 1, x: i === srt.ringCount - 1 ? af.centerX : x, y: i === srt.ringCount - 1 ? af.baseY + 20 : y, z: i === srt.ringCount - 1 ? thrZ + 120 : z, radius: 19, speedBand: srt.speedBand, cleared: false, onSpeed: false });
}
return rings;
}
export function generateDropZones(srt, sct, seed = 404) {
if (srt.type !== 'drop') return [];
const rng = mulberry32(seed + srt.id * 31), af = getAirfieldForSector(sct.id);
return [0, 1, 2].map((i) => {
const z = af.centerZ + 320 + i * 210, x = af.centerX + (i % 2 === 0 ? -42 : 46) + (rng() - 0.5) * 16;
return { id: i + 1, x, y: sampleRawHeight(x, z, sct.id) + 1.5, z, radius: 42, delivered: false };
});
}
export function createCampaign(seed = 108) {
return { seed, airframeIndex: 0, sortieIndex: 0, stormRemainingSec: 64 * 60, totalScore: 0, bestScore: 0, totalRingsCleared: 0, totalCleanTurns: 0, totalDecisionsMade: 0, rescuedCount: 0, installedRefits: [], unlockedFeats: new Set(), sortieResults: [], incidentLog: [], recorderSamples: [], recorderEvents: [], damageCarry: null, fuelCarryPct: 0.85, outcome: 'zero' };
}
export function createRunMetrics(srt) {
return { sortieScore: 0, ringPoints: 0, speedGateBonus: 0, turnBonus: 0, dropPoints: 0, landingBonus: 0, disciplineStreak: 0, bestTierIndex: 0, cleanTurns: 0, cleanTurnAccum: 0, ringsCleared: 0, ringsOnSpeed: 0, dropsDelivered: 0, activeDecision: null, decisionResolvedCount: 0, lastSampleSec: -1, calloutText: '', calloutSub: '', calloutTimer: 0, radioSpeaker: 'tenzin', radioLine: srt.radioBrief };
}
export function checkRingPass(fl, rings, m, c, onSnd, onBst) {
const pad = fl.mods.ringPadM ?? 0;
for (const r of rings) {
if (r.cleared) continue;
if (Math.hypot(fl.x - r.x, fl.y - r.y, fl.z - r.z) <= r.radius + 9 + pad) {
r.cleared = true; c.totalRingsCleared += 1;
const inB = fl.speedKt >= r.speedBand[0] - fl.mods.speedPadKt && fl.speedKt <= r.speedBand[1] + fl.mods.speedPadKt;
r.onSpeed = inB;
const { gained, nextMult } = awardRingPoints(m, fl.mods.scoreMult, inB);
m.calloutText = inB ? `ON RAILS! x${nextMult}` : 'RING CLEARED';
m.calloutSub = `+${gained.toLocaleString('en-US')} ${inB ? 'ON SPEED' : 'PASS'}`;
m.calloutTimer = 2.6;
c.recorderEvents.push({ t: fl.sortieTimeSec, label: `R${r.id}`, kind: inB ? 'good' : 'neutral' });
onBst?.({ x: r.x, y: r.y, z: r.z }); onSnd?.('ring'); return r;
}
}
return null;
}
export function triggerDrop(fl, drops, m, c, onSnd) {
for (const d of drops) {
if (d.delivered) continue;
if (Math.hypot(fl.x - d.x, fl.z - d.z) <= d.radius + 55 && fl.aglFt <= 450) {
d.delivered = true; m.dropsDelivered += 1;
const pts = Math.round(1800 * fl.mods.scoreMult);
m.dropPoints += pts; reconcileSortieScore(m);
m.calloutText = 'CRATE ON TARGET'; m.calloutSub = `+${pts.toLocaleString('en-US')} AIRDROP`; m.calloutTimer = 2.5;
c.unlockedFeats.add('drop_zone');
c.recorderEvents.push({ t: fl.sortieTimeSec, label: 'DROP', kind: 'good' });
onSnd?.('drop'); return d;
}
}
return null;
}
export function evaluateSeasonGrade(c) {
const cl = c.sortieResults.length;
if (cl >= 12 && c.totalScore >= 220000) return 'S';
if (cl >= 9 && c.totalScore >= 145000) return 'A';
if (cl >= 5) return 'B';
return 'C';
}
