import{clamp}from'./math.js';
export const createInitialDamage=()=>({engine:100,leftFlap:100,rightFlap:100,leftAileron:100,gear:100,airframe:100});
export const getAirframeOverallPct=dmg=>Math.round((dmg.engine+dmg.leftFlap+dmg.rightFlap+dmg.leftAileron+dmg.gear+dmg.airframe)/6);
export function applySystemDamage(state,part,raw){
const mult=part==='engine'?state.mods.engArmor:part==='gear'?state.mods.gearArmor:state.mods.frameArmor,amt=Math.round(raw*mult);
state.damage[part]=clamp(state.damage[part]-amt,0,100);state.damageTakenTotal+=amt;return amt;
}
export function stepThermalAndGustDamage(state,dt){
if(state.engineTempC>192){state.overheatAccum+=dt;if(state.overheatAccum>=2){state.overheatAccum=0;applySystemDamage(state,'engine',4);}}
state.strikeCooldown=Math.max(0,state.strikeCooldown-dt);
if(state.windKt>29&&state.aglFt<360&&state.strikeCooldown<=0){state.strikeCooldown=14;applySystemDamage(state,['engine','leftFlap','rightFlap','leftAileron'][Math.floor(state.sortieTimeSec)%4],4);}
}
export function gradeTouchdown(state,field,airframe,sink,past,crab){
const eff=Math.max(0,sink-state.mods.sinkBonusFpm);let grade='GREASER',gearDmg=0,frameDmg=0;
if(eff>760||(!state.gearDown&&!airframe.hasSkis)){grade='CRASH';state.crashed=true;gearDmg=55*state.mods.gearArmor;frameDmg=65*state.mods.frameArmor;}
else if(eff>520){grade='HARD';gearDmg=22*state.mods.gearArmor;frameDmg=12*state.mods.frameArmor;}
else if(eff>330){grade='FIRM';gearDmg=7*state.mods.gearArmor;}
else if(eff>180)grade='SMOOTH';
state.damage.gear=clamp(state.damage.gear-gearDmg,0,100);state.damage.airframe=clamp(state.damage.airframe-frameDmg,0,100);
state.damageTakenTotal+=Math.round(gearDmg+frameDmg);state.onGround=true;
state.touchdown={grade,sinkFpm:Math.round(sink),speedKt:Math.round(state.speedKt),offClM:Number((state.x-field.centerX).toFixed(1)),distPastThrM:Math.round(clamp(past,10,field.lengthM)),crabDeg:Math.round(crab),rwyNum:field.rwyNum,icao:field.icao};
if(!state.crashed){state.landed=true;return{kind:'touchdown',touchdown:state.touchdown};}
return{kind:'crash',reason:!state.gearDown?'Gear up belly impact on cliff strip':`Excessive sink ${Math.round(sink)} fpm`,touchdown:state.touchdown};
}