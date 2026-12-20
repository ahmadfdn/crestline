import{CREW,REFITS,SORTIES,getAirfieldForSector}from'./config.js';
import{getAirframeOverallPct}from'./flight-model.js';
import{DISCIPLINE_TIERS,getDisciplineTier}from'./scoring-chain.js';
import{drawWindshieldFrost}from'./cockpit-frame.js';
import{drawCockpitReticle}from'./hud-reticle.js';
import{drawAirspeedGauge,drawAltimeterGauge,drawAttitudeGauge,drawHeadingGauge,drawTurnCoordGauge,drawVsiGauge}from'./six-pack-gauges.js';
import{drawMiniChart}from'./minimap-chart.js';
import{renderAirframeSvg,renderCrewPortraitSvg,svgCheck,svgMute}from'./svg-illustrations.js';
import{compassLabel,fmtClock,fmtInt,fmtPad3,metersToNm}from'./math.js';
const el=id=>document.getElementById(id),setText=(id,val)=>{const node=el(id);if(node&&node.textContent!==val)node.textContent=val;};
const drawIf=(id,fn,...args)=>{const node=el(id);if(node)fn(node,...args);};
const setHtml=(id,val)=>{const node=el(id);if(node)node.innerHTML=val;},setBar=(id,pct,bg)=>{const node=el(id);if(node){node.style.width=`${pct}%`;if(bg)node.style.background=bg;}};
const TOTAL=SORTIES.length;
const pair=(cls,lbl,id,unit='')=>`<div class="${cls}"><small>${lbl}</small><strong id="${id}"></strong>${unit?`<span>${unit}</span>`:''}</div>`;
const lever=(lbl,pctId,fillId,cls)=>`<div class="lever-row"><span>${lbl}</span><span id="${pctId}">0%</span></div><div class="lever-track"><div class="${cls}" id="${fillId}"></div></div>`;
const goalRow=goal=>`<div class="goal-item"><span class="goal-box ${goal.done?'done':''}">${goal.done?svgCheck():''}</span><span>${goal.label}</span></div>`;
const DMG_SPEC=[['engine','ENG','pwr cap','dmg-bad'],['leftFlap','L FLAP','roll L','dmg-warn'],['rightFlap','R FLAP','roll R','dmg-warn'],['leftAileron','L AIL','drag','dmg-warn'],['gear','GEAR','soft','dmg-warn'],['airframe','FRAME','stress','dmg-bad']];
const KEYS=[['W/S','PITCH'],['A/D','ROLL'],['Q/E','RUD'],['R/F','THR'],['V','FLAP'],['G','GEAR'],['H','HEAT'],['SPC','DROP'],['1/2','CALL'],['C','CAM'],['M','MUTE']];
const GAUGES=[['asi','AIRSPEED'],['att','ATTITUDE'],['alt','ALTIMETER'],['trn','TURN'],['hdg','HEADING'],['vsi','VERT SPD']];
export function mountFlightHud(root,viewMode,handlers){
const isCk=viewMode==='cockpit',sz=isCk?92:60,sideCls=isCk?'cockpit-side':'';
const gauges=GAUGES.map(([id,lbl])=>`<div class="gauge-slot"><canvas id="cv-${id}" width="${sz}" height="${sz}"></canvas><span>${lbl}</span></div>`).join('');
const keys=KEYS.map(([key,lbl])=>`<span><span class="keycap">${key}</span>${lbl}</span>`).join('');
const overlays=isCk?'<canvas id="cv-frost" width="1280" height="720" aria-hidden="true"></canvas><canvas id="cv-reticle" width="1280" height="720" aria-hidden="true"></canvas>':'';
const sec=(cls,html)=>`<section class="${cls}">${html}</section>`;
const center=isCk?`<div class="cockpit-top card-dark">${pair('ck-stat','ALT','ck-alt')}${pair('ck-stat','SPD','ck-spd')}${pair('ck-stat','HDG','ck-hdg')}${pair('ck-stat','DENS ALT','ck-dalt')}</div>`:`<div class="center-top"><div class="discipline-strip" id="hud-disc-strip"></div><div class="heading-tape card-dark" id="hud-hdg-tape"></div></div>${pair('tape-side tape-left card-dark','SPEED','hud-spd-val','KT')}${pair('tape-side tape-right card-dark','ALT','hud-alt-val','FT')}<div class="proj-tag" id="tag-rwy" style="display:none"></div><div class="proj-tag" id="tag-ring" style="display:none"></div>`;
const leftMid=isCk?sec('card-cream stage-card','<div class="stage-tag">LANDING CHECKLIST</div><div class="goal-list" id="ck-list"></div>'):sec('card-cream chart-card','<canvas id="cv-chart" width="104" height="104"></canvas><div class="chart-footer"><span>CHART</span><span id="hud-dist-nm"></span></div>');
const brandId=isCk?'':'<div class="console-id"><strong id="hud-ac-code"></strong><span id="hud-ac-name"></span><div id="hud-ac-mini"></div></div>';
root.innerHTML=`${overlays}<header class="top-bar"><div class="brand-block"><div class="brand-title">CRESTLINE</div><div class="brand-sub" id="hud-sortie-sub"></div></div><div class="storm-center"><div class="storm-meta"><div class="storm-label-row"><span>WHITEOUT FRONT</span><span id="hud-storm-state"></span></div><div class="storm-bar"><div class="storm-bar-fill" id="hud-storm-fill"></div></div><div class="premise-line">WIN: land ${TOTAL} sorties · LOSE: frame 0%, dry tanks, or whiteout</div></div><div class="storm-clock" id="hud-storm-clock"></div></div><div class="top-right">${pair('stat-pill','DELIVERED','hud-delivered')}${pair('stat-pill','SCORE','hud-score')}<button class="btn-chip" id="btn-cam">${isCk?'COCKPIT [C]':'CHASE [C]'}</button><button class="btn-chip" id="btn-ramp">RAMP</button><button class="btn-chip" id="btn-mute" aria-label="Toggle mute">${svgMute(false)}</button></div></header>${center}<aside class="col-left ${sideCls}">${sec('card-cream stage-card','<div class="stage-tag" id="hud-stage-tag"></div><div class="stage-title" id="hud-stage-title"></div><div class="goal-list" id="hud-goals"></div>')}${leftMid}${sec('card-cream radio-card','<div id="hud-radio-portrait"></div><div class="radio-text"><small id="hud-radio-who"></small><p id="hud-radio-line"></p></div>')}</aside><aside class="col-right ${sideCls}">${sec('card-cream dmg-card','<div class="card-head"><span>AIRFRAME</span><span id="hud-frame-pct"></span></div><div class="dmg-svg-wrap" id="hud-airframe-svg"></div><div class="dmg-notes" id="hud-dmg-notes"></div><div class="fuel-head"><span>FUEL & THIN AIR</span><span class="fuel-big" id="hud-fuel-pct"></span></div><div class="fuel-bar"><div class="fuel-bar-fill" id="hud-fuel-fill"></div></div><div class="fuel-sub" id="hud-fuel-sub"></div>')}<section class="card-dark decision-card" id="hud-decision" style="display:none"></section></aside><div class="callout-banner ${isCk?'cockpit-callout':''}" id="hud-callout" style="display:none"><div class="callout-main" id="hud-callout-main"></div><div class="callout-sub" id="hud-callout-sub"></div></div><footer class="${isCk?'cockpit-panel':'bottom-console'}"><div class="${isCk?'cockpit-gauges':'console-main'}">${brandId}<div class="six-pack">${gauges}</div><div class="annunciators" id="hud-anns"></div><div class="throttle-box">${lever('THR','hud-thr-pct','hud-thr-fill','lever-fill-thr')}${lever('ICE','hud-ice-pct','hud-ice-fill','lever-fill-carb')}</div></div><div class="key-strip">${keys}</div></footer>`;
el('btn-cam')?.addEventListener('click',()=>handlers.onToggleView());el('btn-ramp')?.addEventListener('click',()=>handlers.onOpenRamp());el('btn-mute')?.addEventListener('click',()=>handlers.onToggleMute());
}
function placeTag(id,worldScene,worldPos,dx,dy,minX,maxX,html){
const tag=el(id);if(!tag)return;const pt=worldScene&&worldPos?worldScene.projectToScreen(worldPos):null;
if(pt&&pt.x>200&&pt.x<1060&&pt.y>105&&pt.y<540){tag.style.display='block';tag.style.left=`${Math.round(Math.min(Math.max(pt.x+dx,minX),maxX))}px`;tag.style.top=`${Math.round(Math.max(pt.y+dy,165))}px`;tag.innerHTML=html;}else tag.style.display='none';
}
export function updateFlightHud(state,worldScene,handlers){
const{flight,sortie,sector,airframe,campaign,metrics,rings,drops,viewMode}=state;
const stormRatio=Math.max(0,Math.min(1,1-campaign.stormRemainingSec/3840)),field=getAirfieldForSector(sector.id),thrZ=field.centerZ+field.lengthM*.5;
const distNm=metersToNm(Math.max(0,flight.z-thrZ)),round=Math.round;
setText('hud-sortie-sub',`SORTIE ${sortie.id}/${TOTAL} · ${sortie.name}`);setText('hud-storm-clock',fmtClock(campaign.stormRemainingSec));
setText('hud-storm-state',campaign.stormRemainingSec<900?'WHITEOUT IMMINENT':campaign.stormRemainingSec<2100?'SQUALL CLOSING':'STORM BUILDING');
setBar('hud-storm-fill',round(stormRatio*100));setText('hud-delivered',`${campaign.sortieResults.length}/${TOTAL}`);
setText('hud-score',fmtInt(campaign.totalScore+metrics.sortieScore));setHtml('btn-mute',svgMute(state.muted));
const headingText=`${fmtPad3(flight.headingDeg)}° ${compassLabel(flight.headingDeg)}`;
if(viewMode==='cockpit'){
setText('ck-alt',`${fmtInt(flight.mslFt)} FT`);setText('ck-spd',`${round(flight.speedKt)} KT`);setText('ck-hdg',headingText);setText('ck-dalt',`${fmtInt(flight.densityAltFt)} FT`);
drawWindshieldFrost(el('cv-frost'),flight.icingPct);drawCockpitReticle(el('cv-reticle'),flight,sortie);
}else{
const tier=getDisciplineTier(metrics.disciplineStreak);
setHtml('hud-disc-strip',DISCIPLINE_TIERS.map((item,idx)=>`<div class="disc-tier ${idx===tier?'active':''}">${item.label} x${item.mult}</div>`).join(''));
setText('hud-hdg-tape',`HEADING ${headingText}`);setText('hud-spd-val',String(round(flight.speedKt)));setText('hud-alt-val',fmtInt(flight.mslFt));
placeTag('tag-rwy',worldScene,{x:field.centerX,y:field.baseY+26,z:thrZ},-135,-10,320,760,`<strong>RWY ${field.rwyNum} · ${field.name}</strong>${distNm.toFixed(1)} NM · XW ${round(Math.abs(flight.crosswindKt))} KT`);
const next=rings.find(item=>!item.cleared);
placeTag('tag-ring',worldScene,next?{x:next.x,y:next.y+22,z:next.z}:null,88,-12,490,920,next?`<strong>RING ${next.id}/${rings.length}</strong>${sortie.speedBand[0]}-${sortie.speedBand[1]} KT · ${round(Math.hypot(flight.x-next.x,flight.y-next.y,flight.z-next.z))} M`:'');
}
setText('hud-stage-tag',`${sector.label} · ${field.rwyNum}`);setText('hud-stage-title',sortie.name);
setHtml('hud-goals',[{label:`Rings (${metrics.ringsCleared}/${rings.length})`,done:metrics.ringsCleared>=rings.length},{label:sortie.type==='drop'?`Drops (${metrics.dropsDelivered}/${drops.length})`:`Speed gates (${metrics.ringsOnSpeed}/${rings.length})`,done:(sortie.type==='drop'&&metrics.dropsDelivered>=drops.length)||metrics.ringsOnSpeed>=Math.ceil(rings.length*.7)},{label:`Land ${field.name} ${field.rwyNum}`,done:flight.landed}].map(goalRow).join(''));
setHtml('ck-list',[{label:`GEAR ${flight.gearDown||airframe.hasSkis?'DOWN':'UP'}`,done:flight.gearDown||airframe.hasSkis},{label:`FLAPS ${flight.flaps}/2`,done:flight.flaps===2},{label:`CARB HEAT ${flight.carbHeat?'ON':'OFF'}`,done:flight.carbHeat||flight.icingPct<10},{label:`SPD ${round(flight.speedKt)} KT`,done:flight.speedKt<=sortie.speedBand[1]}].map(goalRow).join(''));
drawIf('cv-chart',drawMiniChart,flight,sector,rings,stormRatio);setText('hud-dist-nm',`${distNm.toFixed(1)} NM`);
const speaker=CREW[metrics.radioSpeaker]??CREW.tenzin;setHtml('hud-radio-portrait',renderCrewPortraitSvg(speaker));
setText('hud-radio-who',`${speaker.name} · ${speaker.role}`);setText('hud-radio-line',metrics.radioLine);
setText('hud-frame-pct',`${getAirframeOverallPct(flight.damage)}%`);setHtml('hud-airframe-svg',renderAirframeSvg(flight.damage));
const notes=DMG_SPEC.filter(([key])=>flight.damage[key]<85).map(([key,lbl,desc,cls])=>`<div class="${cls}">${lbl} ${round(flight.damage[key])}% · ${desc}</div>`);
if(flight.engineTempC>185)notes.push(`<div class="dmg-bad">HOT ${round(flight.engineTempC)}°C</div>`);
setHtml('hud-dmg-notes',(notes.length?notes:['<div class="dmg-ok">ALL NOMINAL</div>']).slice(0,3).join(''));
const fuelPct=round((flight.fuelKg/flight.maxFuelKg)*100);setText('hud-fuel-pct',`${fuelPct}%`);
setBar('hud-fuel-fill',fuelPct,fuelPct<20?'#e04a2b':fuelPct<45?'#f0a435':'#2fa85a');
setHtml('hud-fuel-sub',`${round(flight.fuelKg)} KG · ${round(flight.fuelKg/Math.max(.4,flight.fuelFlowKgMin))} MIN · ${campaign.installedRefits.length}/${REFITS.length} REFITS<br/>DA ${fmtInt(flight.densityAltFt)} FT · STALL ${round(flight.stallKt)} KT`);
const decBox=el('hud-decision');
if(decBox){if(metrics.activeDecision){const dec=metrics.activeDecision;decBox.style.display='block';decBox.innerHTML=`<div class="decision-title">${dec.title}</div><div class="decision-desc">${dec.desc}</div><button class="decision-btn" data-choice="1"><span class="keycap">1</span>${dec.opt1}</button><button class="decision-btn" data-choice="2"><span class="keycap">2</span>${dec.opt2}</button>`;decBox.querySelectorAll('button').forEach(btn=>btn.addEventListener('click',()=>handlers.onDecision(Number(btn.dataset.choice))));}else decBox.style.display='none';}
const callout=el('hud-callout');if(callout){if(metrics.calloutTimer>0&&metrics.calloutText){callout.style.display='block';setText('hud-callout-main',metrics.calloutText);setText('hud-callout-sub',metrics.calloutSub);}else callout.style.display='none';}
setText('hud-ac-code',airframe.code);setText('hud-ac-name',airframe.name);setText('hud-ac-mini',`${round(flight.speedKt)} KT · ${fmtInt(flight.mslFt)} FT`);
drawIf('cv-asi',drawAirspeedGauge,flight.speedKt,flight.stallKt,sortie.speedBand);drawIf('cv-att',drawAttitudeGauge,flight.pitchRad,flight.rollRad);drawIf('cv-alt',drawAltimeterGauge,flight.mslFt);drawIf('cv-trn',drawTurnCoordGauge,flight.rollRad,flight.slipDeg);drawIf('cv-hdg',drawHeadingGauge,flight.headingDeg,field.headingDeg);drawIf('cv-vsi',drawVsiGauge,flight.vsFpm);
const gearOk=flight.gearDown||airframe.hasSkis;
setHtml('hud-anns',[[gearOk?'GEAR DN':'GEAR UP',gearOk?'on-green':''],[`FLAPS ${flight.flaps}`,flight.flaps?'on-amber':''],['CARB HEAT',flight.carbHeat?'on-amber':''],['ICE WARN',flight.icingPct>15?'on-red':''],['LOW FUEL',fuelPct<20?'on-red':''],['STALL',flight.stalling?'on-red':'']].map(([lbl,cls])=>`<div class="ann ${cls}">${lbl}</div>`).join(''));
setText('hud-thr-pct',`${round(flight.throttle*100)}%`);setBar('hud-thr-fill',round(flight.throttle*100));
setText('hud-ice-pct',`${round(flight.icingPct)}%`);setBar('hud-ice-fill',round(flight.icingPct));
}