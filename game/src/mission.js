import {getAirfieldForSector} from './config.js';
import {mulberry32} from './math.js';
import {sampleRawHeight} from './alpine-terrain.js';
import {awardRingPoints,DISCIPLINE_TIERS,getDisciplineTier,reconcileSortieScore} from './scoring-chain.js';
export {DISCIPLINE_TIERS,getDisciplineTier,reconcileSortieScore};
export function generateSortieRings(sortie,sector,seed=9001){
const rng=mulberry32(seed+sortie.id*97);
const af=getAirfieldForSector(sector.id);
const thrZ=af.centerZ+af.lengthM*0.5;
const rings=[];
for(let i=0;i<sortie.ringCount;i++){
const t=(i+1) / (sortie.ringCount+0.35);
const z=thrZ+125+(1-t)*760;
const x=af.centerX+Math.sin(t*Math.PI*1.45+sortie.id*0.6)*(10+(1-t)*42)+(i===sortie.ringCount-1?0:(rng()-0.5)*14);
const groundY=sampleRawHeight(x,z,sector.id);
const glideY=af.baseY+(z-thrZ)*0.088+14;
const y=Math.max(groundY+26,glideY+(i===sortie.ringCount-1?-6:(rng()-0.5)*18));
rings.push({id:i+1,x:i===sortie.ringCount-1?af.centerX:x,y:i===sortie.ringCount-1?af.baseY+20:y,z:i===sortie.ringCount-1?thrZ+120:z,radius:19,speedBand:sortie.speedBand,cleared:false,onSpeed:false});
}
return rings;
}
export function generateDropZones(sortie,sector,seed=404){
if(sortie.type!=='drop') return [];
const rng=mulberry32(seed+sortie.id*31);
const af=getAirfieldForSector(sector.id);
return [0,1,2].map((i)=>{
const z=af.centerZ+320+i*210;
const x=af.centerX+(i % 2===0?-42:46)+(rng()-0.5)*16;
return {id:i+1,x,y:sampleRawHeight(x,z,sector.id)+1.5,z,radius:42,delivered:false};
});
}
export function createCampaign(seed=108){
return {seed,airframeIndex:0,sortieIndex:0,stormRemainingSec:64*60,totalScore:0,bestScore:0,totalRingsCleared:0,totalCleanTurns:0,totalDecisionsMade:0,rescuedCount:0,installedRefits:[],unlockedFeats: new Set(),sortieResults:[],incidentLog:[],recorderSamples:[],recorderEvents:[],damageCarry:null,fuelCarryPct:0.85,outcome:'zero'};
}
export function createRunMetrics(sortie){
return {sortieScore:0,ringPoints:0,speedGateBonus:0,turnBonus:0,dropPoints:0,landingBonus:0,disciplineStreak:0,bestTierIndex:0,cleanTurns:0,cleanTurnAccum:0,ringsCleared:0,ringsOnSpeed:0,dropsDelivered:0,activeDecision:null,decisionResolvedCount:0,lastSampleSec:-1,calloutText:'',calloutSub:'',calloutTimer:0,radioSpeaker:'tenzin',radioLine:sortie.radioBrief};
}
export function checkRingPass(flight,rings,metrics,campaign,onSound,onBurst){
const pad=flight.mods.ringPadM??0;
for(const r of rings){
if(r.cleared)continue;
const dist=Math.hypot(flight.x-r.x,flight.y-r.y,flight.z-r.z);
if(dist<=r.radius+9+pad){
r.cleared=true;
campaign.totalRingsCleared+=1;
const inBand=flight.speedKt>=r.speedBand[0]-flight.mods.speedPadKt&&flight.speedKt<=r.speedBand[1]+flight.mods.speedPadKt;
r.onSpeed=inBand;
const {gained,nextMult}=awardRingPoints(metrics,flight.mods.scoreMult,inBand);
metrics.calloutText=inBand?`ON RAILS! x${nextMult}`:'RING CLEARED';
metrics.calloutSub=`+${gained.toLocaleString('en-US')} ${inBand ? 'ON SPEED' : 'PASS'}`;
metrics.calloutTimer=2.6;
campaign.recorderEvents.push({t:flight.sortieTimeSec,label:`R${r.id}`,kind:inBand?'good':'neutral'});
onBurst?.({x:r.x,y:r.y,z:r.z});
onSound?.('ring');
return r;
}
}
return null;
}
export function triggerDrop(flight,drops,metrics,campaign,onSound){
for(const d of drops){
if(d.delivered)continue;
if(Math.hypot(flight.x-d.x,flight.z-d.z)<=d.radius+55&&flight.aglFt<=450){
d.delivered=true;
metrics.dropsDelivered+=1;
const pts=Math.round(1800*flight.mods.scoreMult);
metrics.dropPoints+=pts;
reconcileSortieScore(metrics);
metrics.calloutText='CRATE ON TARGET';
metrics.calloutSub=`+${pts.toLocaleString('en-US')} AIRDROP`;
metrics.calloutTimer=2.5;
campaign.unlockedFeats.add('drop_zone');
campaign.recorderEvents.push({t:flight.sortieTimeSec,label:'DROP',kind:'good'});
onSound?.('drop');
return d;
}
}
return null;
}
export function evaluateSeasonGrade(campaign){
const cleared=campaign.sortieResults.length;
if(cleared>=8&&campaign.totalScore>=160000) return 'S';
if(cleared>=6&&campaign.totalScore>=95000) return 'A';
if(cleared>=3) return 'B';
return 'C';
}
