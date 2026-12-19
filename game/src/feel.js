import {damp} from './math.js';
export function createFeelState(){
return {shakeAmt:0,fovSurge:0,joltY:0,time:0};
}
export function triggerFeelPulse(feel,kind,intensity=1){
if(kind==='ring')feel.fovSurge=Math.min(5,feel.fovSurge+3.2*intensity);
else if(kind==='touchdown'){feel.shakeAmt=Math.min(1,0.35*intensity);feel.joltY=-0.6*intensity;}
else if(kind==='gust')feel.shakeAmt=Math.max(feel.shakeAmt,0.14*intensity);
}
export function stepFeel(feel,flight,dt,frozen=false){
feel.time+=dt;
if(frozen) return {ox:0,oy:0,fovDelta:0};
const stallBuffet=flight.stalling?0.24:0;
const gustBuzz=flight.windKt>26?0.08:0;
feel.shakeAmt=damp(feel.shakeAmt,Math.max(stallBuffet,gustBuzz),5,dt);
feel.fovSurge=damp(feel.fovSurge,0,3.8,dt);
feel.joltY=damp(feel.joltY,0,6.5,dt);
return {
ox:Math.sin(feel.time*43)*feel.shakeAmt*0.22,
oy:Math.cos(feel.time*37)*feel.shakeAmt*0.16+feel.joltY,
fovDelta:feel.fovSurge,
};
}
