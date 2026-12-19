import {clamp,lerp} from './math.js';
import {getRidgeDraftFpm} from './alpine-terrain.js';
export function stepWindShear(s,sortie,sector,dt){
s.gustPhase+=dt*0.9;
const gustWave=Math.sin(s.gustPhase)*0.5+Math.sin(s.gustPhase*2.3+1.1)*0.5;
s.windKt=Math.max(4,lerp(sector.baseWindKt,sortie.gustKt,clamp(0.5+gustWave*0.5,0,1))*s.mods.gustMult);
s.maxWindSeenKt=Math.max(s.maxWindSeenKt,s.windKt);
const relWindRad=((s.windDirDeg-s.headingDeg)*Math.PI) / 180;
s.crosswindKt=Math.sin(relWindRad)*s.windKt;
s.headwindKt=Math.cos(relWindRad)*s.windKt;
s.draftFpm=s.onGround?0:getRidgeDraftFpm(s.x,s.z,sector.id,s.windKt);
}
