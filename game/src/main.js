import { AIRFRAMES, BASE_ELEVATION_FT, METERS_TO_FEET, REFITS, SECTORS, SORTIES } from './config.js';
import { AudioSynth } from './audio.js';
import { applySystemDamage, createFlightState, stepFlightPhysics } from './flight-model.js';
import { HudUI } from './hud-ui.js';
import { clamp, computeDensityAltitudeFt, computeEffectiveStallKt, wrapDeg } from './math.js';
import {
checkRingPass,
createCampaign,
createRunMetrics,
DISCIPLINE_TIERS,
evaluateSeasonGrade,
generateDropZones,
generateSortieRings,
getDisciplineTier,
reconcileSortieScore,
triggerDrop,
} from './mission.js';
import { getAirfieldForSector } from './terrain.js';
import { WorldScene } from './world-scene.js';
const params = new URLSearchParams(window.location.search);
const shotParam = params.get('shot');
const stressParam = params.get('stress');
const canvas = document.getElementById('gl-canvas');
const hudRoot = document.getElementById('hud-root');
const world = new WorldScene(canvas);
const audio = new AudioSynth();
const keys = new Set();
let screenMode = 'flight'; // 'flight' | 'ramp' | 'debrief'
let viewMode = 'chase'; // 'chase' | 'cockpit'
let paused = false;
let turnaroundPicked = false;
let campaign = createCampaign(108);
let airframe = AIRFRAMES[campaign.airframeIndex];
let sortie = SORTIES[campaign.sortieIndex];
let sector = SECTORS[sortie.sector];
let rings = [];
let drops = [];
let flight = null;
let metrics = null;
function gradeForScore(score) {
return score >= 18000 ? 'S' : score >= 11000 ? 'A' : 'B';
}
function syncDerivedFlightMetrics(fl, afObj, sct, srt) {
const field = getAirfieldForSector(sct.id);
fl.mslFt = BASE_ELEVATION_FT + fl.y * METERS_TO_FEET;
fl.densityAltFt = computeDensityAltitudeFt(fl.mslFt, 4);
fl.totalWeightKg = Math.max(480, afObj.emptyMassKg + fl.mods.emptyMassAdd + fl.fuelKg + fl.cargoKg);
fl.headingDeg = wrapDeg(field.headingDeg - (fl.visualYaw * 180) / Math.PI);
const relWindRad = ((fl.windDirDeg - fl.headingDeg) * Math.PI) / 180;
fl.crosswindKt = Math.sin(relWindRad) * fl.windKt;
fl.stallKt = computeEffectiveStallKt(afObj, fl.totalWeightKg, fl.mslFt, fl.flaps, fl.icingPct, fl.mods);
const engH = clamp(fl.damage.engine / 100, 0.25, 1);
const iceL = 1 - (fl.icingPct / 100) * 0.28;
const heatP = fl.carbHeat ? 1 - fl.mods.heatPenalty : 1;
fl.enginePowerCap = Math.min(srt.type === 'glide' ? 0.24 : 1, engH * iceL * heatP);
const effThr = fl.fuelKg > 0.1 ? Math.min(fl.throttle, fl.enginePowerCap) : 0;
fl.fuelFlowKgMin = fl.fuelKg > 0.1 ? afObj.burnRateKgMin * fl.mods.burnMult * (0.35 + effThr * 1.05) : 0;
}
function awardClearedRings(count, onSpeed) {
for (let i = 0; i < count; i++) {
const mult = DISCIPLINE_TIERS[getDisciplineTier(metrics.disciplineStreak)].mult;
metrics.ringPoints += Math.round(1000 * mult * flight.mods.scoreMult);
metrics.ringsCleared += 1;
if (onSpeed) {
metrics.ringsOnSpeed += 1;
metrics.speedGateBonus += Math.round(500 * flight.mods.scoreMult);
metrics.disciplineStreak += 2;
} else {
metrics.disciplineStreak += 1;
}
metrics.bestTierIndex = Math.max(metrics.bestTierIndex, getDisciplineTier(metrics.disciplineStreak));
}
reconcileSortieScore(metrics);
}
function loadSortie(index) {
turnaroundPicked = false;
campaign.sortieIndex = Math.max(0, Math.min(SORTIES.length - 1, index));
airframe = AIRFRAMES[campaign.airframeIndex];
sortie = SORTIES[campaign.sortieIndex];
sector = SECTORS[sortie.sector];
rings = generateSortieRings(sortie, sector, campaign.seed);
drops = generateDropZones(sortie, sector, campaign.seed);
flight = createFlightState(airframe, sortie, sector, campaign.installedRefits, campaign.damageCarry, campaign.fuelCarryPct);
metrics = createRunMetrics(sortie);
world.buildSector(sector, rings, drops);
world.setAirframe(airframe);
world.renderFrame(flight, airframe, sector, viewMode, 0.25, 0.016, true);
}
function resolveDecision(choice) {
if (!metrics.activeDecision) return;
audio.playEvent('decision');
campaign.totalDecisionsMade += 1;
metrics.decisionResolvedCount += 1;
const kind = metrics.activeDecision.kind;
if (kind === 'bingo') {
if (choice === 1) {
campaign.stormRemainingSec = Math.max(60, campaign.stormRemainingSec - 90);
metrics.radioLine = 'Cleared straight-in approach. Keep speed above stall.';
metrics.calloutText = 'COMMITTED STRAIGHT-IN';
} else {
metrics.turnBonus += 1200;
reconcileSortieScore(metrics);
metrics.radioLine = 'Pressing on through ridge corridor. Watch fuel gauges.';
metrics.calloutText = 'PRESSING ON';
}
} else if (kind === 'icing') {
if (choice === 1) {
flight.carbHeat = true;
metrics.radioLine = 'Carb heat ON. Power dipped slightly while clearing ice.';
metrics.calloutText = 'CARB HEAT ENGAGED';
} else {
flight.descentTrimTimer = 6.0;
metrics.radioLine = 'Descending into warmer valley air below 9,400 ft.';
metrics.calloutText = 'DESCENDING TO WARM AIR';
}
}
if (campaign.totalDecisionsMade >= 3) campaign.unlockedFeats.add('divert_wise');
metrics.calloutTimer = 2.4;
metrics.activeDecision = null;
}
function finalizeSortie(td) {
flight.landed = true;
const landingPts = td.grade === 'GREASER' ? 6000 : td.grade === 'SMOOTH' ? 4200 : td.grade === 'FIRM' ? 2800 : 1200;
metrics.landingBonus += Math.round(landingPts * flight.mods.scoreMult);
if (sortie.type === 'medevac') {
if (td.sinkFpm <= 280) {
metrics.landingBonus += 2500;
campaign.unlockedFeats.add('medevac_pro');
} else {
metrics.landingBonus = Math.max(0, metrics.landingBonus - 1500);
campaign.incidentLog.push(`MEDEVAC HARD: ${td.sinkFpm} fpm > 280 limit`);
}
}
reconcileSortieScore(metrics);
const grade = gradeForScore(metrics.sortieScore);
campaign.totalScore += metrics.sortieScore;
campaign.bestScore = Math.max(campaign.bestScore, campaign.totalScore);
campaign.rescuedCount += 1;
campaign.damageCarry = { ...flight.damage };
campaign.fuelCarryPct = Math.max(0.18, flight.fuelKg / flight.maxFuelKg);
if (td.grade === 'GREASER') campaign.unlockedFeats.add('greaser');
if (Math.abs(td.offClM) <= 2.0) campaign.unlockedFeats.add('centerline');
if (flight.maxMslFtReached >= 11000) campaign.unlockedFeats.add('thin_air');
if (flight.carbIceCleared) campaign.unlockedFeats.add('ice_breaker');
if (campaign.sortieResults.length === 0) campaign.unlockedFeats.add('first_touch');
if (metrics.bestTierIndex >= 3) campaign.unlockedFeats.add('on_rails');
if (flight.fuelKg / flight.maxFuelKg < 0.15) campaign.unlockedFeats.add('bingo_safe');
if (campaign.totalCleanTurns >= 10) campaign.unlockedFeats.add('full_pack');
if (flight.maxWindSeenKt >= 30) campaign.unlockedFeats.add('gust_rider');
if (flight.damageTakenTotal === 0) campaign.unlockedFeats.add('clean_bird');
if (sortie.type === 'glide') campaign.unlockedFeats.add('dead_stick');
if (sector.id === 'sera' && metrics.ringsOnSpeed >= Math.ceil(rings.length * 0.7)) campaign.unlockedFeats.add('low_scud');
if (Math.abs(flight.crosswindKt) >= 12) campaign.unlockedFeats.add('crab_master');
campaign.sortieResults.push({
id: sortie.id,
code: sortie.code,
name: sortie.name,
score: metrics.sortieScore,
grade,
timeSec: flight.sortieTimeSec,
touchdown: td,
damageTaken: flight.damageTakenTotal,
});
if (campaign.sortieResults.length >= 4) campaign.unlockedFeats.add('half_campaign');
if (campaign.sortieResults.length >= 8) campaign.unlockedFeats.add('all_sorties');
if (evaluateSeasonGrade(campaign) === 'S') campaign.unlockedFeats.add('gold_season');
campaign.outcome = campaign.sortieResults.length >= 8 ? 'victory' : 'sortie_clear';
turnaroundPicked = false;
campaign.incidentLog.push(`${sortie.name}: ${td.grade} at ${td.sinkFpm} fpm · gear ${Math.round(flight.damage.gear)}%`);
campaign.recorderEvents.push({ t: flight.sortieTimeSec, label: td.grade, kind: 'good' });
screenMode = 'debrief';
ui.mountDebrief(getRenderState());
}
function getRenderState() {
return {
flight,
sortie,
sector,
airframe,
campaign,
metrics,
rings,
drops,
viewMode,
paused,
turnaroundPicked,
muted: audio.muted,
};
}
const ui = new HudUI(hudRoot, {
onToggleView: () => {
viewMode = viewMode === 'chase' ? 'cockpit' : 'chase';
if (screenMode === 'flight') ui.mountFlight(viewMode);
},
onOpenRamp: () => {
screenMode = 'ramp';
ui.mountRamp(getRenderState(), world);
},
onToggleMute: () => {
audio.unlock();
audio.toggleMute();
},
onDecision: (choice) => resolveDecision(choice),
onSelectAirframe: (idx) => {
campaign.airframeIndex = idx;
airframe = AIRFRAMES[idx];
world.setAirframe(airframe);
flight = createFlightState(airframe, sortie, sector, campaign.installedRefits, campaign.damageCarry, campaign.fuelCarryPct);
ui.mountRamp(getRenderState(), world);
},
onTurnaround: (opt) => {
if (turnaroundPicked) return;
turnaroundPicked = true;
campaign.stormRemainingSec = Math.max(60, campaign.stormRemainingSec - opt.costMin * 60);
if (opt.kind === 'refuel') {
campaign.fuelCarryPct = 0.96;
} else if (opt.kind === 'repair' && opt.partKey) {
if (!campaign.damageCarry) campaign.damageCarry = { ...flight.damage };
campaign.damageCarry[opt.partKey] = 94;
} else if (opt.kind === 'refit' && opt.refit) {
if (!campaign.installedRefits.includes(opt.refit.id)) {
campaign.installedRefits.push(opt.refit.id);
if (campaign.installedRefits.length >= 3) campaign.unlockedFeats.add('refit_nerd');
}
}
flight = createFlightState(airframe, sortie, sector, campaign.installedRefits, campaign.damageCarry, campaign.fuelCarryPct);
ui.mountRamp(getRenderState(), world);
},
onLaunch: () => {
const nextIdx = Math.min(SORTIES.length - 1, campaign.sortieResults.length);
screenMode = 'flight';
loadSortie(nextIdx);
ui.mountFlight(viewMode);
},
onReplay: (sameSeed) => {
campaign = createCampaign(sameSeed ? campaign.seed : campaign.seed + 7);
screenMode = 'flight';
viewMode = 'chase';
loadSortie(0);
ui.mountFlight(viewMode);
},
});
function populateDemoFlightRecorder(targetCampaign) {
targetCampaign.recorderSamples = [];
targetCampaign.recorderEvents = [
{ t: 18, label: 'GUST +14', kind: 'bad' },
{ t: 46, label: 'R4', kind: 'neutral' },
{ t: 74, label: 'ICE CLR', kind: 'good' },
{ t: 108, label: 'BINGO', kind: 'bad' },
{ t: 142, label: 'R8', kind: 'neutral' },
{ t: 168, label: 'GREASER', kind: 'good' },
];
for (let t = 0; t <= 172; t += 4) {
const p = t / 172;
const altFt = 10480 - p * 1240 + Math.sin(t * 0.09) * 110 - (p > 0.7 ? (p - 0.7) * 280 : 0);
const speedKt = 98 - p * 40 + Math.cos(t * 0.12) * 5;
targetCampaign.recorderSamples.push({ t, altFt: Math.max(9154, altFt), speedKt, fuelKg: Math.max(24, 180 - t * 0.88) });
}
}
function applyScenario(shot, stress) {
loadSortie(0);const af=getAirfieldForSector(sector.id),thrZ=af.centerZ+af.lengthM*0.5;
if(shot==='cover'){
campaign=createCampaign(108);campaign.sortieIndex=7;campaign.stormRemainingSec=287;
campaign.installedRefits=['lean_mix','carb_shield','vortex_gen'];
campaign.sortieResults=SORTIES.slice(0,7).map((s,i)=>{const sc=16400+i*1950;return{id:s.id,code:s.code,name:s.name,score:sc,grade:gradeForScore(sc),timeSec:145+i*8,touchdown:null,damageTaken:6};});
campaign.totalScore=campaign.sortieResults.reduce((a,r)=>a+r.score,0);campaign.rescuedCount=7;campaign.totalRingsCleared=42;campaign.totalCleanTurns=28;
campaign.damageCarry={engine:74,leftFlap:58,rightFlap:96,leftAileron:92,gear:88,airframe:89};campaign.fuelCarryPct=0.16;
loadSortie(7);Object.assign(flight,{x:af.centerX+8,y:af.baseY+58,z:thrZ+335,pitchRad:-0.055,rollRad:-0.14,visualYaw:0.03,speedKt:88,speedMs:88/1.94384,throttle:0.42,flaps:2,gearDown:true,carbHeat:true,icingPct:22,vsFpm:-265,fuelKg:39});
syncDerivedFlightMetrics(flight,airframe,sector,sortie);
rings.forEach((r,idx)=>{if(idx<rings.length-2)r.cleared=true;else if(idx===rings.length-2)Object.assign(r,{x:af.centerX+2,y:af.baseY+34,z:thrZ+170});else Object.assign(r,{x:af.centerX,y:af.baseY+18,z:thrZ+80});});
world.buildSector(sector,rings,drops);awardClearedRings(rings.length-2,true);
metrics.calloutText='ON RAILS! x8';metrics.calloutSub=`+${Math.round(8500*flight.mods.scoreMult).toLocaleString('en-US')} ON SPEED · ${Math.abs(Math.round((flight.rollRad*180)/Math.PI))}° BANK`;metrics.calloutTimer=4;
metrics.radioSpeaker='tenzin';metrics.radioLine='Flare path lit on 27, wind 310 at 19 gusting 34. Bring Seven home.';
metrics.activeDecision={kind:'bingo',title:'BINGO FUEL · 39 KG LEFT',desc:'46 kg req for alternate strip — Khangri 27 in sight.',opt1:'STRAIGHT IN (land now w/ reserve)',opt2:'PRESS ON (+1,200 pts, tight fuel)'};
screenMode='flight';viewMode='chase';world.renderFrame(flight,airframe,sector,viewMode,0.72,0.016,true);ui.mountFlight(viewMode);ui.updateFlight(getRenderState(),world);
}else if(shot==='cockpit'){
campaign=createCampaign(204);campaign.sortieIndex=2;campaign.stormRemainingSec=1458;
campaign.sortieResults=SORTIES.slice(0,2).map((s,i)=>{const sc=14200+i*2400;return{id:s.id,code:s.code,name:s.name,score:sc,grade:gradeForScore(sc),timeSec:158,touchdown:null,damageTaken:10};});
campaign.totalScore=campaign.sortieResults.reduce((a,r)=>a+r.score,0);
campaign.damageCarry={engine:82,leftFlap:92,rightFlap:96,leftAileron:94,gear:90,airframe:91};campaign.fuelCarryPct=0.44;
loadSortie(2);const sAf=getAirfieldForSector(sector.id),sThrZ=sAf.centerZ+sAf.lengthM*0.5;
Object.assign(flight,{x:sAf.centerX-3,y:sAf.baseY+16.5,z:sThrZ+225,pitchRad:-0.05,rollRad:0.03,visualYaw:-0.02,speedKt:74,throttle:0.38,flaps:2,gearDown:true,carbHeat:false,icingPct:34,vsFpm:-340});
syncDerivedFlightMetrics(flight,airframe,sector,sortie);
rings.forEach((r,idx)=>{r.cleared=idx<rings.length-1;});Object.assign(rings[rings.length-1],{x:sAf.centerX,y:sAf.baseY+12,z:sThrZ+95});
world.buildSector(sector,rings,drops);awardClearedRings(rings.length-1,true);
metrics.calloutText='FINAL APPROACH';metrics.calloutSub=`SERA RWY 09 · ON GLIDESLOPE · ${Math.round(flight.crosswindKt)} KT XWIND`;metrics.calloutTimer=4;
metrics.radioSpeaker='lhamo';metrics.radioLine='Snow squall over Sera 09. Flaps-2, enable carb heat [H], flare gentle.';
metrics.activeDecision={kind:'icing',title:'CARB ICING · 34%',desc:'Temp -8°C in Sera cloud deck — RPM sagging.',opt1:'CARB HEAT ON (-12% pwr)',opt2:'DESCEND (warmer valley air)'};
screenMode='flight';viewMode='cockpit';world.renderFrame(flight,airframe,sector,viewMode,0.55,0.016,true);ui.mountFlight(viewMode);ui.updateFlight(getRenderState(),world);
}else if(shot==='ramp'){
campaign=createCampaign(108);campaign.sortieIndex=4;campaign.stormRemainingSec=1900;campaign.installedRefits=['lean_mix','vortex_gen'];
campaign.sortieResults=SORTIES.slice(0,4).map((s,i)=>{const sc=15800+i*2100;return{id:s.id,code:s.code,name:s.name,score:sc,grade:gradeForScore(sc),timeSec:152,touchdown:null,damageTaken:12};});
campaign.totalScore=campaign.sortieResults.reduce((a,r)=>a+r.score,0);
campaign.damageCarry={engine:64,leftFlap:48,rightFlap:92,leftAileron:88,gear:72,airframe:84};campaign.fuelCarryPct=0.28;
loadSortie(4);syncDerivedFlightMetrics(flight,airframe,sector,sortie);
screenMode='ramp';world.orbitAngle=-1.96;world.renderFrame(flight,airframe,sector,'ramp',0.42,0.016,true);ui.mountRamp(getRenderState(),world);
}else if(shot==='debrief'){
campaign=createCampaign(108);campaign.outcome='victory';campaign.stormRemainingSec=224;campaign.installedRefits=['lean_mix','vortex_gen','carbon_prop','tundra_bush'];
campaign.sortieResults=SORTIES.map((s,i)=>{const sc=18200+i*1650;return{id:s.id,code:s.code,name:s.name,score:sc,grade:gradeForScore(sc),timeSec:148+i*6,touchdown:null,damageTaken:i===2?18:4};});
campaign.totalScore=campaign.sortieResults.reduce((a,r)=>a+r.score,0);campaign.bestScore=campaign.totalScore;
campaign.rescuedCount=8;campaign.totalRingsCleared=54;campaign.totalCleanTurns=35;campaign.totalDecisionsMade=6;
['first_touch','greaser','on_rails','centerline','thin_air','ice_breaker','full_pack','clean_bird','drop_zone','half_campaign','all_sorties','refit_nerd','gold_season'].forEach((id)=>campaign.unlockedFeats.add(id));
campaign.incidentLog=[`MEDEVAC AT SERA 09: FIRM 340 fpm, gear 100% -> ${100-Math.round(7*0.7)}% · LAST WHITEOUT: GREASER 164 fpm`];
populateDemoFlightRecorder(campaign);loadSortie(7);flight.fuelKg=36;flight.damageTakenTotal=campaign.sortieResults.reduce((a,r)=>a+r.damageTaken,0);
flight.touchdown={grade:'GREASER',sinkFpm:164,speedKt:56,offClM:1.2,distPastThrM:88,crabDeg:3,rwyNum:'27'};
screenMode='debrief';world.renderFrame(flight,airframe,sector,'chase',0.5,0.016,true);ui.mountDebrief(getRenderState());
}
if(stress==='extreme'){
campaign.sortieResults=SORTIES.map((s)=>({...s,score:1249999,grade:'S',timeSec:999,touchdown:null,damageTaken:100}));
campaign.totalScore=campaign.sortieResults.reduce((a,r)=>a+r.score,0);campaign.bestScore=campaign.totalScore;
flight.damage={engine:12,leftFlap:14,rightFlap:12,leftAileron:12,gear:12,airframe:12};flight.damageTakenTotal=100;
if(screenMode==='flight')ui.updateFlight(getRenderState(),world);else if(screenMode==='debrief')ui.mountDebrief(getRenderState());else ui.mountRamp(getRenderState(),world);
}else if(stress==='zero'){
campaign=createCampaign(1);campaign.outcome='zero';loadSortie(0);flight.fuelKg=0;flight.speedKt=0;flight.damageTakenTotal=0;screenMode='debrief';ui.mountDebrief(getRenderState());
}
}
window.addEventListener('keydown', (e) => {
audio.unlock();
const k = e.key.toLowerCase();
keys.add(k);
if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
if (k === 'm') { audio.toggleMute(); return; }
if (k === 'c' && screenMode === 'flight') {
viewMode = viewMode === 'chase' ? 'cockpit' : 'chase';
ui.mountFlight(viewMode);
return;
}
if (k === 'p' && screenMode === 'flight') { paused = !paused; return; }
if (k === 'v' && screenMode === 'flight') flight.flaps = (flight.flaps + 1) % 3;
if (k === 'g' && screenMode === 'flight') flight.gearDown = !flight.gearDown;
if (k === 'h' && screenMode === 'flight') flight.carbHeat = !flight.carbHeat;
if (k === ' ' && screenMode === 'flight') {
triggerDrop(flight, drops, metrics, campaign, (ev) => audio.playEvent(ev));
}
if (k === '1' && screenMode === 'flight') resolveDecision(1);
if (k === '2' && screenMode === 'flight') resolveDecision(2);
if (k === 'enter' && screenMode === 'ramp') {
screenMode = 'flight';
loadSortie(Math.min(SORTIES.length - 1, campaign.sortieResults.length));
ui.mountFlight(viewMode);
}
if (k === 'r' && screenMode === 'debrief') {
campaign = createCampaign(campaign.seed + 7);
screenMode = 'flight';
loadSortie(0);
ui.mountFlight(viewMode);
}
if (k === 's' && screenMode === 'debrief') {
campaign = createCampaign(campaign.seed);
screenMode = 'flight';
loadSortie(0);
ui.mountFlight(viewMode);
}
if (k === 'escape' && screenMode === 'debrief') {
screenMode = 'ramp';
ui.mountRamp(getRenderState(), world);
}
});
window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
window.addEventListener('wheel', (e) => {
if (screenMode !== 'flight' || !flight) return;
flight.throttle = Math.max(0, Math.min(1, flight.throttle - Math.sign(e.deltaY) * 0.05));
});
function readFlightInput() {
return {
pitch: (keys.has('w') || keys.has('arrowup') ? 1 : 0) - (keys.has('s') || keys.has('arrowdown') ? 1 : 0),
roll: (keys.has('a') || keys.has('arrowleft') ? 1 : 0) - (keys.has('d') || keys.has('arrowright') ? 1 : 0),
yaw: (keys.has('q') ? 1 : 0) - (keys.has('e') ? 1 : 0),
throttleDelta: (keys.has('r') || keys.has('shift') ? 1 : 0) - (keys.has('f') || keys.has('control') ? 1 : 0),
brakes: keys.has('b'),
};
}
let lastTime = performance.now();
function loop(now) {
const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
lastTime = now;
if (screenMode === 'flight' && !paused && !shotParam) {
campaign.stormRemainingSec = Math.max(0, campaign.stormRemainingSec - dt);
const input = readFlightInput();
const ev = stepFlightPhysics(flight, input, airframe, sortie, sector, dt);
checkRingPass(flight, rings, metrics, campaign, (k) => audio.playEvent(k));
if (metrics.calloutTimer > 0) metrics.calloutTimer = Math.max(0, metrics.calloutTimer - dt);
if (!metrics.activeDecision && metrics.decisionResolvedCount < 1 && flight.icingPct > 24) {
metrics.activeDecision = {
kind: 'icing',
title: `CARB ICING · ${Math.round(flight.icingPct)}%`,
desc: 'Sub-zero cloud deck — engine power sagging.',
opt1: 'CARB HEAT ON (-12% pwr)',
opt2: 'DESCEND (warmer valley air)',
};
} else if (!metrics.activeDecision && metrics.decisionResolvedCount < 2 && flight.fuelKg / flight.maxFuelKg < 0.22) {
metrics.activeDecision = {
kind: 'bingo',
title: 'BINGO FUEL ALERT',
desc: 'Reserve marginal — choose approach.',
opt1: 'STRAIGHT IN (land now)',
opt2: 'PRESS ON (+1,200 pts)',
};
}
if (Math.abs(flight.rollRad) > 0.22 && Math.abs(flight.slipDeg) < 4) {
metrics.turnBonus += Math.round(dt * 18);
metrics.cleanTurnAccum += dt;
if (metrics.cleanTurnAccum >= 2.0) {
metrics.cleanTurnAccum = 0;
metrics.cleanTurns += 1;
campaign.totalCleanTurns += 1;
}
reconcileSortieScore(metrics);
}
if (campaign.stormRemainingSec <= 0) {
campaign.outcome = 'whiteout';
campaign.incidentLog.push('Whiteout front sealed the mountain pass before touchdown.');
screenMode = 'debrief';
ui.mountDebrief(getRenderState());
return;
}
if (flight.sortieTimeSec - metrics.lastSampleSec >= 0.5) {
metrics.lastSampleSec = flight.sortieTimeSec;
campaign.recorderSamples.push({
t: flight.sortieTimeSec,
altFt: flight.mslFt,
speedKt: flight.speedKt,
fuelKg: flight.fuelKg,
});
}
if (ev?.kind === 'touchdown') {
audio.playEvent('touchdown');
finalizeSortie(ev.touchdown);
} else if (ev?.kind === 'crash' || ev?.kind === 'dry_tanks') {
if (ev.kind === 'crash') applySystemDamage(flight, 'airframe', 40);
campaign.outcome = ev.kind;
campaign.incidentLog.push(ev.reason);
campaign.recorderEvents.push({ t: flight.sortieTimeSec, label: ev.kind === 'crash' ? 'CRASH' : 'DRY', kind: 'bad' });
screenMode = 'debrief';
ui.mountDebrief(getRenderState());
}
audio.updateFlight(flight.throttle, flight.speedKt, true);
world.renderFrame(flight, airframe, sector, viewMode, 1 - campaign.stormRemainingSec / (64 * 60), dt);
ui.updateFlight(getRenderState(), world);
} else {
audio.updateFlight(0, 0, false);
if (screenMode === 'ramp') {
world.renderFrame(flight, airframe, sector, 'ramp', 0.42, shotParam ? 0 : dt, Boolean(shotParam));
ui.updateRampPins(getRenderState(), world);
} else if (screenMode === 'flight' && shotParam) {
world.renderFrame(flight, airframe, sector, viewMode, shotParam === 'cover' ? 0.72 : 0.55, 0, true);
}
}
requestAnimationFrame(loop);
}
if (shotParam || stressParam) {
applyScenario(shotParam || 'cover', stressParam);
} else {
loadSortie(0);
ui.mountFlight(viewMode);
}
window.__crestlineDebug = {
getState: () => ({
screenMode,
viewMode,
sortieCount: SORTIES.length,
airframeCount: AIRFRAMES.length,
refitCount: REFITS.length,
featCount: 20,
sectorCount: Object.keys(SECTORS).length,
totalScore: campaign.totalScore,
sortieSum: campaign.sortieResults.reduce((a, r) => a + r.score, 0),
activeSortieSum: metrics.ringPoints + metrics.speedGateBonus + metrics.turnBonus + metrics.dropPoints + metrics.landingBonus,
activeSortieScore: metrics.sortieScore,
fuelKg: Math.round(flight.fuelKg),
maxFuelKg: flight.maxFuelKg,
}),
setView: (v) => { viewMode = v; ui.mountFlight(viewMode); },
};
window.__crestlineReady = true;
requestAnimationFrame(loop);
