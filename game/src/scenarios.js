import{SORTIES,getAirfieldForSector}from'./config.js';
import{createCampaign}from'./mission.js';
import{awardRingPoints}from'./scoring-chain.js';
import{syncDerivedFlightMetrics}from'./flight-model.js';
export const BASE_SORTIE_SCORES=[14200,15400,16800,18100,19400,20800,22100,23500,24900,26300,27700,34750];
const gradeOf=score=>score>=18000?'S':score>=14000?'A':'B';
const makeResults=count=>SORTIES.slice(0,count).map((srt,idx)=>({id:srt.id,code:srt.code,name:srt.name,score:BASE_SORTIE_SCORES[idx],grade:gradeOf(BASE_SORTIE_SCORES[idx]),timeSec:144+idx*5,touchdown:null,damageTaken:idx===3?16:3}));
function makeCampaign(seed,sortieIndex,stormSec,refits,count,damageCarry,fuelCarryPct){
const campaign=createCampaign(seed);campaign.sortieIndex=sortieIndex;campaign.stormRemainingSec=stormSec;campaign.installedRefits=refits;
campaign.sortieResults=makeResults(count);campaign.totalScore=campaign.sortieResults.reduce((acc,row)=>acc+row.score,0);campaign.damageCarry=damageCarry;campaign.fuelCarryPct=fuelCarryPct;return campaign;
}
function seedRecorderData(campaign){
campaign.recorderSamples=[];
campaign.recorderEvents=[{t:18,label:'GUST +14',kind:'bad'},{t:46,label:'R4',kind:'neutral'},{t:74,label:'ICE CLR',kind:'good'},{t:108,label:'BINGO',kind:'bad'},{t:142,label:'R10',kind:'neutral'},{t:168,label:'GREASER',kind:'good'}];
for(let t=0;t<=172;t+=4){const p=t/172;campaign.recorderSamples.push({t,altFt:Math.max(9154,10480-p*1240+Math.sin(t*.09)*110-(p>.7?(p-.7)*280:0)),speedKt:98-p*40+Math.cos(t*.12)*5,fuelKg:Math.max(24,180-t*.88)});}
}
export function applyScenario(ctx,shot,stress){
ctx.loadSortie(0);
if(shot==='cover'){
const campaign=makeCampaign(108,11,287,['lean_mix','carb_shield','vortex_gen','oxygen_mask'],11,{engine:74,leftFlap:58,rightFlap:96,leftAileron:92,gear:88,airframe:89},.16);
Object.assign(campaign,{rescuedCount:11,totalRingsCleared:68,totalCleanTurns:41});ctx.setCampaign(campaign);ctx.loadSortie(11);
const state=ctx.getState(),field=getAirfieldForSector(state.sector.id),thrZ=field.centerZ+field.lengthM*.5;
Object.assign(state.flight,{x:field.centerX+8,y:field.baseY+56,z:thrZ+332,pitchRad:-.055,rollRad:-.16,visualYaw:.03,speedKt:88,speedMs:88/1.94384,throttle:.42,flaps:2,gearDown:true,carbHeat:true,icingPct:22,vsFpm:-265,fuelKg:39});
syncDerivedFlightMetrics(state.flight,state.airframe,state.sector,state.sortie);
state.rings.forEach((ring,idx)=>{if(idx<state.rings.length-2)ring.cleared=true;else if(idx===state.rings.length-2)Object.assign(ring,{x:field.centerX+2,y:field.baseY+34,z:thrZ+170});else Object.assign(ring,{x:field.centerX,y:field.baseY+18,z:thrZ+80});});
ctx.world.buildSector(state.sector,state.rings,state.drops);for(let i=0;i<state.rings.length-2;i++)awardRingPoints(state.metrics,state.flight.mods.scoreMult,true);
Object.assign(state.metrics,{calloutText:'ON RAILS! x8',calloutSub:`+${Math.round(4250*state.flight.mods.scoreMult).toLocaleString('en-US')} ON SPEED · 9° BANK`,calloutTimer:4,radioSpeaker:'tenzin',radioLine:'Flare path lit on 27, gusts 34 kt. Bring Seven home.',activeDecision:{kind:'bingo',title:'BINGO FUEL · 39 KG LEFT',desc:'Khangri 27 in sight — reserve thin.',opt1:'STRAIGHT IN (reserve)',opt2:'PRESS ON (+1,200 pts)'}});
ctx.showFlight('chase',.78);
}else if(shot==='cockpit'){
const campaign=makeCampaign(204,3,1458,[],3,{engine:82,leftFlap:92,rightFlap:96,leftAileron:94,gear:90,airframe:91},.44);
ctx.setCampaign(campaign);ctx.loadSortie(3);
const state=ctx.getState(),field=getAirfieldForSector(state.sector.id),thrZ=field.centerZ+field.lengthM*.5;
Object.assign(state.flight,{x:field.centerX-3,y:field.baseY+16.5,z:thrZ+225,pitchRad:-.05,rollRad:.03,visualYaw:-.02,speedKt:74,throttle:.38,flaps:2,gearDown:true,carbHeat:false,icingPct:38,vsFpm:-340});
syncDerivedFlightMetrics(state.flight,state.airframe,state.sector,state.sortie);
state.rings.forEach((ring,idx)=>{ring.cleared=idx<state.rings.length-1;});Object.assign(state.rings[state.rings.length-1],{x:field.centerX,y:field.baseY+12,z:thrZ+95});
ctx.world.buildSector(state.sector,state.rings,state.drops);for(let i=0;i<state.rings.length-1;i++)awardRingPoints(state.metrics,state.flight.mods.scoreMult,true);
Object.assign(state.metrics,{calloutText:'FINAL APPROACH',calloutSub:`SERA RWY 09 · ON GLIDESLOPE · ${Math.round(Math.abs(state.flight.crosswindKt))} KT XW`,calloutTimer:4,radioSpeaker:'lhamo',radioLine:'Snow squall on Sera 09. Flaps-2, heat [H], flare gentle.',activeDecision:{kind:'icing',title:'CARB ICING · 38%',desc:'Temp -8°C — RPM sagging.',opt1:'CARB HEAT ON (-12% pwr)',opt2:'DESCEND (warmer air)'}});
ctx.showFlight('cockpit',.62);
}else if(shot==='ramp'){
const campaign=makeCampaign(108,6,1900,['lean_mix','vortex_gen','carb_shield','oxygen_mask'],6,{engine:64,leftFlap:48,rightFlap:92,leftAileron:88,gear:72,airframe:84},.28);
ctx.setCampaign(campaign);ctx.loadSortie(6);const state=ctx.getState();syncDerivedFlightMetrics(state.flight,state.airframe,state.sector,state.sortie);ctx.showRamp(-1.98,.36);
}else if(shot==='debrief'){
const campaign=makeCampaign(108,11,224,['lean_mix','vortex_gen','carbon_prop','tundra_bush','oxygen_mask'],12,null,.2);
Object.assign(campaign,{outcome:'victory',bestScore:campaign.totalScore,rescuedCount:12,totalRingsCleared:78,totalCleanTurns:48,totalDecisionsMade:8,incidentLog:['CHOMO 36: FIRM 340 fpm, gear 100% -> 95% · LAST WHITEOUT: GREASER 164 fpm']});
['first_touch','greaser','on_rails','centerline','thin_air','ice_breaker','full_pack','clean_bird','drop_zone','half_campaign','all_sorties','refit_nerd','gold_season','chomo_ace','yeti_pilot','twin_crew','storm_runner'].forEach(id=>campaign.unlockedFeats.add(id));
seedRecorderData(campaign);ctx.setCampaign(campaign);ctx.loadSortie(11);
const state=ctx.getState();state.flight.fuelKg=36;state.flight.damageTakenTotal=campaign.sortieResults.reduce((acc,row)=>acc+row.damageTaken,0);
state.flight.touchdown={grade:'GREASER',sinkFpm:164,speedKt:56,offClM:1.2,distPastThrM:88,crabDeg:3,rwyNum:'27'};ctx.showDebrief();
}
if(stress==='extreme'){
const state=ctx.getState();state.campaign.sortieResults=SORTIES.map(srt=>({...srt,score:1249999,grade:'S',timeSec:999,touchdown:null,damageTaken:100}));
state.campaign.totalScore=state.campaign.sortieResults.reduce((acc,row)=>acc+row.score,0);state.campaign.bestScore=state.campaign.totalScore;
state.flight.damage={engine:12,leftFlap:14,rightFlap:12,leftAileron:12,gear:12,airframe:12};state.flight.damageTakenTotal=100;ctx.refreshCurrent();
}else if(stress==='zero'){
const campaign=createCampaign(1);campaign.outcome='zero';ctx.setCampaign(campaign);ctx.loadSortie(0);
const state=ctx.getState();state.flight.fuelKg=0;state.flight.speedKt=0;state.flight.damageTakenTotal=0;ctx.showDebrief();
}
}