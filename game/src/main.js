import { AIRFRAMES, FEATS, REFITS, SECTORS, SORTIES, evaluateSortieFeats } from './config.js';
import { AudioSynth } from './audio.js';
import { applySystemDamage, createFlightState, stepFlightPhysics } from './flight-model.js';
import { mountFlightHud, updateFlightHud } from './hud-flight.js';
import { mountRampHud, updateRampPins } from './hud-ramp.js';
import { mountDebriefHud } from './hud-debrief.js';
import { LANDING_POINTS, reconcileSortieScore } from './scoring-chain.js';
import { checkRingPass, createCampaign, createRunMetrics, evaluateSeasonGrade, generateDropZones, generateSortieRings, triggerDrop } from './mission.js';
import { applyTurnaroundChoice } from './turnaround-ramp.js';
import { applyScenario } from './scenarios.js';
import { WorldScene } from './world-scene.js';
const params = new URLSearchParams(window.location.search);
const shotParam = params.get('shot'), stressParam = params.get('stress');
const world = new WorldScene(document.getElementById('gl-canvas'));
const hudRoot = document.getElementById('hud-root');
const audio = new AudioSynth();
const keys = new Set();
let screenMode = 'flight', viewMode = 'chase', paused = false, turnaroundPicked = false;
let campaign = createCampaign(108), airframe = AIRFRAMES[0], sortie = SORTIES[0], sector = SECTORS.khangri;
let rings = [], drops = [], flight = null, metrics = null;
const gradeOf = (sc) => (sc >= 18000 ? 'S' : sc >= 11000 ? 'A' : 'B');
function getState() {
return { flight, sortie, sector, airframe, campaign, metrics, rings, drops, viewMode, paused, turnaroundPicked, muted: audio.muted };
}
function loadSortie(idx) {
turnaroundPicked = false;
campaign.sortieIndex = Math.max(0, Math.min(SORTIES.length - 1, idx));
airframe = AIRFRAMES[campaign.airframeIndex]; sortie = SORTIES[campaign.sortieIndex]; sector = SECTORS[sortie.sector];
rings = generateSortieRings(sortie, sector, campaign.seed); drops = generateDropZones(sortie, sector, campaign.seed);
flight = createFlightState(airframe, sortie, sector, campaign.installedRefits, campaign.damageCarry, campaign.fuelCarryPct);
metrics = createRunMetrics(sortie);
world.buildSector(sector, rings, drops); world.setAirframe(airframe);
world.renderFrame(flight, airframe, sector, viewMode, 0.25, 0.016, true);
}
const handlers = {
onToggleView: () => { viewMode = viewMode === 'chase' ? 'cockpit' : 'chase'; if (screenMode === 'flight') mountFlightHud(hudRoot, viewMode, handlers); },
onOpenRamp: () => { screenMode = 'ramp'; mountRampHud(hudRoot, getState(), world, handlers); },
onToggleMute: () => { audio.unlock(); audio.toggleMute(); },
onDecision: (ch) => resolveDecision(ch),
onSelectAirframe: (idx) => {
campaign.airframeIndex = idx; airframe = AIRFRAMES[idx]; world.setAirframe(airframe);
flight = createFlightState(airframe, sortie, sector, campaign.installedRefits, campaign.damageCarry, campaign.fuelCarryPct);
mountRampHud(hudRoot, getState(), world, handlers);
},
onTurnaround: (opt) => {
if (turnaroundPicked) return;
turnaroundPicked = true; applyTurnaroundChoice(campaign, flight, opt);
flight = createFlightState(airframe, sortie, sector, campaign.installedRefits, campaign.damageCarry, campaign.fuelCarryPct);
mountRampHud(hudRoot, getState(), world, handlers);
},
onLaunch: () => { screenMode = 'flight'; loadSortie(Math.min(SORTIES.length - 1, campaign.sortieResults.length)); mountFlightHud(hudRoot, viewMode, handlers); },
onReplay: (same) => { campaign = createCampaign(same ? campaign.seed : campaign.seed + 7); screenMode = 'flight'; viewMode = 'chase'; loadSortie(0); mountFlightHud(hudRoot, viewMode, handlers); },
};
function resolveDecision(ch) {
if (!metrics.activeDecision) return;
audio.playEvent('decision'); campaign.totalDecisionsMade += 1; metrics.decisionResolvedCount += 1;
const kind = metrics.activeDecision.kind;
if (kind === 'bingo') {
if (ch === 1) { campaign.stormRemainingSec = Math.max(60, campaign.stormRemainingSec - 90); metrics.radioLine = 'Cleared straight-in approach.'; metrics.calloutText = 'COMMITTED STRAIGHT-IN'; }
else { metrics.turnBonus += 1200; reconcileSortieScore(metrics); metrics.radioLine = 'Pressing on. Watch fuel gauges.'; metrics.calloutText = 'PRESSING ON'; }
} else if (kind === 'icing') {
if (ch === 1) { flight.carbHeat = true; metrics.radioLine = 'Carb heat ON. Power dipped while melting.'; metrics.calloutText = 'CARB HEAT ENGAGED'; }
else { flight.descentTrimTimer = 6; metrics.radioLine = 'Descending into warmer valley air.'; metrics.calloutText = 'DESCENDING TO WARM AIR'; }
}
if (campaign.totalDecisionsMade >= 3) campaign.unlockedFeats.add('divert_wise');
metrics.calloutTimer = 2.4; metrics.activeDecision = null;
}
function finalizeSortie(td) {
flight.landed = true; world.triggerTouchdownFeel(td.grade === 'GREASER' ? 0.5 : 1);
metrics.landingBonus += Math.round((LANDING_POINTS[td.grade] ?? 1000) * flight.mods.scoreMult);
if (sortie.type === 'medevac') {
if (td.sinkFpm <= 280) { metrics.landingBonus += 2500; campaign.unlockedFeats.add('medevac_pro'); }
else { metrics.landingBonus = Math.max(0, metrics.landingBonus - 1500); campaign.incidentLog.push(`MEDEVAC HARD: ${td.sinkFpm} fpm > 280`); }
}
reconcileSortieScore(metrics);
campaign.totalScore += metrics.sortieScore; campaign.bestScore = Math.max(campaign.bestScore, campaign.totalScore);
campaign.rescuedCount += 1; campaign.damageCarry = { ...flight.damage };
campaign.fuelCarryPct = Math.max(0.18, flight.fuelKg / flight.maxFuelKg);
campaign.sortieResults.push({ id: sortie.id, code: sortie.code, name: sortie.name, score: metrics.sortieScore, grade: gradeOf(metrics.sortieScore), timeSec: flight.sortieTimeSec, touchdown: td, damageTaken: flight.damageTakenTotal });
evaluateSortieFeats(campaign, flight, sortie, sector, metrics, rings, td);
if (evaluateSeasonGrade(campaign) === 'S') campaign.unlockedFeats.add('gold_season');
campaign.outcome = campaign.sortieResults.length >= 8 ? 'victory' : 'sortie_clear'; turnaroundPicked = false;
campaign.incidentLog.push(`${sortie.name}: ${td.grade} at ${td.sinkFpm} fpm · gear ${Math.round(flight.damage.gear)}%`);
campaign.recorderEvents.push({ t: flight.sortieTimeSec, label: td.grade, kind: 'good' });
screenMode = 'debrief'; mountDebriefHud(hudRoot, getState(), handlers);
}
window.addEventListener('keydown', (e) => {
audio.unlock(); const k = e.key.toLowerCase(); keys.add(k);
if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
if (k === 'm') return audio.toggleMute();
if (k === 'c' && screenMode === 'flight') { viewMode = viewMode === 'chase' ? 'cockpit' : 'chase'; return mountFlightHud(hudRoot, viewMode, handlers); }
if (k === 'p' && screenMode === 'flight') { paused = !paused; return; }
if (k === 'v' && screenMode === 'flight') flight.flaps = (flight.flaps + 1) % 3;
if (k === 'g' && screenMode === 'flight') flight.gearDown = !flight.gearDown;
if (k === 'h' && screenMode === 'flight') flight.carbHeat = !flight.carbHeat;
if (k === ' ' && screenMode === 'flight') triggerDrop(flight, drops, metrics, campaign, (ev) => audio.playEvent(ev));
if (k === '1' && screenMode === 'flight') resolveDecision(1);
if (k === '2' && screenMode === 'flight') resolveDecision(2);
if (k === 'enter' && screenMode === 'ramp') handlers.onLaunch();
if (k === 'r' && screenMode === 'debrief') handlers.onReplay(false);
if (k === 's' && screenMode === 'debrief') handlers.onReplay(true);
if (k === 'escape' && screenMode === 'debrief') handlers.onOpenRamp();
});
window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
window.addEventListener('wheel', (e) => { if (screenMode === 'flight' && flight) flight.throttle = Math.max(0, Math.min(1, flight.throttle - Math.sign(e.deltaY) * 0.05)); });
const readInput = () => ({ pitch: (keys.has('w') || keys.has('arrowup') ? 1 : 0) - (keys.has('s') || keys.has('arrowdown') ? 1 : 0), roll: (keys.has('a') || keys.has('arrowleft') ? 1 : 0) - (keys.has('d') || keys.has('arrowright') ? 1 : 0), yaw: (keys.has('q') ? 1 : 0) - (keys.has('e') ? 1 : 0), throttleDelta: (keys.has('r') || keys.has('shift') ? 1 : 0) - (keys.has('f') || keys.has('control') ? 1 : 0), brakes: keys.has('b') });
let lastTime = performance.now();
function loop(now) {
const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000)); lastTime = now;
if (screenMode === 'flight' && !paused && !shotParam) {
campaign.stormRemainingSec = Math.max(0, campaign.stormRemainingSec - dt);
const ev = stepFlightPhysics(flight, readInput(), airframe, sortie, sector, dt);
checkRingPass(flight, rings, metrics, campaign, (k) => audio.playEvent(k), (p) => world.triggerBurst(p));
if (metrics.calloutTimer > 0) metrics.calloutTimer = Math.max(0, metrics.calloutTimer - dt);
if (!metrics.activeDecision && metrics.decisionResolvedCount < 1 && flight.icingPct > 24) metrics.activeDecision = { kind: 'icing', title: `CARB ICING · ${Math.round(flight.icingPct)}%`, desc: 'Sub-zero deck — RPM sagging.', opt1: 'CARB HEAT ON (-12% pwr)', opt2: 'DESCEND (warmer air)' };
else if (!metrics.activeDecision && metrics.decisionResolvedCount < 2 && flight.fuelKg / flight.maxFuelKg < 0.22) metrics.activeDecision = { kind: 'bingo', title: 'BINGO FUEL ALERT', desc: 'Reserve marginal.', opt1: 'STRAIGHT IN (land now)', opt2: 'PRESS ON (+1,200 pts)' };
if (Math.abs(flight.rollRad) > 0.22 && Math.abs(flight.slipDeg) < 4) {
metrics.turnBonus += Math.round(dt * 18); metrics.cleanTurnAccum += dt;
if (metrics.cleanTurnAccum >= 2) { metrics.cleanTurnAccum = 0; metrics.cleanTurns += 1; campaign.totalCleanTurns += 1; }
reconcileSortieScore(metrics);
}
if (campaign.stormRemainingSec <= 0) { campaign.outcome = 'whiteout'; campaign.incidentLog.push('Whiteout sealed the pass before touchdown.'); screenMode = 'debrief'; return mountDebriefHud(hudRoot, getState(), handlers); }
if (flight.sortieTimeSec - metrics.lastSampleSec >= 0.5) { metrics.lastSampleSec = flight.sortieTimeSec; campaign.recorderSamples.push({ t: flight.sortieTimeSec, altFt: flight.mslFt, speedKt: flight.speedKt, fuelKg: flight.fuelKg }); }
if (ev?.kind === 'touchdown') { audio.playEvent('touchdown'); finalizeSortie(ev.touchdown); }
else if (ev?.kind === 'crash' || ev?.kind === 'dry_tanks') {
if (ev.kind === 'crash') applySystemDamage(flight, 'airframe', 40);
campaign.outcome = ev.kind; campaign.incidentLog.push(ev.reason);
campaign.recorderEvents.push({ t: flight.sortieTimeSec, label: ev.kind === 'crash' ? 'CRASH' : 'DRY', kind: 'bad' });
screenMode = 'debrief'; mountDebriefHud(hudRoot, getState(), handlers);
}
audio.updateFlight(flight.throttle, flight.speedKt, true);
world.renderFrame(flight, airframe, sector, viewMode, 1 - campaign.stormRemainingSec / (64 * 60), dt);
updateFlightHud(getState(), world, handlers);
} else {
audio.updateFlight(0, 0, false);
if (screenMode === 'ramp') { world.renderFrame(flight, airframe, sector, 'ramp', 0.42, shotParam ? 0 : dt, Boolean(shotParam)); updateRampPins(getState(), world); }
else if (screenMode === 'flight' && shotParam) world.renderFrame(flight, airframe, sector, viewMode, shotParam === 'cover' ? 0.78 : 0.62, 0, true);
}
requestAnimationFrame(loop);
}
const scenarioCtx = {
world, loadSortie, getState, setCampaign: (c) => { campaign = c; },
showFlight: (vm, sr) => { screenMode = 'flight'; viewMode = vm; world.renderFrame(flight, airframe, sector, vm, sr, 0.016, true); mountFlightHud(hudRoot, vm, handlers); updateFlightHud(getState(), world, handlers); },
showRamp: (ang, sr) => { screenMode = 'ramp'; world.orbitAngle = ang; world.renderFrame(flight, airframe, sector, 'ramp', sr, 0.016, true); mountRampHud(hudRoot, getState(), world, handlers); },
showDebrief: () => { screenMode = 'debrief'; world.renderFrame(flight, airframe, sector, 'chase', 0.5, 0.016, true); mountDebriefHud(hudRoot, getState(), handlers); },
refreshCurrent: () => { if (screenMode === 'flight') updateFlightHud(getState(), world, handlers); else if (screenMode === 'debrief') mountDebriefHud(hudRoot, getState(), handlers); else mountRampHud(hudRoot, getState(), world, handlers); },
};
if (shotParam || stressParam) applyScenario(scenarioCtx, shotParam || 'cover', stressParam);
else { loadSortie(0); mountFlightHud(hudRoot, viewMode, handlers); }
window.__crestlineDebug = {
getState: () => ({ screenMode, viewMode, icingPct: Math.round(flight.icingPct), sortieCount: SORTIES.length, airframeCount: AIRFRAMES.length, refitCount: REFITS.length, featCount: FEATS.length, sectorCount: Object.keys(SECTORS).length, totalScore: campaign.totalScore, sortieSum: campaign.sortieResults.reduce((a, r) => a + r.score, 0), displayScore: campaign.totalScore + metrics.sortieScore, activeSortieSum: metrics.ringPoints + metrics.speedGateBonus + metrics.turnBonus + metrics.dropPoints + metrics.landingBonus, activeSortieScore: metrics.sortieScore, fuelKg: Math.round(flight.fuelKg), maxFuelKg: flight.maxFuelKg }),
setView: (v) => { viewMode = v; mountFlightHud(hudRoot, viewMode, handlers); },
};
window.__crestlineReady = true;
requestAnimationFrame(loop);
