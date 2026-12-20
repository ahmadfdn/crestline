import{BASE_ELEVATION_FT,METERS_TO_FEET,MS_TO_KNOTS,computeRefitMods,getAirfieldForSector}from'./config.js';
import{clamp,damp,lerp,wrapDeg}from'./math.js';
import{computeAirDensityRatio,computeDensityAltitudeFt,computeEffectiveStallKt}from'./density-altitude.js';
import{getIcingPowerFactor,stepCarbIcing}from'./carb-icing.js';
import{stepWindShear}from'./wind-shear.js';
import{applySystemDamage,createInitialDamage,getAirframeOverallPct,gradeTouchdown,stepThermalAndGustDamage}from'./damage-systems.js';
import{getRunwayElevationAt,sampleRawHeight}from'./alpine-terrain.js';
export{applySystemDamage,createInitialDamage,getAirframeOverallPct};
export function createFlightState(af0,srt,sct,refits,dmgCarry,fuelPct=.85){
const mods=computeRefitMods(refits),maxF=af0.maxFuelKg+mods.fuelCapAdd,fuelKg=Math.round(clamp(maxF*fuelPct,35,maxF));
const af=getAirfieldForSector(sct.id),sZ=af.centerZ+af.lengthM*.5+880,sY=af.baseY+95,sp=(af0.cruiseKt*.92)/MS_TO_KNOTS;
return{x:af.centerX+35,y:sY,z:sZ,vx:0,vy:-1.1,vz:-sp,speedMs:sp,speedKt:af0.cruiseKt*.92,headingDeg:af.headingDeg,visualYaw:0,pitchRad:-.025,rollRad:0,throttle:.62,flaps:0,gearDown:false,carbHeat:false,brakes:false,icingPct:0,engineTempC:108,gLoad:1,slipDeg:0,aoaDeg:2.2,vsFpm:-210,mslFt:BASE_ELEVATION_FT+sY*METERS_TO_FEET,aglFt:260,densityAltFt:10100,stallKt:af0.stallCleanKt,fuelKg,maxFuelKg:maxF,cargoKg:srt.cargoKg,totalWeightKg:af0.emptyMassKg+mods.emptyMassAdd+fuelKg+srt.cargoKg,fuelFlowKgMin:af0.burnRateKgMin*mods.burnMult*1.001,descentTrimTimer:0,strikeCooldown:4,overheatAccum:0,enginePowerCap:srt.type==='glide'?.24:1,windDirDeg:sct.windDirDeg,windKt:sct.baseWindKt,crosswindKt:0,headwindKt:0,draftFpm:0,onGround:false,crashed:false,landed:false,stalling:false,propAngle:0,damage:dmgCarry?{...dmgCarry}:createInitialDamage(),touchdown:null,sortieTimeSec:0,gustPhase:0,carbIceCleared:false,maxMslFtReached:0,maxWindSeenKt:sct.baseWindKt,damageTakenTotal:0,mods};
}
export function syncDerivedFlightMetrics(f,af0,sct,srt){
const af=getAirfieldForSector(sct.id);
f.mslFt=BASE_ELEVATION_FT+f.y*METERS_TO_FEET;f.densityAltFt=computeDensityAltitudeFt(f.mslFt,4);
f.totalWeightKg=Math.max(480,af0.emptyMassKg+f.mods.emptyMassAdd+f.fuelKg+f.cargoKg);
f.headingDeg=wrapDeg(af.headingDeg-f.visualYaw*57.2958);
f.crosswindKt=Math.sin((f.windDirDeg-f.headingDeg)*.017453)*f.windKt;
f.stallKt=computeEffectiveStallKt(af0,f.totalWeightKg,f.mslFt,f.flaps,f.icingPct,f.mods);
f.enginePowerCap=Math.min(srt.type==='glide'?.24:1,clamp(f.damage.engine/100,.25,1)*getIcingPowerFactor(f));
const eT=f.fuelKg>.1?Math.min(f.throttle,f.enginePowerCap):0;
f.fuelFlowKgMin=f.fuelKg>.1?af0.burnRateKgMin*f.mods.burnMult*(.35+eT*1.05):0;
}
export function stepFlightPhysics(s,inp,af0,srt,sct,dt){
if(s.crashed||s.landed)return null;s.sortieTimeSec+=dt;
const af=getAirfieldForSector(sct.id),gR=sampleRawHeight(s.x,s.z,sct.id);
const onR=Math.abs(s.x-af.centerX)<=af.widthM*.56&&Math.abs(s.z-af.centerZ)<=af.lengthM*.52;
const gY=onR?getRunwayElevationAt(af,s.z):gR;
s.mslFt=BASE_ELEVATION_FT+s.y*METERS_TO_FEET;s.aglFt=Math.max(0,(s.y-gY)*METERS_TO_FEET);
s.densityAltFt=computeDensityAltitudeFt(s.mslFt,4);s.maxMslFtReached=Math.max(s.maxMslFtReached,s.mslFt);
const sig=computeAirDensityRatio(s.mslFt,4),eSig=lerp(sig,1,s.mods.densityMitigation);
s.totalWeightKg=Math.max(480,af0.emptyMassKg+s.mods.emptyMassAdd+s.fuelKg+s.cargoKg);
stepCarbIcing(s,srt,sct,dt);
if(inp.throttleDelta)s.throttle=clamp(s.throttle+inp.throttleDelta*dt*.65,0,1);
s.enginePowerCap=Math.min(srt.type==='glide'?.24:1,clamp(s.damage.engine/100,.25,1)*getIcingPowerFactor(s));
const eT=s.fuelKg>.1?Math.min(s.throttle,s.enginePowerCap):0;
s.fuelFlowKgMin=s.fuelKg>.1?af0.burnRateKgMin*s.mods.burnMult*(.35+eT*1.05):0;
s.fuelKg=Math.max(0,s.fuelKg-(s.fuelFlowKgMin/60)*dt);
s.engineTempC=damp(s.engineTempC,(72+eT*126+(s.carbHeat?14:0)+(1-sig)*28)*s.mods.heatRateMult,.6,dt);
stepThermalAndGustDamage(s,dt);
const fP=s.flaps?((s.damage.rightFlap-s.damage.leftFlap)/100)*.22*s.flaps:0,aP=((100-s.damage.leftAileron)/100)*.14,au=clamp(s.speedKt/55,.35,1.3);
const tR=clamp(inp.roll*.85+fP+aP,-1.05,1.05);s.descentTrimTimer=Math.max(0,s.descentTrimTimer-dt);
const tP=clamp(inp.pitch*.44-(s.descentTrimTimer>0?.14:0),-.45,.48);
if(!s.onGround){s.rollRad=damp(s.rollRad,tR,4.2*au,dt);s.pitchRad=damp(s.pitchRad,tP,3.6*au,dt);s.visualYaw+=(-Math.sin(s.rollRad)*.62+inp.yaw*.38)*au*dt;s.slipDeg=clamp((Math.abs(inp.yaw)<.05?Math.sin(s.rollRad)*2.4:inp.yaw*14)+fP*18,-18,18);}
else{s.rollRad=damp(s.rollRad,0,8,dt);s.pitchRad=damp(s.pitchRad,clamp(inp.pitch*.12,-.05,.18),6,dt);s.visualYaw+=inp.yaw*.22*dt;}
s.headingDeg=wrapDeg(af.headingDeg-s.visualYaw*57.2958);stepWindShear(s,srt,sct,dt);
s.stallKt=computeEffectiveStallKt(af0,s.totalWeightKg,s.mslFt,s.flaps,s.icingPct,s.mods);
const tA=((af0.maxPowerKw*eSig*s.mods.thrustMult)/s.totalWeightKg)*22*eT,dr=s.speedMs*s.speedMs*(.00205+s.flaps*.0006325+(s.gearDown&&!af0.hasSkis?.00021:0));
s.speedMs=clamp(s.speedMs+(tA-dr-Math.sin(s.pitchRad)*8.4-(s.onGround&&inp.brakes?9.5:0))*dt,s.onGround?0:18,86);
s.speedKt=s.speedMs*MS_TO_KNOTS;s.stalling=!s.onGround&&s.speedKt<s.stallKt;
s.aoaDeg=clamp(s.pitchRad*57.2958+(s.stallKt/Math.max(30,s.speedKt))*4.2,-6,22);
const tVy=s.onGround?0:Math.sin(s.pitchRad)*s.speedMs+(eT-.36)*2.4*eSig*(1+s.flaps*.16)*s.mods.liftMult+(s.stalling?-((s.stallKt-s.speedKt)*.38+2.8):0)+s.draftFpm/196.85;
s.vx=-Math.sin(s.visualYaw)*s.speedMs*Math.cos(s.pitchRad)+(s.crosswindKt/MS_TO_KNOTS)*.24*(s.onGround?.05:1);
s.vz=-Math.cos(s.visualYaw)*s.speedMs*Math.cos(s.pitchRad);s.vy=s.onGround?0:damp(s.vy,tVy,3.8,dt);s.vsFpm=s.vy*196.85;
s.gLoad=clamp(1/Math.max(.45,Math.cos(s.rollRad))+inp.pitch*.35,.2,3.4);
s.x+=s.vx*dt;s.y+=s.vy*dt;s.z+=s.vz*dt;s.propAngle+=dt*(10+eT*58);
const nR=Math.abs(s.x-af.centerX)<=af.widthM*.56&&Math.abs(s.z-af.centerZ)<=af.lengthM*.52,nG=nR?getRunwayElevationAt(af,s.z):sampleRawHeight(s.x,s.z,sct.id);
if(s.y<=nG+2.1){
const sk=Math.max(0,-s.vsFpm),pa=af.centerZ+af.lengthM*.5-s.z,cr=Math.abs(s.visualYaw*57.2958);
if(!s.onGround&&nR){s.y=nG+2;return gradeTouchdown(s,af,af0,sk,pa,cr);}
if(!nR){s.y=nG+2.2;if(sk>480||s.speedKt>42){applySystemDamage(s,'airframe',35);s.crashed=true;s.touchdown={grade:'CRASH',sinkFpm:Math.round(sk),speedKt:Math.round(s.speedKt),offClM:Number((s.x-af.centerX).toFixed(1)),distPastThrM:Math.round(pa),crabDeg:Math.round(cr),rwyNum:af.rwyNum,icao:af.icao};return{kind:'crash',reason:'Off-runway mountain terrain impact',touchdown:s.touchdown};}}
}
if(s.damage.airframe<=0||getAirframeOverallPct(s.damage)<=0){s.crashed=true;return{kind:'crash',reason:'Airframe structural failure (0%)',touchdown:s.touchdown};}
if(s.fuelKg<=.05&&(s.onGround||s.aglFt<14)&&!s.landed){s.crashed=true;return{kind:'dry_tanks',reason:'Dry tanks — engine flameout short of strip',touchdown:s.touchdown};}
return null;
}