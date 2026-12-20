import{getAirfieldForSector}from'./config.js';
import{mulberry32}from'./math.js';
import{sampleRawHeight}from'./alpine-terrain.js';
import{awardRingPoints,DISCIPLINE_TIERS,getDisciplineTier,reconcileSortieScore}from'./scoring-chain.js';
export{DISCIPLINE_TIERS,getDisciplineTier,reconcileSortieScore};
export function generateSortieRings(sortie,sector,seed=9001){
const rng=mulberry32(seed+sortie.id*97),field=getAirfieldForSector(sector.id),thrZ=field.centerZ+field.lengthM*.5,rings=[];
for(let i=0;i<sortie.ringCount;i++){
const t=(i+1)/(sortie.ringCount+.35),z=thrZ+125+(1-t)*760,last=i===sortie.ringCount-1;
const x=field.centerX+Math.sin(t*Math.PI*1.45+sortie.id*.6)*(10+(1-t)*42)+(last?0:(rng()-.5)*14);
const y=Math.max(sampleRawHeight(x,z,sector.id)+26,field.baseY+(z-thrZ)*.088+14+(last?-6:(rng()-.5)*18));
rings.push({id:i+1,x:last?field.centerX:x,y:last?field.baseY+20:y,z:last?thrZ+120:z,radius:19,speedBand:sortie.speedBand,cleared:false,onSpeed:false});
}
return rings;
}
export function generateDropZones(sortie,sector,seed=404){
if(sortie.type!=='drop')return[];
const rng=mulberry32(seed+sortie.id*31),field=getAirfieldForSector(sector.id);
return[0,1,2].map(i=>{const z=field.centerZ+320+i*210,x=field.centerX+(i%2?-42:46)+(rng()-.5)*16;return{id:i+1,x,y:sampleRawHeight(x,z,sector.id)+1.5,z,radius:42,delivered:false};});
}
export const createCampaign=(seed=108)=>({seed,airframeIndex:0,sortieIndex:0,stormRemainingSec:3840,totalScore:0,bestScore:0,totalRingsCleared:0,totalCleanTurns:0,totalDecisionsMade:0,rescuedCount:0,installedRefits:[],unlockedFeats:new Set(),sortieResults:[],incidentLog:[],recorderSamples:[],recorderEvents:[],damageCarry:null,fuelCarryPct:.85,outcome:'zero'});
export const createRunMetrics=sortie=>({sortieScore:0,ringPoints:0,speedGateBonus:0,turnBonus:0,dropPoints:0,landingBonus:0,disciplineStreak:0,bestTierIndex:0,cleanTurns:0,cleanTurnAccum:0,ringsCleared:0,ringsOnSpeed:0,dropsDelivered:0,activeDecision:null,decisionResolvedCount:0,lastSampleSec:-1,calloutText:'',calloutSub:'',calloutTimer:0,radioSpeaker:'tenzin',radioLine:sortie.radioBrief});
export function checkRingPass(flight,rings,metrics,campaign,onSnd,onBurst){
const pad=flight.mods.ringPadM??0;
for(const ring of rings){
if(ring.cleared||Math.hypot(flight.x-ring.x,flight.y-ring.y,flight.z-ring.z)>ring.radius+9+pad)continue;
ring.cleared=true;campaign.totalRingsCleared++;
const inBand=flight.speedKt>=ring.speedBand[0]-flight.mods.speedPadKt&&flight.speedKt<=ring.speedBand[1]+flight.mods.speedPadKt;
ring.onSpeed=inBand;const{gained,nextMult}=awardRingPoints(metrics,flight.mods.scoreMult,inBand);
Object.assign(metrics,{calloutText:inBand?`ON RAILS! x${nextMult}`:'RING CLEARED',calloutSub:`+${gained.toLocaleString('en-US')} ${inBand?'ON SPEED':'PASS'}`,calloutTimer:2.6});
campaign.recorderEvents.push({t:flight.sortieTimeSec,label:`R${ring.id}`,kind:inBand?'good':'neutral'});
onBurst?.({x:ring.x,y:ring.y,z:ring.z});onSnd?.('ring');return ring;
}
return null;
}
export function triggerDrop(flight,drops,metrics,campaign,onSnd){
for(const drop of drops){
if(drop.delivered||Math.hypot(flight.x-drop.x,flight.z-drop.z)>drop.radius+55||flight.aglFt>450)continue;
drop.delivered=true;metrics.dropsDelivered++;const pts=Math.round(1800*flight.mods.scoreMult);
metrics.dropPoints+=pts;reconcileSortieScore(metrics);
Object.assign(metrics,{calloutText:'CRATE ON TARGET',calloutSub:`+${pts.toLocaleString('en-US')} AIRDROP`,calloutTimer:2.5});
campaign.unlockedFeats.add('drop_zone');campaign.recorderEvents.push({t:flight.sortieTimeSec,label:'DROP',kind:'good'});onSnd?.('drop');return drop;
}
return null;
}
export const evaluateSeasonGrade=camp=>{const count=camp.sortieResults.length;return count>=12&&camp.totalScore>=220000?'S':count>=9&&camp.totalScore>=145000?'A':count>=5?'B':'C';};