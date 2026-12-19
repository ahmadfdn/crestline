import{CREW,REFITS,getAirfieldForSector}from'./config.js';
import{getAirframeOverallPct}from'./flight-model.js';
import{DISCIPLINE_TIERS,getDisciplineTier}from'./scoring-chain.js';
import{drawWindshieldFrost}from'./cockpit-frame.js';
import{drawAirspeedGauge,drawAltimeterGauge,drawAttitudeGauge,drawHeadingGauge,drawTurnCoordGauge,drawVsiGauge}from'./six-pack-gauges.js';
import{drawMiniChart}from'./minimap-chart.js';
import{renderAirframeSvg,renderCrewPortraitSvg,svgCheck,svgMute}from'./svg-illustrations.js';
import{compassLabel,fmtClock,fmtInt,fmtPad3,metersToNm}from'./math.js';
const $=id=>document.getElementById(id),st=(id,v)=>{const e=$(id);if(e&&e.textContent!==v)e.textContent=v;};
export function mountFlightHud(root,vm,h){
const ck=vm==='cockpit',g=ck?96:62;
const gs=['asi:AIRSPEED','att:ATTITUDE','alt:ALTIMETER','trn:TURN','hdg:HEADING','vsi:VERT SPD'].map(s=>{const[i,l]=s.split(':');return`<div class="gauge-slot"><canvas id="cv-${i}" width="${g}" height="${g}"></canvas><span>${l}</span></div>`;}).join('');
const ks=[['W/S','PITCH'],['A/D','ROLL'],['Q/E','RUDDER'],['R/F','THR'],['V','FLAP'],['G','GEAR'],['H','HEAT'],['SPC','DROP'],['1/2','CALL'],['C','CAM'],['M','MUTE']].map(([k,l])=>`<span><span class="keycap">${k}</span>${l}</span>`).join('');
root.innerHTML=`${ck?'<canvas id="cv-frost" width="1280" height="720" aria-hidden="true"></canvas>':''}<header class="top-bar"><div class="brand-block"><div class="brand-title">CRESTLINE</div><div class="brand-sub" id="hud-sortie-sub">SORTIE 1/8</div></div><div class="storm-center"><div class="storm-meta"><div class="storm-label-row"><span>WHITEOUT FRONT</span><span id="hud-storm-state">BUILDING</span></div><div class="storm-bar"><div class="storm-bar-fill" id="hud-storm-fill" style="width:65%"></div></div><div class="premise-line">WIN: land 8 sorties · LOSE: frame 0%, dry tanks, or whiteout</div></div><div class="storm-clock" id="hud-storm-clock">48:00</div></div><div class="top-right"><div class="stat-pill"><small>DELIVERED</small><strong id="hud-delivered">0/8</strong></div><div class="stat-pill"><small>SCORE</small><strong id="hud-score">0</strong></div><button class="btn-chip" id="btn-cam">${ck?'COCKPIT [C]':'CHASE [C]'}</button><button class="btn-chip" id="btn-ramp">RAMP</button><button class="btn-chip" id="btn-mute" aria-label="Toggle mute">${svgMute(false)}</button></div></header>${ck?'<div class="cockpit-top card-dark"><div class="ck-stat"><small>ALT</small><strong id="ck-alt">0 FT</strong></div><div class="ck-stat"><small>SPD</small><strong id="ck-spd">0 KT</strong></div><div class="ck-stat"><small>HDG</small><strong id="ck-hdg">270° W</strong></div><div class="ck-stat"><small>DENS ALT</small><strong id="ck-dalt">0 FT</strong></div></div>':'<div class="center-top"><div class="discipline-strip" id="hud-disc-strip"></div><div class="heading-tape card-dark" id="hud-hdg-tape">HEADING 270° W</div></div><div class="tape-side tape-left card-dark"><small>SPEED</small><strong id="hud-spd-val">0</strong><span id="hud-spd-sub">KT</span></div><div class="tape-side tape-right card-dark"><small>ALT</small><strong id="hud-alt-val">0</strong><span id="hud-alt-sub">FT</span></div><div class="proj-tag" id="tag-rwy" style="display:none"></div><div class="proj-tag" id="tag-ring" style="display:none"></div>'}<aside class="col-left ${ck?'cockpit-side':''}"><section class="card-cream stage-card"><div class="stage-tag" id="hud-stage-tag">KHANGRI</div><div class="stage-title" id="hud-stage-title">CHECK RIDE</div><div class="goal-list" id="hud-goals"></div></section>${ck?'<section class="card-cream stage-card"><div class="stage-tag">LANDING CHECKLIST</div><div class="goal-list" id="ck-list"></div></section>':'<section class="card-cream chart-card"><canvas id="cv-chart" width="108" height="108"></canvas><div class="chart-footer"><span>CHART</span><span id="hud-dist-nm">0.6 NM</span></div></section>'}<section class="card-cream radio-card"><div id="hud-radio-portrait"></div><div class="radio-text"><small id="hud-radio-who">TENZIN</small><p id="hud-radio-line"></p></div></section></aside><aside class="col-right ${ck?'cockpit-side':''}"><section class="card-cream dmg-card"><div class="card-head"><span>AIRFRAME</span><span id="hud-frame-pct">100%</span></div><div class="dmg-svg-wrap" id="hud-airframe-svg"></div><div class="dmg-notes" id="hud-dmg-notes"></div></section><section class="card-cream fuel-card"><div class="card-head"><span>FUEL & THIN AIR</span><span class="fuel-big" id="hud-fuel-pct">85%</span></div><div class="fuel-bar"><div class="fuel-bar-fill" id="hud-fuel-fill" style="width:85%"></div></div><div class="fuel-sub" id="hud-fuel-sub"></div></section><section class="card-dark decision-card" id="hud-decision" style="display:none"></section><section class="card-cream refits-strip" id="hud-refits-strip"></section></aside><div class="callout-banner ${ck?'cockpit-callout':''}" id="hud-callout" style="display:none"><div class="callout-main" id="hud-callout-main"></div><div class="callout-sub" id="hud-callout-sub"></div></div><footer class="${ck?'cockpit-panel':'bottom-console'}"><div class="${ck?'cockpit-gauges':'console-main'}">${ck?'':'<div class="console-id"><strong id="hud-ac-code">CL-07</strong><span id="hud-ac-name">KESTREL ST-4</span><div id="hud-ac-mini"></div></div>'}<div class="six-pack">${gs}</div><div class="annunciators" id="hud-anns"></div><div class="throttle-box"><div class="lever-row"><span>THR</span><span id="hud-thr-pct">62%</span></div><div class="lever-track"><div class="lever-fill-thr" id="hud-thr-fill" style="width:62%"></div></div><div class="lever-row"><span>ICE</span><span id="hud-ice-pct">0%</span></div><div class="lever-track"><div class="lever-fill-carb" id="hud-ice-fill" style="width:0%"></div></div></div></div><div class="key-strip">${ks}</div></footer>`;
root.querySelector('#btn-cam')?.addEventListener('click',()=>h.onToggleView());
root.querySelector('#btn-ramp')?.addEventListener('click',()=>h.onOpenRamp());
root.querySelector('#btn-mute')?.addEventListener('click',()=>h.onToggleMute());
}
export function updateFlightHud(state,ws,h){
const{flight:f,sortie:srt,sector:sct,airframe:af0,campaign:c,metrics:m,rings,drops,viewMode:vm}=state;
const sr=Math.max(0,Math.min(1,1-c.stormRemainingSec/(64*60))),af=getAirfieldForSector(sct.id),thrZ=af.centerZ+af.lengthM*.5,dNm=metersToNm(Math.max(0,f.z-thrZ));
st('hud-sortie-sub',`SORTIE ${srt.id}/8 · ${srt.name}`);st('hud-storm-clock',fmtClock(c.stormRemainingSec));
st('hud-storm-state',c.stormRemainingSec<900?'WHITEOUT IMMINENT':c.stormRemainingSec<2100?'SQUALL CLOSING':'STORM BUILDING');
if($('hud-storm-fill'))$('hud-storm-fill').style.width=`${Math.round(sr*100)}%`;
st('hud-delivered',`${c.sortieResults.length}/8`);st('hud-score',fmtInt(c.totalScore+m.sortieScore));
if($('btn-mute'))$('btn-mute').innerHTML=svgMute(state.muted);
const hdg=`${fmtPad3(f.headingDeg)}° ${compassLabel(f.headingDeg)}`;
if(vm==='cockpit'){
st('ck-alt',`${fmtInt(f.mslFt)} FT`);st('ck-spd',`${Math.round(f.speedKt)} KT`);st('ck-hdg',hdg);st('ck-dalt',`${fmtInt(f.densityAltFt)} FT`);
drawWindshieldFrost($('cv-frost'),f.icingPct);
}else{
const tr=getDisciplineTier(m.disciplineStreak);
if($('hud-disc-strip'))$('hud-disc-strip').innerHTML=DISCIPLINE_TIERS.map((t,i)=>`<div class="disc-tier ${i===tr?'active':''}">${t.label} x${t.mult}</div>`).join('');
st('hud-hdg-tape',`HEADING ${hdg}`);st('hud-spd-val',`${Math.round(f.speedKt)}`);
const inB=f.speedKt>=srt.speedBand[0]&&f.speedKt<=srt.speedBand[1];
st('hud-spd-sub',`KT · ${f.stalling?'STALL!':inB?'ON SPEED':`${srt.speedBand[0]}-${srt.speedBand[1]}`}`);
st('hud-alt-val',`${fmtInt(f.mslFt)}`);st('hud-alt-sub',`FT · VS ${f.vsFpm>=0?'+':''}${Math.round(f.vsFpm)}`);
const rt=$('tag-rwy');if(rt&&ws){const p=ws.projectToScreen({x:af.centerX,y:af.baseY+26,z:thrZ});if(p&&p.x>220&&p.x<1050&&p.y>105&&p.y<540){rt.style.display='block';rt.style.left=`${Math.round(Math.min(Math.max(p.x-135,310),760))}px`;rt.style.top=`${Math.round(Math.max(p.y-10,165))}px`;rt.innerHTML=`<strong>RWY ${af.rwyNum} · ${af.name}</strong>${dNm.toFixed(1)} NM · XW ${Math.round(Math.abs(f.crosswindKt))} KT`;}else rt.style.display='none';}
const nr=rings.find(r=>!r.cleared),rgt=$('tag-ring');if(rgt&&nr&&ws){const p=ws.projectToScreen({x:nr.x,y:nr.y+22,z:nr.z});if(p&&p.x>220&&p.x<1050&&p.y>105&&p.y<540){rgt.style.display='block';rgt.style.left=`${Math.round(Math.min(Math.max(p.x+88,490),960))}px`;rgt.style.top=`${Math.round(Math.max(p.y-12,165))}px`;rgt.innerHTML=`<strong>RING ${nr.id}/${rings.length}</strong>${srt.speedBand[0]}-${srt.speedBand[1]} KT · ${Math.round(Math.hypot(f.x-nr.x,f.y-nr.y,f.z-nr.z))} M`;}else rgt.style.display='none';}else if(rgt)rgt.style.display='none';
}
st('hud-stage-tag',`${sct.label} · ${af.rwyNum}`);st('hud-stage-title',srt.name);
const goalRow=g=>`<div class="goal-item"><span class="goal-box ${g.done?'done':''}">${g.done?svgCheck():''}</span><span>${g.label}</span></div>`;
if($('hud-goals'))$('hud-goals').innerHTML=[{label:`Rings (${m.ringsCleared}/${rings.length})`,done:m.ringsCleared>=rings.length},{label:srt.type==='drop'?`Drops (${m.dropsDelivered}/${drops.length})`:`Speed gates (${m.ringsOnSpeed}/${rings.length})`,done:(srt.type==='drop'&&m.dropsDelivered>=drops.length)||m.ringsOnSpeed>=Math.ceil(rings.length*.7)},{label:`Land ${af.name} ${af.rwyNum}`,done:f.landed}].map(goalRow).join('');
if($('ck-list'))$('ck-list').innerHTML=[{label:`GEAR ${f.gearDown||af0.hasSkis?'DOWN':'UP'}`,done:f.gearDown||af0.hasSkis},{label:`FLAPS ${f.flaps}/2`,done:f.flaps===2},{label:`CARB HEAT ${f.carbHeat?'ON':'OFF'}`,done:f.carbHeat||f.icingPct<10},{label:`SPD ${Math.round(f.speedKt)} KT`,done:f.speedKt<=srt.speedBand[1]}].map(goalRow).join('');
if($('cv-chart'))drawMiniChart($('cv-chart'),f,sct,rings,sr);st('hud-dist-nm',`${dNm.toFixed(1)} NM`);
const cw=CREW[m.radioSpeaker]??CREW.tenzin;if($('hud-radio-portrait'))$('hud-radio-portrait').innerHTML=renderCrewPortraitSvg(cw);
st('hud-radio-who',`${cw.name} · ${cw.role}`);st('hud-radio-line',m.radioLine);
st('hud-frame-pct',`${getAirframeOverallPct(f.damage)}%`);if($('hud-airframe-svg'))$('hud-airframe-svg').innerHTML=renderAirframeSvg(f.damage);
if($('hud-dmg-notes')){
const d=f.damage,ns=[];
if(d.engine<85)ns.push(`<div class="dmg-bad">ENG ${Math.round(d.engine)}% · pwr cap</div>`);
if(d.leftFlap<85)ns.push(`<div class="dmg-warn">L FLAP ${Math.round(d.leftFlap)}% · roll L</div>`);
if(d.rightFlap<85)ns.push(`<div class="dmg-warn">R FLAP ${Math.round(d.rightFlap)}% · roll R</div>`);
if(d.leftAileron<85)ns.push(`<div class="dmg-warn">L AIL ${Math.round(d.leftAileron)}% · drag</div>`);
if(d.gear<85)ns.push(`<div class="dmg-warn">GEAR ${Math.round(d.gear)}% · soft</div>`);
if(d.airframe<85)ns.push(`<div class="dmg-bad">FRAME ${Math.round(d.airframe)}% · stress</div>`);
if(f.engineTempC>185)ns.push(`<div class="dmg-bad">HOT ${Math.round(f.engineTempC)}°C</div>`);
$('hud-dmg-notes').innerHTML=(ns.length?ns:['<div class="dmg-ok">ALL NOMINAL</div>']).slice(0,3).join('');
}
const fp=Math.round(f.fuelKg/f.maxFuelKg*100);st('hud-fuel-pct',`${fp}%`);
if($('hud-fuel-fill')){$('hud-fuel-fill').style.width=`${fp}%`;$('hud-fuel-fill').style.background=fp<20?'#e04a2b':fp<45?'#f0a435':'#2fa85a';}
if($('hud-fuel-sub'))$('hud-fuel-sub').innerHTML=`${Math.round(f.fuelKg)} KG · ${Math.round(f.fuelKg/Math.max(.4,f.fuelFlowKgMin))} MIN<br/>DA ${fmtInt(f.densityAltFt)} FT · STALL ${Math.round(f.stallKt)} KT`;
const dec=$('hud-decision');if(dec){if(m.activeDecision){const d=m.activeDecision;dec.style.display='block';dec.innerHTML=`<div class="decision-title">${d.title}</div><div class="decision-desc">${d.desc}</div><button class="decision-btn" data-choice="1"><span class="keycap">1</span>${d.opt1}</button><button class="decision-btn" data-choice="2"><span class="keycap">2</span>${d.opt2}</button>`;dec.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>h.onDecision(Number(b.dataset.choice))));}else dec.style.display='none';}
if($('hud-refits-strip'))$('hud-refits-strip').innerHTML=`<span>REFITS</span><span>${c.installedRefits.length}/${REFITS.length} ACTIVE</span>`;
const co=$('hud-callout');if(co){if(m.calloutTimer>0&&m.calloutText){co.style.display='block';st('hud-callout-main',m.calloutText);st('hud-callout-sub',m.calloutSub);}else co.style.display='none';}
st('hud-ac-code',af0.code);st('hud-ac-name',af0.name);st('hud-ac-mini',`${Math.round(f.speedKt)} KT`);
if($('cv-asi'))drawAirspeedGauge($('cv-asi'),f.speedKt,f.stallKt,srt.speedBand);
if($('cv-att'))drawAttitudeGauge($('cv-att'),f.pitchRad,f.rollRad);
if($('cv-alt'))drawAltimeterGauge($('cv-alt'),f.mslFt);
if($('cv-trn'))drawTurnCoordGauge($('cv-trn'),f.rollRad,f.slipDeg);
if($('cv-hdg'))drawHeadingGauge($('cv-hdg'),f.headingDeg,af.headingDeg);
if($('cv-vsi'))drawVsiGauge($('cv-vsi'),f.vsFpm);
if($('hud-anns'))$('hud-anns').innerHTML=[[f.gearDown||af0.hasSkis?'GEAR DN':'GEAR UP',f.gearDown||af0.hasSkis?'on-green':''],[`FLAPS ${f.flaps}`,f.flaps>0?'on-amber':''],['CARB HEAT',f.carbHeat?'on-amber':''],['ICE WARN',f.icingPct>15?'on-red':''],['LOW FUEL',fp<20?'on-red':''],['STALL',f.stalling?'on-red':'']].map(([l,cl])=>`<div class="ann ${cl}">${l}</div>`).join('');
st('hud-thr-pct',`${Math.round(f.throttle*100)}%`);if($('hud-thr-fill'))$('hud-thr-fill').style.width=`${Math.round(f.throttle*100)}%`;
st('hud-ice-pct',`${Math.round(f.icingPct)}%`);if($('hud-ice-fill'))$('hud-ice-fill').style.width=`${Math.round(f.icingPct)}%`;
}
