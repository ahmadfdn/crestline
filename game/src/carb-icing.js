import {clamp} from './math.js';
export function stepCarbIcing(s,sortie,sector,dt){
const inIceBand=s.mslFt>sector.iceAltFt&&!s.onGround;
if(s.carbHeat){
if(s.icingPct>18&&s.icingPct-dt*11<=18)s.carbIceCleared=true;
s.icingPct=Math.max(0,s.icingPct-dt*11);
} else if(inIceBand){
const rate=sortie.icingRate*1.4*s.mods.iceMult*(sector.precip==='snow'?1.3:1);
s.icingPct=clamp(s.icingPct+dt*rate,0,100);
} else {
s.icingPct=Math.max(0,s.icingPct-dt*1.6);
}
}
export function getIcingPowerFactor(s){
const iceLoss=1-(s.icingPct / 100)*0.28;
const heatPenalty=s.carbHeat?1-s.mods.heatPenalty:1;
return iceLoss*heatPenalty;
}
export function getWindshieldFrostRatio(icingPct){
return clamp((icingPct-8) / 70,0,1);
}
