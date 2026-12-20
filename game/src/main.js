import{AIRFRAMES,FEATS,REFITS,SECTORS,SORTIES,evaluateSortieFeats}from'./config.js';
import{AudioSynth}from'./audio.js';
import{applySystemDamage,createFlightState,stepFlightPhysics}from'./flight-model.js';
import{mountFlightHud,updateFlightHud}from'./hud-flight.js';
import{mountRampHud,updateRampPins}from'./hud-ramp.js';
import{mountDebriefHud}from'./hud-debrief.js';
import{LANDING_POINTS,reconcileSortieScore}from'./scoring-chain.js';
import{checkRingPass,createCampaign,createRunMetrics,evaluateSeasonGrade,generateDropZones,generateSortieRings,triggerDrop}from'./mission.js';
import{applyTurnaroundChoice}from'./turnaround-ramp.js';
import{applyScenario}from'./scenarios.js';
import{WorldScene}from'./world-scene.js';
const P=new URLSearchParams(location.search),shot=P.get('shot'),stress=P.get('stress');
const world=new WorldScene(document.getElementById('gl-canvas')),hud=document.getElementById('hud-root'),audio=new AudioSynth(),keys=new Set();
let mode='flight',vm='chase',paused=false,picked=false,camp=createCampaign(108),af=AIRFRAMES[0],srt=SORTIES[0],sct=SECTORS.khangri,rings=[],drops=[],fl=null,m=null;
const go=sc=>sc>=18000?'S':sc>=11000?'A':'B',gs=()=>({flight:fl,sortie:srt,sector:sct,airframe:af,campaign:camp,metrics:m,rings,drops,viewMode:vm,paused,turnaroundPicked:picked,muted:audio.muted});
function loadS(i){
picked=false;camp.sortieIndex=Math.max(0,Math.min(SORTIES.length-1,i));
af=AIRFRAMES[camp.airframeIndex];srt=SORTIES[camp.sortieIndex];sct=SECTORS[srt.sector];
rings=generateSortieRings(srt,sct,camp.seed);drops=generateDropZones(srt,sct,camp.seed);
fl=createFlightState(af,srt,sct,camp.installedRefits,camp.damageCarry,camp.fuelCarryPct);m=createRunMetrics(srt);
world.buildSector(sct,rings,drops);world.setAirframe(af);world.renderFrame(fl,af,sct,vm,.25,.016,true);
}
const H={
onToggleView:()=>{vm=vm==='chase'?'cockpit':'chase';if(mode==='flight')mountFlightHud(hud,vm,H);},
onOpenRamp:()=>{mode='ramp';mountRampHud(hud,gs(),world,H);},
onToggleMute:()=>{audio.unlock();audio.toggleMute();},
onDecision:c=>dec(c),
onSelectAirframe:i=>{camp.airframeIndex=i;af=AIRFRAMES[i];world.setAirframe(af);fl=createFlightState(af,srt,sct,camp.installedRefits,camp.damageCarry,camp.fuelCarryPct);mountRampHud(hud,gs(),world,H);},
onTurnaround:o=>{if(picked)return;picked=true;applyTurnaroundChoice(camp,fl,o);fl=createFlightState(af,srt,sct,camp.installedRefits,camp.damageCarry,camp.fuelCarryPct);mountRampHud(hud,gs(),world,H);},
onLaunch:()=>{mode='flight';loadS(Math.min(SORTIES.length-1,camp.sortieResults.length));mountFlightHud(hud,vm,H);},
onReplay:same=>{camp=createCampaign(same?camp.seed:camp.seed+7);mode='flight';vm='chase';loadS(0);mountFlightHud(hud,vm,H);},
};
function dec(ch){
if(!m.activeDecision)return;audio.playEvent('decision');camp.totalDecisionsMade++;m.decisionResolvedCount++;
if(m.activeDecision.kind==='bingo'){
if(ch===1){camp.stormRemainingSec=Math.max(60,camp.stormRemainingSec-90);m.radioLine='Cleared straight-in approach.';m.calloutText='COMMITTED STRAIGHT-IN';}
else{m.turnBonus+=1200;reconcileSortieScore(m);m.radioLine='Pressing on. Watch fuel gauges.';m.calloutText='PRESSING ON';}
}else if(m.activeDecision.kind==='icing'){
if(ch===1){fl.carbHeat=true;m.radioLine='Carb heat ON. Power dipped while melting.';m.calloutText='CARB HEAT ENGAGED';}
else{fl.descentTrimTimer=6;m.radioLine='Descending into warmer valley air.';m.calloutText='DESCENDING TO WARM AIR';}
}
if(camp.totalDecisionsMade>=3)camp.unlockedFeats.add('divert_wise');m.calloutTimer=2.4;m.activeDecision=null;
}
function finish(td){
fl.landed=true;world.triggerTouchdownFeel(td.grade==='GREASER'?.5:1);
m.landingBonus+=Math.round((LANDING_POINTS[td.grade]??1000)*fl.mods.scoreMult);
if(srt.type==='medevac'){if(td.sinkFpm<=280){m.landingBonus+=2500;camp.unlockedFeats.add('medevac_pro');}else{m.landingBonus=Math.max(0,m.landingBonus-1500);camp.incidentLog.push(`MEDEVAC HARD: ${td.sinkFpm} fpm > 280`);}}
reconcileSortieScore(m);camp.totalScore+=m.sortieScore;camp.bestScore=Math.max(camp.bestScore,camp.totalScore);
camp.rescuedCount++;camp.damageCarry={...fl.damage};camp.fuelCarryPct=Math.max(.18,fl.fuelKg/fl.maxFuelKg);
camp.sortieResults.push({id:srt.id,code:srt.code,name:srt.name,score:m.sortieScore,grade:go(m.sortieScore),timeSec:fl.sortieTimeSec,touchdown:td,damageTaken:fl.damageTakenTotal});
evaluateSortieFeats(camp,fl,srt,sct,m,rings,td,af);if(evaluateSeasonGrade(camp)==='S')camp.unlockedFeats.add('gold_season');
camp.outcome=camp.sortieResults.length>=SORTIES.length?'victory':'sortie_clear';picked=false;
camp.incidentLog.push(`${srt.name}: ${td.grade} at ${td.sinkFpm} fpm · gear ${Math.round(fl.damage.gear)}%`);
camp.recorderEvents.push({t:fl.sortieTimeSec,label:td.grade,kind:'good'});mode='debrief';mountDebriefHud(hud,gs(),H);
}
addEventListener('keydown',e=>{
audio.unlock();const k=e.key.toLowerCase();keys.add(k);
if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k))e.preventDefault();
if(k==='m')return audio.toggleMute();
if(mode==='flight'){
if(k==='c'){vm=vm==='chase'?'cockpit':'chase';mountFlightHud(hud,vm,H);}
else if(k==='p')paused=!paused;else if(k==='v')fl.flaps=(fl.flaps+1)%3;else if(k==='g')fl.gearDown=!fl.gearDown;
else if(k==='h')fl.carbHeat=!fl.carbHeat;else if(k===' ')triggerDrop(fl,drops,m,camp,ev=>audio.playEvent(ev));
else if(k==='1'||k==='2')dec(Number(k));
}else if(mode==='ramp'&&k==='enter')H.onLaunch();
else if(mode==='debrief'){if(k==='r')H.onReplay(false);else if(k==='s')H.onReplay(true);else if(k==='escape')H.onOpenRamp();}
});
addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
addEventListener('wheel',e=>{if(mode==='flight'&&fl)fl.throttle=Math.max(0,Math.min(1,fl.throttle-Math.sign(e.deltaY)*.05));});
const inp=()=>({pitch:(keys.has('w')||keys.has('arrowup')?1:0)-(keys.has('s')||keys.has('arrowdown')?1:0),roll:(keys.has('a')||keys.has('arrowleft')?1:0)-(keys.has('d')||keys.has('arrowright')?1:0),yaw:(keys.has('q')?1:0)-(keys.has('e')?1:0),throttleDelta:(keys.has('r')||keys.has('shift')?1:0)-(keys.has('f')||keys.has('control')?1:0),brakes:keys.has('b')});
let last=performance.now();
function loop(now){
const dt=Math.min(.05,Math.max(.001,(now-last)/1000));last=now;
if(mode==='flight'&&!paused&&!shot){
camp.stormRemainingSec=Math.max(0,camp.stormRemainingSec-dt);
const ev=stepFlightPhysics(fl,inp(),af,srt,sct,dt);
checkRingPass(fl,rings,m,camp,k=>audio.playEvent(k),p=>world.triggerBurst(p));
if(m.calloutTimer>0)m.calloutTimer=Math.max(0,m.calloutTimer-dt);
if(!m.activeDecision&&m.decisionResolvedCount<1&&fl.icingPct>24)m.activeDecision={kind:'icing',title:`CARB ICING · ${Math.round(fl.icingPct)}%`,desc:'Sub-zero deck — RPM sagging.',opt1:'CARB HEAT ON (-12% pwr)',opt2:'DESCEND (warmer air)'};
else if(!m.activeDecision&&m.decisionResolvedCount<2&&fl.fuelKg/fl.maxFuelKg<.22)m.activeDecision={kind:'bingo',title:'BINGO FUEL ALERT',desc:'Reserve marginal.',opt1:'STRAIGHT IN (land now)',opt2:'PRESS ON (+1,200 pts)'};
if(Math.abs(fl.rollRad)>.22&&Math.abs(fl.slipDeg)<4){m.turnBonus+=Math.round(dt*18);m.cleanTurnAccum+=dt;if(m.cleanTurnAccum>=2){m.cleanTurnAccum=0;m.cleanTurns++;camp.totalCleanTurns++;}reconcileSortieScore(m);}
if(camp.stormRemainingSec<=0){camp.outcome='whiteout';camp.incidentLog.push('Whiteout sealed the pass before touchdown.');mode='debrief';return mountDebriefHud(hud,gs(),H);}
if(fl.sortieTimeSec-m.lastSampleSec>=.5){m.lastSampleSec=fl.sortieTimeSec;camp.recorderSamples.push({t:fl.sortieTimeSec,altFt:fl.mslFt,speedKt:fl.speedKt,fuelKg:fl.fuelKg});}
if(ev?.kind==='touchdown'){audio.playEvent('touchdown');finish(ev.touchdown);}
else if(ev?.kind==='crash'||ev?.kind==='dry_tanks'){if(ev.kind==='crash')applySystemDamage(fl,'airframe',40);camp.outcome=ev.kind;camp.incidentLog.push(ev.reason);camp.recorderEvents.push({t:fl.sortieTimeSec,label:ev.kind==='crash'?'CRASH':'DRY',kind:'bad'});mode='debrief';mountDebriefHud(hud,gs(),H);}
audio.updateFlight(fl.throttle,fl.speedKt,true);world.renderFrame(fl,af,sct,vm,1-camp.stormRemainingSec/3840,dt);updateFlightHud(gs(),world,H);
}else{
audio.updateFlight(0,0,false);
if(mode==='ramp'){world.renderFrame(fl,af,sct,'ramp',.42,shot?0:dt,!!shot);updateRampPins(gs(),world);}
else if(mode==='flight'&&shot)world.renderFrame(fl,af,sct,vm,shot==='cover'?.78:.62,0,true);
}
requestAnimationFrame(loop);
}
const ctx={world,loadSortie:loadS,getState:gs,setCampaign:c=>{camp=c;},showFlight:(v,sr)=>{mode='flight';vm=v;world.renderFrame(fl,af,sct,v,sr,.016,true);mountFlightHud(hud,v,H);updateFlightHud(gs(),world,H);},showRamp:(a,sr)=>{mode='ramp';world.orbitAngle=a;world.renderFrame(fl,af,sct,'ramp',sr,.016,true);mountRampHud(hud,gs(),world,H);},showDebrief:()=>{mode='debrief';world.renderFrame(fl,af,sct,'chase',.5,.016,true);mountDebriefHud(hud,gs(),H);},refreshCurrent:()=>{if(mode==='flight')updateFlightHud(gs(),world,H);else if(mode==='debrief')mountDebriefHud(hud,gs(),H);else mountRampHud(hud,gs(),world,H);}};
if(shot||stress)applyScenario(ctx,shot||'cover',stress);else{loadS(0);mountFlightHud(hud,vm,H);}
window.__crestlineDebug={getState:()=>({screenMode:mode,viewMode:vm,icingPct:Math.round(fl.icingPct),sortieCount:SORTIES.length,airframeCount:AIRFRAMES.length,refitCount:REFITS.length,featCount:FEATS.length,sectorCount:Object.keys(SECTORS).length,totalScore:camp.totalScore,sortieSum:camp.sortieResults.reduce((a,r)=>a+r.score,0),displayScore:camp.totalScore+m.sortieScore,activeSortieSum:m.ringPoints+m.speedGateBonus+m.turnBonus+m.dropPoints+m.landingBonus,activeSortieScore:m.sortieScore,fuelKg:Math.round(fl.fuelKg),maxFuelKg:fl.maxFuelKg}),setView:v=>{vm=v;mountFlightHud(hud,vm,H);}};
window.__crestlineReady=true;requestAnimationFrame(loop);