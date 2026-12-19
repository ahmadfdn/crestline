import {BASE_ELEVATION_FT,METERS_TO_FEET,MS_TO_KNOTS,computeRefitMods,getAirfieldForSector} from './config.js';
import {clamp,damp,lerp,wrapDeg} from './math.js';
import {computeAirDensityRatio,computeDensityAltitudeFt,computeEffectiveStallKt} from './density-altitude.js';
import {getIcingPowerFactor,stepCarbIcing} from './carb-icing.js';
import {stepWindShear} from './wind-shear.js';
import {applySystemDamage,createInitialDamage,getAirframeOverallPct,gradeTouchdown,stepThermalAndGustDamage} from './damage-systems.js';
import {getRunwayElevationAt,sampleRawHeight} from './alpine-terrain.js';
export {applySystemDamage,createInitialDamage,getAirframeOverallPct};
export function createFlightState(airframe,sortie,sector,refitIds,damageCarry,fuelCarryPct=0.85){
const mods=computeRefitMods(refitIds);
const maxFuelKg=airframe.maxFuelKg+mods.fuelCapAdd;
const fuelKg=Math.round(clamp(maxFuelKg*fuelCarryPct,35,maxFuelKg));
const af=getAirfieldForSector(sector.id);
const startZ=af.centerZ+af.lengthM*0.5+880;
const startY=af.baseY+95;
const startSpeedMs=(airframe.cruiseKt*0.92) / MS_TO_KNOTS;
return {x:af.centerX+35,y:startY,z:startZ,vx:0,vy:-1.1,vz:-startSpeedMs,speedMs:startSpeedMs,speedKt:airframe.cruiseKt*0.92,headingDeg:af.headingDeg,visualYaw:0,pitchRad:-0.025,rollRad:0,throttle:0.62,flaps:0,gearDown:false,carbHeat:false,brakes:false,icingPct:0,engineTempC:108,gLoad:1,slipDeg:0,aoaDeg:2.2,vsFpm:-210,mslFt:BASE_ELEVATION_FT+startY*METERS_TO_FEET,aglFt:260,densityAltFt:10100,stallKt:airframe.stallCleanKt,fuelKg,maxFuelKg,cargoKg:sortie.cargoKg,totalWeightKg:airframe.emptyMassKg+mods.emptyMassAdd+fuelKg+sortie.cargoKg,fuelFlowKgMin:airframe.burnRateKgMin*mods.burnMult*(0.35+0.62*1.05),descentTrimTimer:0,strikeCooldown:4,overheatAccum:0,enginePowerCap:sortie.type==='glide'?0.24:1,windDirDeg:sector.windDirDeg,windKt:sector.baseWindKt,crosswindKt:0,headwindKt:0,draftFpm:0,onGround:false,crashed:false,landed:false,stalling:false,propAngle:0,damage:damageCarry?{...damageCarry}:createInitialDamage(),touchdown:null,sortieTimeSec:0,gustPhase:0,carbIceCleared:false,maxMslFtReached:0,maxWindSeenKt:sector.baseWindKt,damageTakenTotal:0,mods};
}
export function syncDerivedFlightMetrics(fl,afObj,sct,srt){
const field=getAirfieldForSector(sct.id);
fl.mslFt=BASE_ELEVATION_FT+fl.y*METERS_TO_FEET;
fl.densityAltFt=computeDensityAltitudeFt(fl.mslFt,4);
fl.totalWeightKg=Math.max(480,afObj.emptyMassKg+fl.mods.emptyMassAdd+fl.fuelKg+fl.cargoKg);
fl.headingDeg=wrapDeg(field.headingDeg-(fl.visualYaw*180) / Math.PI);
const relWindRad=((fl.windDirDeg-fl.headingDeg)*Math.PI) / 180;
fl.crosswindKt=Math.sin(relWindRad)*fl.windKt;
fl.stallKt=computeEffectiveStallKt(afObj,fl.totalWeightKg,fl.mslFt,fl.flaps,fl.icingPct,fl.mods);
const engH=clamp(fl.damage.engine / 100,0.25,1);
fl.enginePowerCap=Math.min(srt.type==='glide'?0.24:1,engH*getIcingPowerFactor(fl));
const effThr=fl.fuelKg>0.1?Math.min(fl.throttle,fl.enginePowerCap):0;
fl.fuelFlowKgMin=fl.fuelKg>0.1?afObj.burnRateKgMin*fl.mods.burnMult*(0.35+effThr*1.05):0;
}
export function stepFlightPhysics(s,input,airframe,sortie,sector,dt){
if(s.crashed||s.landed) return null;
s.sortieTimeSec+=dt;
const af=getAirfieldForSector(sector.id);
const groundRaw=sampleRawHeight(s.x,s.z,sector.id);
const onRwy=Math.abs(s.x-af.centerX)<=af.widthM*0.56&&Math.abs(s.z-af.centerZ)<=af.lengthM*0.52;
const groundY=onRwy?getRunwayElevationAt(af,s.z):groundRaw;
s.mslFt=BASE_ELEVATION_FT+s.y*METERS_TO_FEET;
s.aglFt=Math.max(0,(s.y-groundY)*METERS_TO_FEET);
s.densityAltFt=computeDensityAltitudeFt(s.mslFt,4);
s.maxMslFtReached=Math.max(s.maxMslFtReached,s.mslFt);
const sigma=computeAirDensityRatio(s.mslFt,4);
const effectiveSigma=lerp(sigma,1,s.mods.densityMitigation);
s.totalWeightKg=Math.max(480,airframe.emptyMassKg+s.mods.emptyMassAdd+s.fuelKg+s.cargoKg);
stepCarbIcing(s,sortie,sector,dt);
if(input.throttleDelta!==0)s.throttle=clamp(s.throttle+input.throttleDelta*dt*0.65,0,1);
const engHealth=clamp(s.damage.engine / 100,0.25,1);
s.enginePowerCap=Math.min(sortie.type==='glide'?0.24:1,engHealth*getIcingPowerFactor(s));
const effThr=s.fuelKg>0.1?Math.min(s.throttle,s.enginePowerCap):0;
s.fuelFlowKgMin=s.fuelKg>0.1?airframe.burnRateKgMin*s.mods.burnMult*(0.35+effThr*1.05):0;
s.fuelKg=Math.max(0,s.fuelKg-(s.fuelFlowKgMin / 60)*dt);
s.engineTempC=damp(s.engineTempC,(72+effThr*126+(s.carbHeat?14:0)+(1-sigma)*28)*s.mods.heatRateMult,0.6,dt);
stepThermalAndGustDamage(s,dt);
const flapAsym=(s.damage.rightFlap-s.damage.leftFlap) / 100;
const flapPull=s.flaps>0?flapAsym*0.22*s.flaps:0;
const ailPull=((100-s.damage.leftAileron) / 100)*0.14;
const authority=clamp(s.speedKt / 55,0.35,1.3);
const targetRoll=clamp(input.roll*0.85+flapPull+ailPull,-1.05,1.05);
s.descentTrimTimer=Math.max(0,s.descentTrimTimer-dt);
const targetPitch=clamp(input.pitch*0.44-(s.descentTrimTimer>0?0.14:0),-0.45,0.48);
if(!s.onGround){
s.rollRad=damp(s.rollRad,targetRoll,4.2*authority,dt);
s.pitchRad=damp(s.pitchRad,targetPitch,3.6*authority,dt);
s.visualYaw+=(-Math.sin(s.rollRad)*0.62+input.yaw*0.38)*authority*dt;
s.slipDeg=clamp((Math.abs(input.yaw)<0.05?Math.sin(s.rollRad)*2.4:input.yaw*14)+flapPull*18,-18,18);
} else {
s.rollRad=damp(s.rollRad,0,8,dt);
s.pitchRad=damp(s.pitchRad,clamp(input.pitch*0.12,-0.05,0.18),6,dt);
s.visualYaw+=input.yaw*0.22*dt;
}
s.headingDeg=wrapDeg(af.headingDeg-(s.visualYaw*180) / Math.PI);
stepWindShear(s,sortie,sector,dt);
s.stallKt=computeEffectiveStallKt(airframe,s.totalWeightKg,s.mslFt,s.flaps,s.icingPct,s.mods);
const thrustAccel=((airframe.maxPowerKw*effectiveSigma*s.mods.thrustMult) / s.totalWeightKg)*22*effThr;
const aeroDrag=s.speedMs*s.speedMs*(0.00205+s.flaps*1.15*0.00055+(s.gearDown&&!airframe.hasSkis?0.6:0)*0.00035);
const netAccel=thrustAccel-aeroDrag-Math.sin(s.pitchRad)*8.4-(s.onGround&&input.brakes?9.5:0);
s.speedMs=clamp(s.speedMs+netAccel*dt,s.onGround?0:18,86);
s.speedKt=s.speedMs*MS_TO_KNOTS;
s.stalling=!s.onGround&&s.speedKt<s.stallKt;
s.aoaDeg=clamp((s.pitchRad*180) / Math.PI+(s.stallKt / Math.max(30,s.speedKt))*4.2,-6,22);
const liftBonus=(1+s.flaps*0.16)*s.mods.liftMult;
const targetVy=s.onGround?0:Math.sin(s.pitchRad)*s.speedMs+(effThr-0.36)*2.4*effectiveSigma*liftBonus+(s.stalling?-((s.stallKt-s.speedKt)*0.38+2.8):0)+s.draftFpm / 196.85;
s.vx=-Math.sin(s.visualYaw)*s.speedMs*Math.cos(s.pitchRad)+(s.crosswindKt / MS_TO_KNOTS)*0.24*(s.onGround?0.05:1);
s.vz=-Math.cos(s.visualYaw)*s.speedMs*Math.cos(s.pitchRad);
s.vy=s.onGround?0:damp(s.vy,targetVy,3.8,dt);
s.vsFpm=s.vy*196.85;
s.gLoad=clamp(1 / Math.max(0.45,Math.cos(s.rollRad))+input.pitch*0.35,0.2,3.4);
s.x+=s.vx*dt;s.y+=s.vy*dt;s.z+=s.vz*dt;
s.propAngle+=dt*(10+effThr*58);
const nowOnRwy=Math.abs(s.x-af.centerX)<=af.widthM*0.56&&Math.abs(s.z-af.centerZ)<=af.lengthM*0.52;
const newGroundY=nowOnRwy?getRunwayElevationAt(af,s.z):sampleRawHeight(s.x,s.z,sector.id);
if(s.y<=newGroundY+2.1){
const sinkFpm=Math.max(0,-s.vsFpm);
const distPastThrM=af.centerZ+af.lengthM*0.5-s.z;
const crabDeg=Math.abs((s.visualYaw*180) / Math.PI);
if(!s.onGround&&nowOnRwy){s.y=newGroundY+2.0; return gradeTouchdown(s,af,airframe,sinkFpm,distPastThrM,crabDeg);}
if(!nowOnRwy){
s.y=newGroundY+2.2;
if(sinkFpm>480||s.speedKt>42){
applySystemDamage(s,'airframe',35);
s.crashed=true;
s.touchdown={grade:'CRASH',sinkFpm:Math.round(sinkFpm),speedKt:Math.round(s.speedKt),offClM:Number((s.x-af.centerX).toFixed(1)),distPastThrM:Math.round(distPastThrM),crabDeg:Math.round(crabDeg),rwyNum:af.rwyNum,icao:af.icao};
return {kind:'crash',reason:'Off-runway mountain terrain impact',touchdown:s.touchdown};
}
}
}
if(s.damage.airframe<=0||getAirframeOverallPct(s.damage)<=0){
s.crashed=true;
return {kind:'crash',reason:'Airframe structural failure (0%)',touchdown:s.touchdown};
}
if(s.fuelKg<=0.05&&(s.onGround||s.aglFt<14)&&!s.landed){
s.crashed=true;
return {kind:'dry_tanks',reason:'Dry tanks — engine flameout short of strip',touchdown:s.touchdown};
}
return null;
}
