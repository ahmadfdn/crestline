import {clamp} from './math.js';
export function createInitialDamage(){
return {engine:100,leftFlap:100,rightFlap:100,leftAileron:100,gear:100,airframe:100};
}
export function getAirframeOverallPct(damage){
return Math.round((damage.engine+damage.leftFlap+damage.rightFlap+damage.leftAileron+damage.gear+damage.airframe) / 6);
}
export function applySystemDamage(s,part,rawAmount){
const mult=part==='engine'?s.mods.engArmor:part==='gear'?s.mods.gearArmor:s.mods.frameArmor;
const amt=Math.round(rawAmount*mult);
s.damage[part]=clamp(s.damage[part]-amt,0,100);
s.damageTakenTotal+=amt;
return amt;
}
export function stepThermalAndGustDamage(s,dt){
if(s.engineTempC>192){
s.overheatAccum+=dt;
if(s.overheatAccum>=2.0){s.overheatAccum=0;applySystemDamage(s,'engine',4);}
}
s.strikeCooldown=Math.max(0,s.strikeCooldown-dt);
if(s.windKt>29&&s.aglFt<360&&s.strikeCooldown<=0){
s.strikeCooldown=14;
const p=['engine','leftFlap','rightFlap','leftAileron'][Math.floor(s.sortieTimeSec)% 4];
applySystemDamage(s,p,4);
}
}
export function gradeTouchdown(s,af,airframe,sinkFpm,distPastThrM,crabDeg){
const effectiveSink=Math.max(0,sinkFpm-s.mods.sinkBonusFpm);
let grade='GREASER',gearDmg=0,frameDmg=0;
if(effectiveSink>760||(!s.gearDown&&!airframe.hasSkis)){
grade='CRASH';s.crashed=true;gearDmg=55*s.mods.gearArmor;frameDmg=65*s.mods.frameArmor;
} else if(effectiveSink>520){
grade='HARD';gearDmg=22*s.mods.gearArmor;frameDmg=12*s.mods.frameArmor;
} else if(effectiveSink>330){
grade='FIRM';gearDmg=7*s.mods.gearArmor;
} else if(effectiveSink>180){
grade='SMOOTH';
}
s.damage.gear=clamp(s.damage.gear-gearDmg,0,100);
s.damage.airframe=clamp(s.damage.airframe-frameDmg,0,100);
s.damageTakenTotal+=Math.round(gearDmg+frameDmg);
s.onGround=true;
s.touchdown={grade,sinkFpm:Math.round(sinkFpm),speedKt:Math.round(s.speedKt),offClM:Number((s.x-af.centerX).toFixed(1)),distPastThrM:Math.round(clamp(distPastThrM,10,af.lengthM)),crabDeg:Math.round(crabDeg),rwyNum:af.rwyNum,icao:af.icao};
if(!s.crashed){s.landed=true; return {kind:'touchdown',touchdown:s.touchdown};}
return {kind:'crash',reason:!s.gearDown?'Gear up belly impact on cliff strip':`Excessive sink ${Math.round(sinkFpm)} fpm`,touchdown:s.touchdown};
}
