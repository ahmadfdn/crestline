import{damp}from'./math.js';
export const createFeelState=()=>({shakeAmt:0,fovSurge:0,joltY:0,time:0});
export function triggerFeelPulse(feel,kind,intensity=1){
if(kind==='ring')feel.fovSurge=Math.min(5,feel.fovSurge+3.2*intensity);
else if(kind==='touchdown'){feel.shakeAmt=Math.min(1,.35*intensity);feel.joltY=-.6*intensity;}
else if(kind==='gust')feel.shakeAmt=Math.max(feel.shakeAmt,.14*intensity);
}
export function stepFeel(feel,flight,dt,frozen=false){
feel.time+=dt;if(frozen)return{ox:0,oy:0,fovDelta:0};
feel.shakeAmt=damp(feel.shakeAmt,Math.max(flight.stalling?.24:0,flight.windKt>26?.08:0),5,dt);
feel.fovSurge=damp(feel.fovSurge,0,3.8,dt);feel.joltY=damp(feel.joltY,0,6.5,dt);
return{ox:Math.sin(feel.time*43)*feel.shakeAmt*.22,oy:Math.cos(feel.time*37)*feel.shakeAmt*.16+feel.joltY,fovDelta:feel.fovSurge};
}