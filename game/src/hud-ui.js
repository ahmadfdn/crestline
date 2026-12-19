import { AIRFRAMES, CREW, FEATS, REFITS, SORTIES } from './config.js';
import {
drawAirspeedGauge,
drawAltimeterGauge,
drawAttitudeGauge,
drawFlightRecorderChart,
drawHeadingGauge,
drawMiniChart,
drawTouchdownPlan,
drawTurnCoordGauge,
drawVsiGauge,
renderAirframeSvg,
renderAirframeThumbSvg,
renderCrewPortraitSvg,
renderFeatIconSvg,
} from './instruments.js';
import { compassLabel, fmtClock, fmtInt, fmtPad3, metersToNm } from './math.js';
import { getAirframeOverallPct } from './flight-model.js';
import { buildTurnaroundOptions, DISCIPLINE_TIERS, evaluateSeasonGrade, getDisciplineTier } from './mission.js';
import { getAirfieldForSector } from './terrain.js';
function svgCheck() {
return `<svg width="9" height="9" viewBox="0 0 12 12"><path d="M2 6.5l2.5 2.5L10 3" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>`;
}
function svgMute(muted) {
if (muted) {
return `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M22 9l-6 6M16 9l6 6"/></svg>`;
}
return `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 010 7"/></svg>`;
}
export class HudUI {
constructor(root, handlers) {
this.root = root;
this.handlers = handlers;
this.lastMode = null;
this.els = {};
}
mountFlight(viewMode) {
this.lastMode = viewMode;
const isCockpit = viewMode === 'cockpit';
const gaugeSize = isCockpit ? 112 : 84;
this.root.innerHTML = `
<header class="top-bar">
<div class="brand-block">
<div class="brand-title">CRESTLINE</div>
<div class="brand-sub" id="hud-sortie-sub">SORTIE 1/8 · CHECK RIDE</div>
</div>
<div class="storm-center">
<div class="storm-meta">
<div class="storm-label-row">
<span>WHITEOUT FRONT</span>
<span id="hud-storm-state">STORM BUILDING</span>
</div>
<div class="storm-bar"><div class="storm-bar-fill" id="hud-storm-fill" style="width:65%"></div></div>
<div class="premise-line">WIN: land all 8 sorties · LOSE: airframe 0%, dry tanks, or whiteout</div>
</div>
<div class="storm-clock" id="hud-storm-clock">48:00</div>
</div>
<div class="top-right">
<div class="stat-pill"><small>DELIVERED</small><strong id="hud-delivered">0/8</strong></div>
<div class="stat-pill"><small>SCORE</small><strong id="hud-score">0</strong></div>
<button class="btn-chip" id="btn-cam">${isCockpit ? 'COCKPIT [C]' : 'CHASE [C]'}</button>
<button class="btn-chip" id="btn-ramp" title="Hangar Ramp">RAMP</button>
<button class="btn-chip" id="btn-mute" aria-label="Toggle mute">${svgMute(false)}</button>
</div>
</header>
${isCockpit ? `
<div class="cockpit-top card-dark">
<div class="ck-stat"><small>ALTITUDE</small><strong id="ck-alt">0 FT</strong></div>
<div class="ck-stat"><small>SPEED</small><strong id="ck-spd">0 KT</strong></div>
<div class="ck-stat"><small>HEADING</small><strong id="ck-hdg">270° W</strong></div>
<div class="ck-stat"><small>DENS ALT</small><strong id="ck-dalt">0 FT</strong></div>
</div>` : `
<div class="center-top">
<div class="discipline-strip" id="hud-disc-strip"></div>
<div class="heading-tape card-dark" id="hud-hdg-tape">HEADING 270° W</div>
</div>
<div class="tape-side tape-left card-dark"><small>SPEED</small><strong id="hud-spd-val">0</strong><span id="hud-spd-sub">KT · ON SPD</span></div>
<div class="tape-side tape-right card-dark"><small>ALTITUDE</small><strong id="hud-alt-val">0</strong><span id="hud-alt-sub">FT · VS 0</span></div>
<div class="proj-tag" id="tag-rwy" style="display:none"></div>
<div class="proj-tag" id="tag-ring" style="display:none"></div>`}
<aside class="col-left ${isCockpit ? 'cockpit-side' : ''}">
<section class="card-cream stage-card">
<div class="stage-tag" id="hud-stage-tag">SECTOR · KHANGRI</div>
<div class="stage-title" id="hud-stage-title">CHECK RIDE</div>
<div class="goal-list" id="hud-goals"></div>
</section>
${!isCockpit ? `
<section class="card-cream chart-card">
<canvas id="cv-chart" width="118" height="118"></canvas>
<div class="chart-footer"><span>CHART</span><span id="hud-dist-nm">0.6 NM</span></div>
</section>` : `
<section class="card-cream stage-card">
<div class="stage-tag">LANDING CHECKLIST</div>
<div class="goal-list" id="ck-list"></div>
</section>`}
<section class="card-cream radio-card">
<div id="hud-radio-portrait"></div>
<div class="radio-text">
<small id="hud-radio-who">TENZIN · TOWER</small>
<p id="hud-radio-line"></p>
</div>
</section>
</aside>
<aside class="col-right ${isCockpit ? 'cockpit-side' : ''}">
<section class="card-cream dmg-card">
<div class="card-head"><span>AIRFRAME</span><span id="hud-frame-pct">100%</span></div>
<div class="dmg-svg-wrap" id="hud-airframe-svg"></div>
<div class="dmg-notes" id="hud-dmg-notes"></div>
</section>
<section class="card-cream fuel-card">
<div class="card-head"><span>FUEL & THIN AIR</span><span class="fuel-big" id="hud-fuel-pct">85%</span></div>
<div class="fuel-bar"><div class="fuel-bar-fill" id="hud-fuel-fill" style="width:85%"></div></div>
<div class="fuel-sub" id="hud-fuel-sub"></div>
</section>
<section class="card-dark decision-card" id="hud-decision" style="display:none"></section>
<section class="card-cream refits-strip" id="hud-refits-strip"></section>
</aside>
<div class="callout-banner ${isCockpit ? 'cockpit-callout' : ''}" id="hud-callout" style="display:none">
<div class="callout-main" id="hud-callout-main"></div>
<div class="callout-sub" id="hud-callout-sub"></div>
</div>
<footer class="${isCockpit ? 'cockpit-panel' : 'bottom-console'}">
<div class="${isCockpit ? 'cockpit-gauges' : 'console-main'}">
${!isCockpit ? `<div class="console-id"><strong id="hud-ac-code">CL-07</strong><span id="hud-ac-name">KESTREL ST-4</span><div id="hud-ac-mini"></div></div>` : ''}
<div class="six-pack">
<div class="gauge-slot"><canvas id="cv-asi" width="${gaugeSize}" height="${gaugeSize}"></canvas><span>AIRSPEED</span></div>
<div class="gauge-slot"><canvas id="cv-att" width="${gaugeSize}" height="${gaugeSize}"></canvas><span>ATTITUDE</span></div>
<div class="gauge-slot"><canvas id="cv-alt" width="${gaugeSize}" height="${gaugeSize}"></canvas><span>ALTIMETER</span></div>
<div class="gauge-slot"><canvas id="cv-trn" width="${gaugeSize}" height="${gaugeSize}"></canvas><span>TURN</span></div>
<div class="gauge-slot"><canvas id="cv-hdg" width="${gaugeSize}" height="${gaugeSize}"></canvas><span>HEADING</span></div>
<div class="gauge-slot"><canvas id="cv-vsi" width="${gaugeSize}" height="${gaugeSize}"></canvas><span>VERT SPD</span></div>
</div>
<div class="annunciators" id="hud-anns"></div>
<div class="throttle-box">
<div class="lever-row"><span>THROTTLE</span><span id="hud-thr-pct">62%</span></div>
<div class="lever-track"><div class="lever-fill-thr" id="hud-thr-fill" style="width:62%"></div></div>
<div class="lever-row"><span>CARB ICE</span><span id="hud-ice-pct">0%</span></div>
<div class="lever-track"><div class="lever-fill-carb" id="hud-ice-fill" style="width:0%"></div></div>
</div>
</div>
<div class="key-strip"><span><span class="keycap">W/S</span>PITCH</span><span><span class="keycap">A/D</span>ROLL</span><span><span class="keycap">Q/E</span>RUDDER</span><span><span class="keycap">R/F</span>THROTTLE</span><span><span class="keycap">V</span>FLAPS</span><span><span class="keycap">G</span>GEAR</span><span><span class="keycap">H</span>CARB HEAT</span><span><span class="keycap">SPACE</span>DROP</span><span><span class="keycap">1/2</span>DECIDE</span><span><span class="keycap">C</span>VIEW</span><span><span class="keycap">M</span>MUTE</span></div>
</footer>
`;
this.root.querySelector('#btn-cam')?.addEventListener('click', () => this.handlers.onToggleView());
this.root.querySelector('#btn-ramp')?.addEventListener('click', () => this.handlers.onOpenRamp());
this.root.querySelector('#btn-mute')?.addEventListener('click', () => this.handlers.onToggleMute());
}
updateFlight(state, worldScene) {
const { flight, sortie, sector, airframe, campaign, metrics, rings, drops, viewMode, paused } = state;
if (this.lastMode !== viewMode) this.mountFlight(viewMode);
const stormRatio = Math.max(0, Math.min(1, 1 - campaign.stormRemainingSec / (64 * 60)));
const af = getAirfieldForSector(sector.id);
const thrZ = af.centerZ + af.lengthM * 0.5;
const distNm = metersToNm(Math.max(0, flight.z - thrZ));
this.setText('hud-sortie-sub', `SORTIE ${sortie.id}/8 · ${sortie.name}`);
this.setText('hud-storm-clock', fmtClock(campaign.stormRemainingSec));
this.setText('hud-storm-state', campaign.stormRemainingSec < 900 ? 'WHITEOUT IMMINENT' : campaign.stormRemainingSec < 2100 ? 'SQUALL CLOSING' : 'STORM BUILDING');
const sFill = document.getElementById('hud-storm-fill');
if (sFill) sFill.style.width = `${Math.round(stormRatio * 100)}%`;
this.setText('hud-delivered', `${campaign.sortieResults.length}/8`);
this.setText('hud-score', fmtInt(campaign.totalScore + metrics.sortieScore));
const muteBtn = document.getElementById('btn-mute');
if (muteBtn) muteBtn.innerHTML = svgMute(state.muted);
const hdgStr = `${fmtPad3(flight.headingDeg)}° ${compassLabel(flight.headingDeg)}`;
if (viewMode === 'cockpit') {
this.setText('ck-alt', `${fmtInt(flight.mslFt)} FT`);
this.setText('ck-spd', `${Math.round(flight.speedKt)} KT`);
this.setText('ck-hdg', hdgStr);
this.setText('ck-dalt', `${fmtInt(flight.densityAltFt)} FT`);
} else {
const tier = getDisciplineTier(metrics.disciplineStreak);
const strip = document.getElementById('hud-disc-strip');
if (strip) {
strip.innerHTML = DISCIPLINE_TIERS.map(
(t, i) => `<div class="disc-tier ${i === tier ? 'active' : ''}">${t.label} x${t.mult}</div>`,
).join('');
}
this.setText('hud-hdg-tape', `HEADING ${hdgStr}`);
this.setText('hud-spd-val', `${Math.round(flight.speedKt)}`);
const inBand = flight.speedKt >= sortie.speedBand[0] && flight.speedKt <= sortie.speedBand[1];
this.setText('hud-spd-sub', `KT · ${flight.stalling ? 'STALL!' : inBand ? 'ON SPEED' : `GATE ${sortie.speedBand[0]}-${sortie.speedBand[1]}`}`);
this.setText('hud-alt-val', `${fmtInt(flight.mslFt)}`);
this.setText('hud-alt-sub', `FT · VS ${flight.vsFpm >= 0 ? '+' : ''}${Math.round(flight.vsFpm)}`);
const rwyTag = document.getElementById('tag-rwy');
if (rwyTag && worldScene) {
const p = worldScene.projectToScreen({ x: af.centerX, y: af.baseY + 26, z: thrZ });
if (p && p.x > 250 && p.x < 1020 && p.y > 110 && p.y < 520) {
rwyTag.style.display = 'block';
rwyTag.style.left = `${Math.round(Math.min(Math.max(p.x - 132, 322), 770))}px`;
rwyTag.style.top = `${Math.round(Math.max(p.y - 12, 155))}px`;
rwyTag.innerHTML = `<strong>RWY ${af.rwyNum} · ${af.name}</strong>${distNm.toFixed(1)} NM · XWIND ${Math.round(Math.abs(flight.crosswindKt))} KT`;
} else {
rwyTag.style.display = 'none';
}
}
const nextRing = rings.find((r) => !r.cleared);
const ringTag = document.getElementById('tag-ring');
if (ringTag && nextRing && worldScene) {
const p = worldScene.projectToScreen({ x: nextRing.x, y: nextRing.y + 22, z: nextRing.z });
if (p && p.x > 250 && p.x < 1020 && p.y > 110 && p.y < 520) {
ringTag.style.display = 'block';
ringTag.style.left = `${Math.round(Math.min(Math.max(p.x + 86, 480), 960))}px`;
ringTag.style.top = `${Math.round(Math.max(p.y - 14, 155))}px`;
const dM = Math.round(Math.hypot(flight.x - nextRing.x, flight.y - nextRing.y, flight.z - nextRing.z));
ringTag.innerHTML = `<strong>RING ${nextRing.id}/${rings.length}</strong>${sortie.speedBand[0]}-${sortie.speedBand[1]} KT · ${dM} M`;
} else {
ringTag.style.display = 'none';
}
} else if (ringTag) {
ringTag.style.display = 'none';
}
}
this.setText('hud-stage-tag', `${sector.label} · RWY ${af.rwyNum}`);
this.setText('hud-stage-title', sortie.name);
const goalsEl = document.getElementById('hud-goals');
if (goalsEl) {
const doneRings = metrics.ringsCleared >= rings.length;
const doneDrop = sortie.type === 'drop' && metrics.dropsDelivered >= drops.length;
const list = [
{ label: `Thread rings (${metrics.ringsCleared}/${rings.length})`, done: doneRings },
{ label: sortie.type === 'drop' ? `Drop crates (${metrics.dropsDelivered}/${drops.length})` : `Speed gates (${metrics.ringsOnSpeed}/${rings.length})`, done: doneDrop || metrics.ringsOnSpeed >= Math.ceil(rings.length * 0.7) },
{ label: `Land ${af.name} ${af.rwyNum}`, done: flight.landed },
];
goalsEl.innerHTML = list.map((g) => `<div class="goal-item"><span class="goal-box ${g.done ? 'done' : ''}">${g.done ? svgCheck() : ''}</span><span>${g.label}</span></div>`).join('');
}
const ckEl = document.getElementById('ck-list');
if (ckEl) {
const ck = [
{ label: `GEAR ${flight.gearDown || airframe.hasSkis ? 'DOWN' : 'UP'}`, done: flight.gearDown || airframe.hasSkis },
{ label: `FLAPS ${flight.flaps}/2`, done: flight.flaps === 2 },
{ label: `CARB HEAT ${flight.carbHeat ? 'ON' : 'OFF'}`, done: flight.carbHeat || flight.icingPct < 10 },
{ label: `SPD ${Math.round(flight.speedKt)} KT`, done: flight.speedKt <= sortie.speedBand[1] },
];
ckEl.innerHTML = ck.map((g) => `<div class="goal-item"><span class="goal-box ${g.done ? 'done' : ''}">${g.done ? svgCheck() : ''}</span><span>${g.label}</span></div>`).join('');
}
const cvChart = document.getElementById('cv-chart');
if (cvChart) drawMiniChart(cvChart, flight, sector, rings, stormRatio);
this.setText('hud-dist-nm', `${distNm.toFixed(1)} NM`);
const crew = CREW[metrics.radioSpeaker] ?? CREW.tenzin;
const port = document.getElementById('hud-radio-portrait');
if (port) port.innerHTML = renderCrewPortraitSvg(crew);
this.setText('hud-radio-who', `${crew.name} · ${crew.role}`);
this.setText('hud-radio-line', metrics.radioLine);
const overall = getAirframeOverallPct(flight.damage);
this.setText('hud-frame-pct', `${overall}%`);
const afSvg = document.getElementById('hud-airframe-svg');
if (afSvg) afSvg.innerHTML = renderAirframeSvg(flight.damage);
const dmgNotes = document.getElementById('hud-dmg-notes');
if (dmgNotes) {
const notes = [];
if (flight.damage.engine < 85) notes.push(`<div class="dmg-bad">ENGINE ${Math.round(flight.damage.engine)}% · power cap</div>`);
if (flight.damage.leftFlap < 85) notes.push(`<div class="dmg-warn">L FLAP ${Math.round(flight.damage.leftFlap)}% · rolls left</div>`);
if (flight.damage.rightFlap < 85) notes.push(`<div class="dmg-warn">R FLAP ${Math.round(flight.damage.rightFlap)}% · rolls right</div>`);
if (flight.damage.leftAileron < 85) notes.push(`<div class="dmg-warn">L AIL ${Math.round(flight.damage.leftAileron)}% · trim drag</div>`);
if (flight.damage.gear < 85) notes.push(`<div class="dmg-warn">GEAR ${Math.round(flight.damage.gear)}% · soft flare</div>`);
if (flight.damage.airframe < 85) notes.push(`<div class="dmg-bad">FRAME ${Math.round(flight.damage.airframe)}% · stressed</div>`);
if (flight.engineTempC > 185) notes.push(`<div class="dmg-bad">HOT ENG ${Math.round(flight.engineTempC)}°C</div>`);
if (notes.length === 0) notes.push(`<div class="dmg-ok">ALL SYSTEMS NOMINAL</div>`);
dmgNotes.innerHTML = notes.slice(0, 4).join('');
}
const fuelPct = Math.round((flight.fuelKg / flight.maxFuelKg) * 100);
this.setText('hud-fuel-pct', `${fuelPct}%`);
const fFill = document.getElementById('hud-fuel-fill');
if (fFill) {
fFill.style.width = `${fuelPct}%`;
fFill.style.background = fuelPct < 20 ? '#e04a2b' : fuelPct < 45 ? '#f0a435' : '#2fa85a';
}
const fuelSub = document.getElementById('hud-fuel-sub');
if (fuelSub) {
const enduranceMin = Math.round(flight.fuelKg / Math.max(0.4, flight.fuelFlowKgMin));
fuelSub.innerHTML = `${Math.round(flight.fuelKg)} KG · ${enduranceMin} MIN END<br/>DENS ALT ${fmtInt(flight.densityAltFt)} FT<br/>STALL ${Math.round(flight.stallKt)} KT · WT ${fmtInt(flight.totalWeightKg)} KG`;
}
const decEl = document.getElementById('hud-decision');
if (decEl) {
if (metrics.activeDecision) {
const d = metrics.activeDecision;
decEl.style.display = 'block';
decEl.innerHTML = `
<div class="decision-title">${d.title}</div>
<div class="decision-desc">${d.desc}</div>
<button class="decision-btn" data-choice="1"><span class="keycap">1</span>${d.opt1}</button>
<button class="decision-btn" data-choice="2"><span class="keycap">2</span>${d.opt2}</button>
`;
decEl.querySelectorAll('button').forEach((btn) =>
btn.addEventListener('click', () => this.handlers.onDecision(Number(btn.dataset.choice))),
);
} else {
decEl.style.display = 'none';
}
}
const refitsEl = document.getElementById('hud-refits-strip');
if (refitsEl) {
refitsEl.innerHTML = `<span>REFITS</span><span>${campaign.installedRefits.length}/${REFITS.length} ACTIVE</span>`;
}
const co = document.getElementById('hud-callout');
if (co) {
if (metrics.calloutTimer > 0 && metrics.calloutText) {
co.style.display = 'block';
this.setText('hud-callout-main', metrics.calloutText);
this.setText('hud-callout-sub', metrics.calloutSub);
} else {
co.style.display = 'none';
}
}
this.setText('hud-ac-code', airframe.code);
this.setText('hud-ac-name', airframe.name);
this.setText('hud-ac-mini', `${Math.round(flight.speedKt)} KT · ${fmtInt(flight.mslFt)} FT`);
const asi = document.getElementById('cv-asi');
if (asi) drawAirspeedGauge(asi, flight.speedKt, flight.stallKt, sortie.speedBand);
const att = document.getElementById('cv-att');
if (att) drawAttitudeGauge(att, flight.pitchRad, flight.rollRad);
const alt = document.getElementById('cv-alt');
if (alt) drawAltimeterGauge(alt, flight.mslFt);
const trn = document.getElementById('cv-trn');
if (trn) drawTurnCoordGauge(trn, flight.rollRad, flight.slipDeg);
const hdg = document.getElementById('cv-hdg');
if (hdg) drawHeadingGauge(hdg, flight.headingDeg, af.headingDeg);
const vsi = document.getElementById('cv-vsi');
if (vsi) drawVsiGauge(vsi, flight.vsFpm);
const anns = document.getElementById('hud-anns');
if (anns) {
const lights = [
{ lbl: flight.gearDown || airframe.hasSkis ? 'GEAR DN' : 'GEAR UP', cls: flight.gearDown || airframe.hasSkis ? 'on-green' : '' },
{ lbl: `FLAPS ${flight.flaps}`, cls: flight.flaps > 0 ? 'on-amber' : '' },
{ lbl: 'CARB HEAT', cls: flight.carbHeat ? 'on-amber' : '' },
{ lbl: 'ICE WARN', cls: flight.icingPct > 15 ? 'on-red' : '' },
{ lbl: 'LOW FUEL', cls: fuelPct < 20 ? 'on-red' : '' },
{ lbl: 'STALL', cls: flight.stalling ? 'on-red' : '' },
];
anns.innerHTML = lights.map((l) => `<div class="ann ${l.cls}">${l.lbl}</div>`).join('');
}
this.setText('hud-thr-pct', `${Math.round(flight.throttle * 100)}%`);
const tFill = document.getElementById('hud-thr-fill');
if (tFill) tFill.style.width = `${Math.round(flight.throttle * 100)}%`;
this.setText('hud-ice-pct', `${Math.round(flight.icingPct)}%`);
const iFill = document.getElementById('hud-ice-fill');
if (iFill) iFill.style.width = `${Math.round(flight.icingPct)}%`;
}
mountRamp(state, worldScene) {
this.lastMode = 'ramp';
const { campaign, airframe, flight, sortie } = state;
const opts = buildTurnaroundOptions(campaign, airframe, flight.damage);
const mech = CREW.pemba;
const sortieRows = SORTIES.map((s, idx) => {
const res = campaign.sortieResults.find((r) => r.id === s.id);
const isNext = idx === campaign.sortieIndex;
const chipCls = res ? (res.grade === 'S' ? 'done-s' : 'done-a') : '';
return `<div class="sortie-row ${isNext?'next':''}"><span>${s.code}</span><span>${s.name}</span><span class="grade-chip ${chipCls}">${res?res.grade:isNext?'NEXT':'·'}</span></div>`;
}).join('');
const afBtns = AIRFRAMES.map(
(a, idx) => `<button class="af-btn ${idx === campaign.airframeIndex ? 'active' : ''}" data-af="${idx}">${renderAirframeThumbSvg(a)}<span>${a.name}<br/>${a.maxTakeoffKg} KG · ${a.cruiseKt} KT</span></button>`,
).join('');
const armoryHtml = REFITS.map((r,idx) => {
const on = campaign.installedRefits.includes(r.id);
const code = r.id.split('_').map((w)=>w.slice(0,2)).join('').slice(0,3).toUpperCase();
return `<div class="arm-cell ${on?'on':''}" title="${r.name}: ${r.desc}">${renderFeatIconSvg(idx)}${code}</div>`;
}).join('');
const picked = Boolean(state.turnaroundPicked);
const cardsHtml = opts.map((o)=>`<button class="card-cream turn-card" data-turn="${o.kind}" ${picked?'disabled':''}><div><h3><span class="keycap">${o.key}</span>${o.title}</h3><div class="turn-stat">${o.stat}</div><div class="turn-desc">${o.detail}</div></div><div class="turn-cost">${picked?'LOCKED (1 PICK)':`-${o.costMin} MIN OF WHITEOUT`}</div></button>`).join('');
const wtPct = Math.min(100, Math.round((flight.totalWeightKg / airframe.maxTakeoffKg) * 100));
this.root.innerHTML = `
<div class="ramp-screen">
<header class="ramp-header card-dark">
<div>
<div class="ramp-title">TURNAROUND · ${airframe.name}</div>
<div class="premise-line">PICK 1 OF 3 — EVERY MINUTE ON THE RAMP BRINGS THE WHITEOUT CLOSER</div>
</div>
<div class="storm-clock">${fmtClock(campaign.stormRemainingSec)}</div>
</header>
<div class="ramp-mid">
<aside class="ramp-col card-cream">
<div class="card-head"><span>SORTIE BOARD</span><span>${campaign.sortieResults.length}/8</span></div>
${sortieRows}
<div class="radio-card" style="padding:4px 0 0">
${renderCrewPortraitSvg(mech)}
<div class="radio-text"><small>${mech.name} · ${mech.role}</small><p>I can top the tanks or patch the strut, pilot. Not both — the pass closes fast.</p></div>
</div>
</aside>
<aside class="ramp-col card-cream">
<div class="card-head"><span>AIRFRAME</span><span>${getAirframeOverallPct(flight.damage)}%</span></div>
<div class="dmg-svg-wrap">${renderAirframeSvg(flight.damage)}</div>
<div class="dmg-notes">
<div class="${flight.damage.engine < 85 ? 'dmg-bad' : 'dmg-ok'}">ENGINE ${Math.round(flight.damage.engine)}%</div>
<div class="${flight.damage.leftFlap < 85 ? 'dmg-warn' : 'dmg-ok'}">L FLAP ${Math.round(flight.damage.leftFlap)}%</div>
<div class="${flight.damage.gear < 85 ? 'dmg-warn' : 'dmg-ok'}">GEAR ${Math.round(flight.damage.gear)}%</div>
</div>
<div class="fuel-sub" style="margin-top:4px">
<strong>WT ${fmtInt(flight.totalWeightKg)} / ${fmtInt(airframe.maxTakeoffKg)} KG</strong>
<div class="fuel-bar"><div class="fuel-bar-fill" style="width:${wtPct}%;background:${wtPct > 88 ? '#e04a2b' : '#248a9c'}"></div></div>
DENS STALL ${Math.round(flight.stallKt)} KT · REFITS ${campaign.installedRefits.length}/${REFITS.length}
<div class="armory-strip">${armoryHtml}</div>
</div>
<div class="airframe-pills">${afBtns}</div>
<button class="btn-launch" id="btn-launch">LAUNCH ${sortie.code} [ENTER]</button>
</aside>
</div>
<div class="ramp-cards">${cardsHtml}</div>
</div>
<div class="proj-tag hud-interactive" id="pin-eng" style="display:none"></div>
<div class="proj-tag hud-interactive" id="pin-flap" style="display:none"></div>
<div class="proj-tag hud-interactive" id="pin-gear" style="display:none"></div>
`;
this.root.querySelectorAll('[data-turn]').forEach((btn) => {
btn.addEventListener('click', () => {
const chosen = opts.find((o) => o.kind === btn.dataset.turn);
if (chosen) this.handlers.onTurnaround(chosen);
});
});
this.root.querySelectorAll('[data-af]').forEach((btn) => {
btn.addEventListener('click', () => this.handlers.onSelectAirframe(Number(btn.dataset.af)));
});
this.root.querySelector('#btn-launch')?.addEventListener('click', () => this.handlers.onLaunch());
this.updateRampPins(state, worldScene);
}
updateRampPins(state, worldScene) {
if (!worldScene || !worldScene.aircraft) return;
const base = worldScene.aircraft.group.position;
const pins = [
{ id: 'pin-eng', off: [0, 3.8, -3.6], title: `ENGINE ${Math.round(state.flight.damage.engine)}%`, sub: 'POWER CAP' },
{ id: 'pin-flap', off: [-4.6, 3.1, 0.8], title: `L FLAP ${Math.round(state.flight.damage.leftFlap)}%`, sub: 'TRIM CHECK' },
{ id: 'pin-gear', off: [0.4, -3.5, 1.4], title: `GEAR ${Math.round(state.flight.damage.gear)}%`, sub: 'TUNDRA STRUT' },
];
for (const p of pins) {
const el = document.getElementById(p.id);
if (!el) continue;
const sc = worldScene.projectToScreen({ x: base.x + p.off[0], y: base.y + p.off[1], z: base.z + p.off[2] });
if (sc && sc.x > 275 && sc.x < 1005 && sc.y > 95 && sc.y < 540) {
el.style.display = 'block';
el.style.left = `${Math.round(sc.x)}px`;
el.style.top = `${p.id === 'pin-gear' ? Math.max(Math.round(sc.y) + 26, 488) : Math.round(sc.y)}px`;
el.innerHTML = `<strong>${p.title}</strong>${p.sub}`;
} else {
el.style.display = 'none';
}
}
}
mountDebrief(state) {
this.lastMode = 'debrief';
const { campaign, flight } = state;
const grade = evaluateSeasonGrade(campaign);
const td = flight.touchdown || {
grade: 'SMOOTH',
sinkFpm: 164,
speedKt: 58,
offClM: 1.4,
distPastThrM: 92,
crabDeg: 3,
rwyNum: '27',
};
const bestScore = Math.max(campaign.bestScore, campaign.totalScore);
const maxBar = Math.max(10000, ...campaign.sortieResults.map((r) => r.score));
const barsHtml = SORTIES.map((s) => {
const res = campaign.sortieResults.find((r) => r.id === s.id);
const pct = res ? Math.max(10, Math.round((res.score / maxBar) * 44)) : 4;
return `<div class="bar-col">
<div class="bar-fill ${res?.grade === 'S' ? 'top' : ''}" style="height:${pct}px;opacity:${res ? 1 : 0.25}"></div>
<span class="bar-lbl">${s.code}${res ? res.grade : ''}</span>
</div>`;
}).join('');
const featsHtml = FEATS.map((f, idx) => {
const on = campaign.unlockedFeats.has(f.id);
return `<div class="feat-dot ${on ? 'unlocked' : ''}" title="${f.label}: ${f.desc}">${renderFeatIconSvg(idx)}<span>${f.id.replace(/_/g, '').slice(0, 3).toUpperCase()}</span></div>`;
}).join('');
const sumCheck = campaign.sortieResults.reduce((acc, r) => acc + r.score, 0);
const outMap = {
victory: ['EVERYONE HOME', `WHITEOUT CLEARED WITH ${fmtClock(campaign.stormRemainingSec)} LEFT`],
sortie_clear: ['SORTIE COMPLETE', `PROCEED TO RAMP · ${fmtClock(campaign.stormRemainingSec)} LEFT`],
crash: ['AIRCRAFT LOST', 'COUNTERPLAY: keep speed above stall, lower gear & flare <500 fpm'],
whiteout: ['WHITEOUT SEALED PASS', 'COUNTERPLAY: spend fewer ramp minutes to beat the front'],
dry_tanks: ['DRY TANKS', 'COUNTERPLAY: refuel on ramp or lean cruise throttle'],
zero: ['SEASON LOG · NO SORTIES', 'LAUNCH SORTIE 1 FROM RAMP TO RECORD TELEMETRY'],
};
const [dTitle, dTag] = outMap[campaign.outcome] || (campaign.sortieResults.length >= 8 ? outMap.victory : outMap.zero);
const logLine = campaign.incidentLog[campaign.incidentLog.length - 1] ?? (campaign.sortieResults.length ? `CLEAN ARRIVAL · RWY ${td.rwyNum} · ${td.sinkFpm} FPM` : 'No incidents recorded');
this.root.innerHTML = `
<div class="debrief-screen">
<div class="debrief-head">
<div class="debrief-title">${dTitle}</div>
<div class="debrief-sub">${dTag} · ${campaign.sortieResults.length}/8 SORTIES · RECONCILED ${fmtInt(sumCheck)} PTS</div>
</div>
<div class="debrief-grid">
<section class="card-cream debrief-panel">
<div class="rec-heading">FLIGHT RECORDER · WHAT HAPPENED</div>
<canvas id="cv-recorder" width="590" height="260" style="width:100%;height:auto;border:1.5px solid #1b222c;border-radius:6px"></canvas>
<div class="card-head" style="margin-top:2px"><span>TOUCHDOWN PLAN · RWY ${td.rwyNum}</span><span>${td.grade}</span></div>
<canvas id="cv-tdplan" width="590" height="94" style="width:100%;height:auto;border:1.5px solid #1b222c;border-radius:6px"></canvas>
<div class="td-metrics"><div class="td-box"><small>SINK</small><strong>${fmtInt(td.sinkFpm)} FPM</strong></div><div class="td-box"><small>SPEED</small><strong>${Math.round(td.speedKt)} KT</strong></div><div class="td-box"><small>OFF CL</small><strong>${Math.abs(td.offClM).toFixed(1)} M</strong></div><div class="td-box"><small>CRAB</small><strong>${Math.round(td.crabDeg)}°</strong></div></div>
</section>
<section class="card-cream debrief-panel">
<div class="grade-score-row">
<div class="grade-stamp">${grade}</div>
<div>
<div style="font-size:10px;font-weight:800;color:#4f463a">FINAL SEASON SCORE</div>
<div class="score-huge" id="debrief-total">${fmtInt(campaign.totalScore)}</div>
<div style="font-size:10px;font-weight:700;color:#1b6b3a">BEST ${fmtInt(bestScore)} · SEED ${campaign.seed}</div>
</div>
</div>
<div class="kpi-grid"><div class="kpi-tile"><small>SORTIES</small><strong>${campaign.sortieResults.length}/8</strong></div><div class="kpi-tile"><small>DELIVERED</small><strong>${campaign.rescuedCount}/8</strong></div><div class="kpi-tile"><small>RINGS</small><strong>${fmtInt(campaign.totalRingsCleared)}</strong></div><div class="kpi-tile"><small>REFITS</small><strong>${campaign.installedRefits.length}/${REFITS.length}</strong></div><div class="kpi-tile"><small>CLEAN TURNS</small><strong>${fmtInt(campaign.totalCleanTurns)}</strong></div><div class="kpi-tile"><small>FUEL LEFT</small><strong>${Math.round((flight.fuelKg/flight.maxFuelKg)*100)}%</strong></div><div class="kpi-tile"><small>DAMAGE</small><strong>${fmtInt(flight.damageTakenTotal)}%</strong></div><div class="kpi-tile"><small>DECISIONS</small><strong>${fmtInt(campaign.totalDecisionsMade)}</strong></div></div>
<div class="card-head"><span>SCORE BY SORTIE</span><span>VERIFIED ${fmtInt(sumCheck)}</span></div>
<div class="sortie-bars">${barsHtml}</div>
<div class="card-head"><span>FEATS ${campaign.unlockedFeats.size}/${FEATS.length}</span><span>3 SECTORS · 3 AIRFRAMES</span></div>
<div class="feat-grid">${featsHtml}</div>
<div class="ledger-table">
${campaign.sortieResults.map((r) => `<div class="ledger-row"><span>${r.code} ${r.name}</span><span>${r.grade}</span><span>${fmtInt(r.score)}</span></div>`).join('') || '<div class="ledger-row"><span>No completed sorties yet</span><span>—</span><span>0</span></div>'}
</div>
<div class="scope-strip">8 SORTIES · 3 SECTORS · 3 AIRFRAMES · 18 REFITS · 20 FEATS</div>
<div class="incident-line">INCIDENT LOG: ${logLine}</div>
</section>
</div>
<div class="debrief-actions">
<button class="btn-action primary" id="btn-replay">FLY AGAIN [R]</button>
<button class="btn-action" id="btn-seed">SAME SEED [S]</button>
<button class="btn-action" id="btn-hangar">RAMP / HANGAR [ESC]</button>
</div>
</div>
`;
drawFlightRecorderChart(document.getElementById('cv-recorder'), campaign.recorderSamples, campaign.recorderEvents);
drawTouchdownPlan(document.getElementById('cv-tdplan'), td);
this.root.querySelector('#btn-replay')?.addEventListener('click', () => this.handlers.onReplay(false));
this.root.querySelector('#btn-seed')?.addEventListener('click', () => this.handlers.onReplay(true));
this.root.querySelector('#btn-hangar')?.addEventListener('click', () => this.handlers.onOpenRamp());
}
setText(id, val) {
const el = document.getElementById(id);
if (el && el.textContent !== val) el.textContent = val;
}
}
