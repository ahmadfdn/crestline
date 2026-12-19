import {getAirfieldForSector} from './config.js';
import {clamp} from './math.js';
export function drawMiniChart(canvas,flight,sector,rings,stormRatio){
const ctx=canvas.getContext('2d'),s=canvas.width,c=s / 2,r=c-3;
ctx.clearRect(0,0,s,s);
ctx.save();ctx.beginPath();ctx.arc(c,c,r,0,Math.PI*2);ctx.clip();
const bg=ctx.createRadialGradient(c,c,6,c,c,r);bg.addColorStop(0,'#2a4d5c');bg.addColorStop(1,'#162836');
ctx.fillStyle=bg;ctx.fillRect(0,0,s,s);
ctx.strokeStyle='rgba(200,224,232,0.22)';ctx.lineWidth=1;
for(const cr of[r*0.35,r*0.65,r*0.92]){ctx.beginPath();ctx.arc(c,c,cr,0,Math.PI*2);ctx.stroke();}
const stormY=Math.max(10,-8+stormRatio*s*0.44);
ctx.fillStyle='rgba(84,62,138,0.58)';ctx.fillRect(0,0,s,stormY);
ctx.strokeStyle='#f0a435';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,stormY);ctx.lineTo(s,stormY);ctx.stroke();
const scale=0.044,mapPt=(wx,wz)=>({x:c+(wx-flight.x)*scale,y:c+(wz-flight.z)*scale});
const af=getAirfieldForSector(sector.id),p1=mapPt(af.centerX,af.centerZ-af.lengthM*0.5),p2=mapPt(af.centerX,af.centerZ+af.lengthM*0.5);
ctx.strokeStyle='#f4ede0';ctx.lineWidth=3.5;ctx.beginPath();ctx.moveTo(p1.x,p1.y);ctx.lineTo(p2.x,p2.y);ctx.stroke();
for(const rg of rings){if(rg.cleared)continue; const rp=mapPt(rg.x,rg.z);ctx.fillStyle='#f4a632';ctx.beginPath();ctx.arc(rp.x,rp.y,2.8,0,Math.PI*2);ctx.fill();}
ctx.translate(c,c);ctx.rotate(-flight.visualYaw);
ctx.fillStyle='#ff6b35';ctx.strokeStyle='#fff';ctx.lineWidth=1.1;
ctx.beginPath();ctx.moveTo(0,-6);ctx.lineTo(4.5,5);ctx.lineTo(0,2.5);ctx.lineTo(-4.5,5);ctx.closePath();ctx.fill();ctx.stroke();
ctx.restore();
ctx.strokeStyle='#1b222c';ctx.lineWidth=3.5;ctx.beginPath();ctx.arc(c,c,r,0,Math.PI*2);ctx.stroke();
ctx.strokeStyle='#d4a34a';ctx.lineWidth=1.3;ctx.beginPath();ctx.arc(c,c,r-2,0,Math.PI*2);ctx.stroke();
}
export function drawFlightRecorderChart(canvas,samples,events){
const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
ctx.clearRect(0,0,w,h);ctx.fillStyle='#fcf8ec';ctx.fillRect(0,0,w,h);
const padL=44,padR=40,padT=26,padB=26,pw=w-padL-padR,ph=h-padT-padB;
ctx.strokeStyle='rgba(42,34,24,0.14)';ctx.lineWidth=1;
for(let i=0;i<=5;i++){ const gy=padT+(i / 5)*ph;ctx.beginPath();ctx.moveTo(padL,gy);ctx.lineTo(padL+pw,gy);ctx.stroke();}
for(let i=0;i<=8;i++){ const gx=padL+(i / 8)*pw;ctx.beginPath();ctx.moveTo(gx,padT);ctx.lineTo(gx,padT+ph);ctx.stroke();}
if(!samples||samples.length<2){
ctx.fillStyle='#574636';ctx.font='700 13px system-ui,sans-serif';ctx.textAlign='center';
ctx.fillText('No telemetry recorded yet — fly a sortie to plot Flight Recorder data.',w / 2,h / 2); return;
}
const maxT=Math.max(10,samples[samples.length-1].t);
const alts=samples.map((s)=>s.altFt),spds=samples.map((s)=>s.speedKt);
const minAlt=Math.max(0,Math.min(...alts)-200),maxAlt=Math.max(minAlt+500,Math.max(...alts)+200);
const minSpd=20,maxSpd=Math.max(120,Math.max(...spds)+15);
const xOf=(t)=>padL+(clamp(t,0,maxT) / maxT)*pw;
const yAlt=(a)=>padT+(1-(a-minAlt) / (maxAlt-minAlt))*ph;
const ySpd=(v)=>padT+(1-(v-minSpd) / (maxSpd-minSpd))*ph;
ctx.beginPath();ctx.moveTo(xOf(samples[0].t),padT+ph);
for(const s of samples)ctx.lineTo(xOf(s.t),yAlt(s.altFt));
ctx.lineTo(xOf(samples[samples.length-1].t),padT+ph);ctx.closePath();
ctx.fillStyle='rgba(29,108,128,0.14)';ctx.fill();
ctx.strokeStyle='#134d5c';ctx.lineWidth=2.6;ctx.beginPath();
samples.forEach((s,i)=>(i===0?ctx.moveTo(xOf(s.t),yAlt(s.altFt)):ctx.lineTo(xOf(s.t),yAlt(s.altFt))));ctx.stroke();
ctx.strokeStyle='#b52d14';ctx.lineWidth=2.2;ctx.beginPath();
samples.forEach((s,i)=>(i===0?ctx.moveTo(xOf(s.t),ySpd(s.speedKt)):ctx.lineTo(xOf(s.t),ySpd(s.speedKt))));ctx.stroke();
for(const ev of events.slice(0,7)){
const ex=xOf(ev.t),col=ev.kind==='bad'?'#b52d14':ev.kind==='good'?'#1b6e3a':'#4a3869';
ctx.strokeStyle=col;ctx.setLineDash([4,3]);ctx.lineWidth=1.4;
ctx.beginPath();ctx.moveTo(ex,padT);ctx.lineTo(ex,padT+ph);ctx.stroke();ctx.setLineDash([]);
ctx.fillStyle=col;ctx.beginPath();ctx.arc(ex,padT+4,4,0,Math.PI*2);ctx.fill();
ctx.font='700 9px monospace';ctx.textAlign='center';ctx.fillText(ev.label,ex,padT-7);
}
ctx.fillStyle='#134d5c';ctx.font='800 9px monospace';ctx.textAlign='left';
ctx.fillText(`ALT FT (${Math.round(maxAlt).toLocaleString('en-US')})`,6,padT+4);ctx.fillText(`${Math.round(minAlt).toLocaleString('en-US')}`,6,padT+ph);
ctx.fillStyle='#b52d14';ctx.textAlign='right';ctx.fillText(`${Math.round(maxSpd)} KT`,w-4,padT+4);ctx.fillText(`${Math.round(minSpd)} KT`,w-4,padT+ph);
ctx.fillStyle='#574636';ctx.textAlign='center';
for(let i=0;i<=4;i++){ const tV=(maxT*i) / 4;ctx.fillText(`${Math.floor(tV / 60)}:${String(Math.floor(tV % 60)).padStart(2, '0')}`,padL+(pw*i) / 4,h-8);}
ctx.fillStyle='#134d5c';ctx.textAlign='left';ctx.fillText('— ALT FT',padL+4,padT+ph-6);
ctx.fillStyle='#b52d14';ctx.fillText('— SPEED KT',padL+74,padT+ph-6);
}
export function drawTouchdownPlan(canvas,td){
const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
ctx.clearRect(0,0,w,h);ctx.fillStyle='#2f5d5b';ctx.fillRect(0,0,w,h);
ctx.fillStyle='#363f4c';ctx.fillRect(10,14,w-20,h-28);
ctx.strokeStyle='#f5ecd8';ctx.lineWidth=2;ctx.setLineDash([10,8]);
ctx.beginPath();ctx.moveTo(22,h / 2);ctx.lineTo(w-22,h / 2);ctx.stroke();ctx.setLineDash([]);
ctx.fillStyle='rgba(218,152,42,0.42)';ctx.fillRect(Math.round(w*0.2),16,Math.round(w*0.36),h-32);
ctx.fillStyle='#f5ecd8';ctx.font='800 12px monospace';ctx.textAlign='left';ctx.fillText(td.rwyNum||'27',16,28);
const px=clamp(24+(td.distPastThrM / 290)*(w-48),28,w-28),py=clamp(h / 2+(td.offClM / 14)*((h-36) / 2),20,h-20);
ctx.fillStyle=td.grade==='CRASH'?'#e03e2d':'#f4a632';ctx.strokeStyle='#141a22';ctx.lineWidth=2;
ctx.beginPath();ctx.moveTo(px,py-8);ctx.lineTo(px+8,py);ctx.lineTo(px,py+8);ctx.lineTo(px-8,py);ctx.closePath();ctx.fill();ctx.stroke();
ctx.save();ctx.translate(w-66,h / 2+2);ctx.rotate(-0.14);
ctx.fillStyle='#f4ebd4';ctx.strokeStyle=td.grade==='CRASH'?'#c93022':'#1b5e3f';ctx.lineWidth=2.4;
ctx.fillRect(-44,-13,88,26);ctx.strokeRect(-44,-13,88,26);
ctx.fillStyle=ctx.strokeStyle;ctx.font='900 12px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
ctx.fillText(td.grade||'SMOOTH',0,0);ctx.restore();
}
