import{SORTIES,getAirfieldForSector}from'./config.js';
import{createCampaign}from'./mission.js';
import{awardRingPoints}from'./scoring-chain.js';
import{syncDerivedFlightMetrics}from'./flight-model.js';
export const BASE_SORTIE_SCORES=[14200,15400,16800,18100,19400,20800,22100,23500,24900,26300,27700,34750];
const gO=sc=>sc>=18000?'S':sc>=14000?'A':'B';
const mkR=n=>SORTIES.slice(0,n).map((s,i)=>({id:s.id,code:s.code,name:s.name,score:BASE_SORTIE_SCORES[i],grade:gO(BASE_SORTIE_SCORES[i]),timeSec:144+i*5,touchdown:null,damageTaken:i===3?16:3}));
const mkC=(sd,si,st,rf,n,dm,fp)=>{const c=createCampaign(sd);c.sortieIndex=si;c.stormRemainingSec=st;c.installedRefits=rf;c.sortieResults=mkR(n);c.totalScore=c.sortieResults.reduce((a,r)=>a+r.score,0);c.damageCarry=dm;c.fuelCarryPct=fp;return c;};
function demoRec(c){
c.recorderSamples=[];
c.recorderEvents=[{t:18,label:'GUST +14',kind:'bad'},{t:46,label:'R4',kind:'neutral'},{t:74,label:'ICE CLR',kind:'good'},{t:108,label:'BINGO',kind:'bad'},{t:142,label:'R10',kind:'neutral'},{t:168,label:'GREASER',kind:'good'}];
for(let t=0;t<=172;t+=4){const p=t/172;c.recorderSamples.push({t,altFt:Math.max(9154,10480-p*1240+Math.sin(t*.09)*110-(p>.7?(p-.7)*280:0)),speedKt:98-p*40+Math.cos(t*.12)*5,fuelKg:Math.max(24,180-t*.88)});}
}
export function applyScenario(ctx,shot,stress){
ctx.loadSortie(0);
if(shot==='cover'){
const c=mkC(108,11,287,['lean_mix','carb_shield','vortex_gen','oxygen_mask'],11,{engine:74,leftFlap:58,rightFlap:96,leftAileron:92,gear:88,airframe:89},.16);
c.rescuedCount=11;c.totalRingsCleared=68;c.totalCleanTurns=41;ctx.setCampaign(c);ctx.loadSortie(11);
const s=ctx.getState(),af=getAirfieldForSector(s.sector.id),tz=af.centerZ+af.lengthM*.5;
Object.assign(s.flight,{x:af.centerX+8,y:af.baseY+56,z:tz+332,pitchRad:-.055,rollRad:-.16,visualYaw:.03,speedKt:88,speedMs:88/1.94384,throttle:.42,flaps:2,gearDown:true,carbHeat:true,icingPct:22,vsFpm:-265,fuelKg:39});
syncDerivedFlightMetrics(s.flight,s.airframe,s.sector,s.sortie);
s.rings.forEach((r,i)=>{if(i<s.rings.length-2)r.cleared=true;else if(i===s.rings.length-2)Object.assign(r,{x:af.centerX+2,y:af.baseY+34,z:tz+170});else Object.assign(r,{x:af.centerX,y:af.baseY+18,z:tz+80});});
ctx.world.buildSector(s.sector,s.rings,s.drops);for(let i=0;i<s.rings.length-2;i++)awardRingPoints(s.metrics,s.flight.mods.scoreMult,true);
Object.assign(s.metrics,{calloutText:'ON RAILS! x8',calloutSub:`+${Math.round(4250*s.flight.mods.scoreMult).toLocaleString('en-US')} ON SPEED · 9° BANK`,calloutTimer:4,radioSpeaker:'tenzin',radioLine:'Flare path lit on 27, gusts 34 kt. Bring Seven home.',activeDecision:{kind:'bingo',title:'BINGO FUEL · 39 KG LEFT',desc:'Khangri 27 in sight — reserve thin.',opt1:'STRAIGHT IN (reserve)',opt2:'PRESS ON (+1,200 pts)'}});
ctx.showFlight('chase',.78);
}else if(shot==='cockpit'){
const c=mkC(204,3,1458,[],3,{engine:82,leftFlap:92,rightFlap:96,leftAileron:94,gear:90,airframe:91},.44);
ctx.setCampaign(c);ctx.loadSortie(3);
const s=ctx.getState(),af=getAirfieldForSector(s.sector.id),tz=af.centerZ+af.lengthM*.5;
Object.assign(s.flight,{x:af.centerX-3,y:af.baseY+16.5,z:tz+225,pitchRad:-.05,rollRad:.03,visualYaw:-.02,speedKt:74,throttle:.38,flaps:2,gearDown:true,carbHeat:false,icingPct:38,vsFpm:-340});
syncDerivedFlightMetrics(s.flight,s.airframe,s.sector,s.sortie);
s.rings.forEach((r,i)=>{r.cleared=i<s.rings.length-1;});Object.assign(s.rings[s.rings.length-1],{x:af.centerX,y:af.baseY+12,z:tz+95});
ctx.world.buildSector(s.sector,s.rings,s.drops);for(let i=0;i<s.rings.length-1;i++)awardRingPoints(s.metrics,s.flight.mods.scoreMult,true);
Object.assign(s.metrics,{calloutText:'FINAL APPROACH',calloutSub:`SERA RWY 09 · ON GLIDESLOPE · ${Math.round(Math.abs(s.flight.crosswindKt))} KT XW`,calloutTimer:4,radioSpeaker:'lhamo',radioLine:'Snow squall on Sera 09. Flaps-2, heat [H], flare gentle.',activeDecision:{kind:'icing',title:'CARB ICING · 38%',desc:'Temp -8°C — RPM sagging.',opt1:'CARB HEAT ON (-12% pwr)',opt2:'DESCEND (warmer air)'}});
ctx.showFlight('cockpit',.62);
}else if(shot==='ramp'){
const c=mkC(108,6,1900,['lean_mix','vortex_gen','carb_shield','oxygen_mask'],6,{engine:64,leftFlap:48,rightFlap:92,leftAileron:88,gear:72,airframe:84},.28);
ctx.setCampaign(c);ctx.loadSortie(6);const s=ctx.getState();syncDerivedFlightMetrics(s.flight,s.airframe,s.sector,s.sortie);ctx.showRamp(-1.98,.36);
}else if(shot==='debrief'){
const c=mkC(108,11,224,['lean_mix','vortex_gen','carbon_prop','tundra_bush','oxygen_mask'],12,null,.2);
Object.assign(c,{outcome:'victory',bestScore:c.totalScore,rescuedCount:12,totalRingsCleared:78,totalCleanTurns:48,totalDecisionsMade:8,incidentLog:['CHOMO 36: FIRM 340 fpm, gear 100% -> 95% · LAST WHITEOUT: GREASER 164 fpm']});
['first_touch','greaser','on_rails','centerline','thin_air','ice_breaker','full_pack','clean_bird','drop_zone','half_campaign','all_sorties','refit_nerd','gold_season','chomo_ace','yeti_pilot','twin_crew','storm_runner'].forEach(id=>c.unlockedFeats.add(id));
demoRec(c);ctx.setCampaign(c);ctx.loadSortie(11);
const s=ctx.getState();s.flight.fuelKg=36;s.flight.damageTakenTotal=c.sortieResults.reduce((a,r)=>a+r.damageTaken,0);
s.flight.touchdown={grade:'GREASER',sinkFpm:164,speedKt:56,offClM:1.2,distPastThrM:88,crabDeg:3,rwyNum:'27'};ctx.showDebrief();
}
if(stress==='extreme'){
const s=ctx.getState();s.campaign.sortieResults=SORTIES.map(st=>({...st,score:1249999,grade:'S',timeSec:999,touchdown:null,damageTaken:100}));
s.campaign.totalScore=s.campaign.sortieResults.reduce((a,r)=>a+r.score,0);s.campaign.bestScore=s.campaign.totalScore;
s.flight.damage={engine:12,leftFlap:14,rightFlap:12,leftAileron:12,gear:12,airframe:12};s.flight.damageTakenTotal=100;ctx.refreshCurrent();
}else if(stress==='zero'){
const c=createCampaign(1);c.outcome='zero';ctx.setCampaign(c);ctx.loadSortie(0);
const s=ctx.getState();s.flight.fuelKg=0;s.flight.speedKt=0;s.flight.damageTakenTotal=0;ctx.showDebrief();
}
}