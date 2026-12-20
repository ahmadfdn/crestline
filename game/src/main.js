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
const params = new URLSearchParams(location.search);
const shotParam = params.get('shot'), stressParam = params.get('stress');
const world = new WorldScene(document.getElementById('gl-canvas'));
const hudRoot = document.getElementById('hud-root');
const audio = new AudioSynth();
const keys = new Set();
let screenMode = 'flight', viewMode = 'chase', paused = false, turnaroundPicked = false;
let campaign = createCampaign(108), airframe = AIRFRAMES[0], sortie = SORTIES[0], sector = SECTORS.khangri;
let rings = [], drops = [], flight = null, metrics = null;
const gradeOf = (score) => (score >= 18000 ? 'S' : score >= 14000 ? 'A' : 'B');
const getState = () => ({ flight, sortie, sector, airframe, campaign, metrics, rings, drops, viewMode, paused, turnaroundPicked, muted: audio.muted });
function loadSortie(index) {
turnaroundPicked = false;
campaign.sortieIndex = Math.max(0, Math.min(SORTIES.length - 1, index));
airframe = AIRFRAMES[campaign.airframeIndex]; sortie = SORTIES[campaign.sortieIndex]; sector = SECTORS[sortie.sector];
rings = generateSortieRings(sortie, sector, campaign.seed); drops = generateDropZones(sortie, sector, campaign.seed);
flight = createFlightState(airframe, sortie, sector, campaign.installedRefits, campaign.damageCarry, campaign.fuelCarryPct);
metrics = createRunMetrics(sortie);
world.buildSector(sector, rings, drops); world.setAirframe(airframe);
world.renderFrame(flight, airframe, sector, viewMode, 0.25, 0.016, true);
}
const rebuildFlight = () => {
flight = createFlightState(airframe, sortie, sector, campaign.installedRefits, campaign.damageCarry, campaign.fuelCarryPct);
mountRampHud(hudRoot, getState(), world, handlers);
};
const handlers = {
onToggleView: () => { viewMode = viewMode === 'chase' ? 'cockpit' : 'chase'; if (screenMode === 'flight') mountFlightHud(hudRoot, viewMode, handlers); },
onOpenRamp: () => { screenMode = 'ramp'; mountRampHud(hudRoot, getState(), world, handlers); },
onToggleMute: () => { audio.unlock(); audio.toggleMute(); },
onDecision: (choice) => resolveDecision(choice),
onSelectAirframe: (index) => { campaign.airframeIndex = index; airframe = AIRFRAMES[index]; world.setAirframe(airframe); rebuildFlight(); },
onTurnaround: (option) => { if (turnaroundPicked) return; turnaroundPicked = true; applyTurnaroundChoice(campaign, flight, option); rebuildFlight(); },
onLaunch: () => { screenMode = 'flight'; loadSortie(Math.min(SORTIES.length - 1, campaign.sortieResults.length)); mountFlightHud(hudRoot, viewMode, handlers); },
onReplay: (sameSeed) => { campaign = createCampaign(sameSeed ? campaign.seed : campaign.seed + 7); screenMode = 'flight'; viewMode = 'chase'; loadSortie(0); mountFlightHud(hudRoot, viewMode, handlers); },
};
function openDebrief(outcome, reason, eventLabel) {
campaign.outcome = outcome;
if (reason) campaign.incidentLog.push(reason);
if (eventLabel) campaign.recorderEvents.push({ t: flight.sortieTimeSec, label: eventLabel, kind: 'bad' });
screenMode = 'debrief';
mountDebriefHud(hudRoot, getState(), handlers);
}
function resolveDecision(choice) {
if (!metrics.activeDecision) return;
audio.playEvent('decision'); campaign.totalDecisionsMade++; metrics.decisionResolvedCount++;
const kind = metrics.activeDecision.kind;
if (kind === 'bingo' && choice === 1) {
campaign.stormRemainingSec = Math.max(60, campaign.stormRemainingSec - 90);
metrics.radioLine = 'Cleared straight-in approach.'; metrics.calloutText = 'COMMITTED STRAIGHT-IN';
} else if (kind === 'bingo') {
metrics.turnBonus += 1200; reconcileSortieScore(metrics);
metrics.radioLine = 'Pressing on. Watch fuel gauges.'; metrics.calloutText = 'PRESSING ON';
} else if (kind === 'icing' && choice === 1) {
flight.carbHeat = true; metrics.radioLine = 'Carb heat ON. Power dipped while melting.'; metrics.calloutText = 'CARB HEAT ENGAGED';
} else if (kind === 'icing') {
flight.descentTrimTimer = 6; metrics.radioLine = 'Descending into warmer valley air.'; metrics.calloutText = 'DESCENDING TO WARM AIR';
}
if (campaign.totalDecisionsMade >= 3) campaign.unlockedFeats.add('divert_wise');
metrics.calloutTimer = 2.4; metrics.activeDecision = null;
}
function finalizeSortie(touchdown) {
flight.landed = true; world.triggerTouchdownFeel(touchdown.grade === 'GREASER' ? 0.5 : 1);
metrics.landingBonus += Math.round((LANDING_POINTS[touchdown.grade] ?? 1000) * flight.mods.scoreMult);
if (sortie.type === 'medevac') {
if (touchdown.sinkFpm <= 280) { metrics.landingBonus += 2500; campaign.unlockedFeats.add('medevac_pro'); }
else { metrics.landingBonus = Math.max(0, metrics.landingBonus - 1500); campaign.incidentLog.push(`MEDEVAC HARD: ${touchdown.sinkFpm} fpm > 280`); }
}
reconcileSortieScore(metrics);
campaign.totalScore += metrics.sortieScore; campaign.bestScore = Math.max(campaign.bestScore, campaign.totalScore);
campaign.rescuedCount++; campaign.damageCarry = { ...flight.damage };
campaign.fuelCarryPct = Math.max(0.18, flight.fuelKg / flight.maxFuelKg);
campaign.sortieResults.push({ id: sortie.id, code: sortie.code, name: sortie.name, score: metrics.sortieScore, grade: gradeOf(metrics.sortieScore), timeSec: flight.sortieTimeSec, touchdown, damageTaken: flight.damageTakenTotal });
evaluateSortieFeats(campaign, flight, sortie, sector, metrics, rings, touchdown, airframe);
if (evaluateSeasonGrade(campaign) === 'S') campaign.unlockedFeats.add('gold_season');
turnaroundPicked = false;
campaign.recorderEvents.push({ t: flight.sortieTimeSec, label: touchdown.grade, kind: 'good' });
openDebrief(campaign.sortieResults.length >= SORTIES.length ? 'victory' : 'sortie_clear', `${sortie.name}: ${touchdown.grade} at ${touchdown.sinkFpm} fpm · gear ${Math.round(flight.damage.gear)}%`);
}
addEventListener('keydown', (event) => {
audio.unlock(); const key = event.key.toLowerCase(); keys.add(key);
if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
if (key === 'm') return audio.toggleMute();
if (screenMode === 'flight') {
if (key === 'c') { viewMode = viewMode === 'chase' ? 'cockpit' : 'chase'; mountFlightHud(hudRoot, viewMode, handlers); }
else if (key === 'p') paused = !paused; else if (key === 'v') flight.flaps = (flight.flaps + 1) % 3;
else if (key === 'g') flight.gearDown = !flight.gearDown; else if (key === 'h') flight.carbHeat = !flight.carbHeat;
else if (key === ' ') triggerDrop(flight, drops, metrics, campaign, (kind) => audio.playEvent(kind));
else if (key === '1' || key === '2') resolveDecision(Number(key));
} else if (screenMode === 'ramp' && key === 'enter') handlers.onLaunch();
else if (screenMode === 'debrief') {
if (key === 'r') handlers.onReplay(false); else if (key === 's') handlers.onReplay(true); else if (key === 'escape') handlers.onOpenRamp();
}
});
addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));
addEventListener('wheel', (event) => { if (screenMode === 'flight' && flight) flight.throttle = Math.max(0, Math.min(1, flight.throttle - Math.sign(event.deltaY) * 0.05)); });
const readInput = () => ({
pitch: (keys.has('w') || keys.has('arrowup') ? 1 : 0) - (keys.has('s') || keys.has('arrowdown') ? 1 : 0),
roll: (keys.has('a') || keys.has('arrowleft') ? 1 : 0) - (keys.has('d') || keys.has('arrowright') ? 1 : 0),
yaw: (keys.has('q') ? 1 : 0) - (keys.has('e') ? 1 : 0),
throttleDelta: (keys.has('r') || keys.has('shift') ? 1 : 0) - (keys.has('f') || keys.has('control') ? 1 : 0),
brakes: keys.has('b'),
});
let lastTime = performance.now();
function loop(now) {
const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000)); lastTime = now;
if (screenMode === 'flight' && !paused && !shotParam) {
campaign.stormRemainingSec = Math.max(0, campaign.stormRemainingSec - dt);
const event = stepFlightPhysics(flight, readInput(), airframe, sortie, sector, dt);
checkRingPass(flight, rings, metrics, campaign, (kind) => audio.playEvent(kind), (pos) => world.triggerBurst(pos));
if (metrics.calloutTimer > 0) metrics.calloutTimer = Math.max(0, metrics.calloutTimer - dt);
if (!metrics.activeDecision && metrics.decisionResolvedCount < 1 && flight.icingPct > 24) {
metrics.activeDecision = { kind: 'icing', title: `CARB ICING · ${Math.round(flight.icingPct)}%`, desc: 'Sub-zero deck — RPM sagging.', opt1: 'CARB HEAT ON (-12% pwr)', opt2: 'DESCEND (warmer air)' };
} else if (!metrics.activeDecision && metrics.decisionResolvedCount < 2 && flight.fuelKg / flight.maxFuelKg < 0.22) {
metrics.activeDecision = { kind: 'bingo', title: 'BINGO FUEL ALERT', desc: 'Reserve marginal.', opt1: 'STRAIGHT IN (land now)', opt2: 'PRESS ON (+1,200 pts)' };
}
if (Math.abs(flight.rollRad) > 0.22 && Math.abs(flight.slipDeg) < 4) {
metrics.turnBonus += Math.round(dt * 18); metrics.cleanTurnAccum += dt;
if (metrics.cleanTurnAccum >= 2) { metrics.cleanTurnAccum = 0; metrics.cleanTurns++; campaign.totalCleanTurns++; }
reconcileSortieScore(metrics);
}
if (campaign.stormRemainingSec <= 0) openDebrief('whiteout', 'Whiteout sealed the pass before touchdown.');
else {
if (flight.sortieTimeSec - metrics.lastSampleSec >= 0.5) { metrics.lastSampleSec = flight.sortieTimeSec; campaign.recorderSamples.push({ t: flight.sortieTimeSec, altFt: flight.mslFt, speedKt: flight.speedKt, fuelKg: flight.fuelKg }); }
if (event?.kind === 'touchdown') { audio.playEvent('touchdown'); finalizeSortie(event.touchdown); }
else if (event?.kind === 'crash' || event?.kind === 'dry_tanks') {
if (event.kind === 'crash') applySystemDamage(flight, 'airframe', 40);
openDebrief(event.kind, event.reason, event.kind === 'crash' ? 'CRASH' : 'DRY');
} else { audio.updateFlight(flight.throttle, flight.speedKt, true); world.renderFrame(flight, airframe, sector, viewMode, 1 - campaign.stormRemainingSec / 3840, dt); updateFlightHud(getState(), world, handlers); }
}
} else {
audio.updateFlight(0, 0, false);
if (screenMode === 'ramp') { world.renderFrame(flight, airframe, sector, 'ramp', 0.42, shotParam ? 0 : dt, Boolean(shotParam)); updateRampPins(getState(), world); }
else if (screenMode === 'flight' && shotParam) world.renderFrame(flight, airframe, sector, viewMode, shotParam === 'cover' ? 0.78 : 0.62, 0, true);
}
requestAnimationFrame(loop);
}
const scenarioCtx = {
world, loadSortie, getState, setCampaign: (next) => { campaign = next; },
showFlight: (nextView, stormRatio) => { screenMode = 'flight'; viewMode = nextView; world.renderFrame(flight, airframe, sector, nextView, stormRatio, 0.016, true); mountFlightHud(hudRoot, nextView, handlers); updateFlightHud(getState(), world, handlers); },
showRamp: (angle, stormRatio) => { screenMode = 'ramp'; world.orbitAngle = angle; world.renderFrame(flight, airframe, sector, 'ramp', stormRatio, 0.016, true); mountRampHud(hudRoot, getState(), world, handlers); },
showDebrief: () => { screenMode = 'debrief'; world.renderFrame(flight, airframe, sector, 'chase', 0.5, 0.016, true); mountDebriefHud(hudRoot, getState(), handlers); },
refreshCurrent: () => { if (screenMode === 'flight') updateFlightHud(getState(), world, handlers); else if (screenMode === 'debrief') mountDebriefHud(hudRoot, getState(), handlers); else mountRampHud(hudRoot, getState(), world, handlers); },
};
if (shotParam || stressParam) applyScenario(scenarioCtx, shotParam || 'cover', stressParam);
else { loadSortie(0); mountFlightHud(hudRoot, viewMode, handlers); }
window.__crestlineDebug = {
getState: () => ({ screenMode, viewMode, icingPct: Math.round(flight.icingPct), sortieCount: SORTIES.length, airframeCount: AIRFRAMES.length, refitCount: REFITS.length, featCount: FEATS.length, sectorCount: Object.keys(SECTORS).length, totalScore: campaign.totalScore, sortieSum: campaign.sortieResults.reduce((acc, item) => acc + item.score, 0), displayScore: campaign.totalScore + metrics.sortieScore, activeSortieSum: metrics.ringPoints + metrics.speedGateBonus + metrics.turnBonus + metrics.dropPoints + metrics.landingBonus, activeSortieScore: metrics.sortieScore, fuelKg: Math.round(flight.fuelKg), maxFuelKg: flight.maxFuelKg }),
setView: (nextView) => { viewMode = nextView; mountFlightHud(hudRoot, viewMode, handlers); },
};
window.__crestlineReady = true;
requestAnimationFrame(loop);