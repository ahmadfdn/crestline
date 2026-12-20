import{getAirfieldForSector}from'./config.js';
import{clamp}from'./math.js';
const strokeLine=(ctx,x0,y0,x1,y1)=>{ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1,y1);ctx.stroke();};
const strokeCircle=(ctx,cx,cy,rad)=>{ctx.beginPath();ctx.arc(cx,cy,rad,0,Math.PI*2);ctx.stroke();};
export function drawMiniChart(canvas,flight,sector,rings,stormRatio){
const ctx=canvas.getContext('2d'),size=canvas.width,mid=size/2,rad=mid-3;
ctx.clearRect(0,0,size,size);ctx.save();ctx.beginPath();ctx.arc(mid,mid,rad,0,Math.PI*2);ctx.clip();
const grad=ctx.createRadialGradient(mid,mid,6,mid,mid,rad);grad.addColorStop(0,'#2a4d5c');grad.addColorStop(1,'#162836');
ctx.fillStyle=grad;ctx.fillRect(0,0,size,size);ctx.strokeStyle='rgba(200,224,232,.22)';ctx.lineWidth=1;
for(const ringR of[rad*.35,rad*.65,rad*.92])strokeCircle(ctx,mid,mid,ringR);
const stormY=Math.max(10,-8+stormRatio*size*.44);ctx.fillStyle='rgba(84,62,138,.58)';ctx.fillRect(0,0,size,stormY);
ctx.strokeStyle='#f0a435';ctx.lineWidth=2;strokeLine(ctx,0,stormY,size,stormY);
const toPt=(wx,wz)=>({x:mid+(wx-flight.x)*.044,y:mid+(wz-flight.z)*.044}),field=getAirfieldForSector(sector.id);
const p1=toPt(field.centerX,field.centerZ-field.lengthM*.5),p2=toPt(field.centerX,field.centerZ+field.lengthM*.5);
ctx.strokeStyle='#f4ede0';ctx.lineWidth=3.5;strokeLine(ctx,p1.x,p1.y,p2.x,p2.y);
for(const ring of rings){if(ring.cleared)continue;const pt=toPt(ring.x,ring.z);ctx.fillStyle='#f4a632';ctx.beginPath();ctx.arc(pt.x,pt.y,2.8,0,Math.PI*2);ctx.fill();}
ctx.translate(mid,mid);ctx.rotate(-flight.visualYaw);ctx.fillStyle='#ff6b35';ctx.strokeStyle='#fff';ctx.lineWidth=1.1;
ctx.beginPath();ctx.moveTo(0,-6);ctx.lineTo(4.5,5);ctx.lineTo(0,2.5);ctx.lineTo(-4.5,5);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
ctx.strokeStyle='#1b222c';ctx.lineWidth=3.5;strokeCircle(ctx,mid,mid,rad);ctx.strokeStyle='#d4a34a';ctx.lineWidth=1.3;strokeCircle(ctx,mid,mid,rad-2);
}
export function drawFlightRecorderChart(canvas,samples,events){
const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height;ctx.clearRect(0,0,w,h);ctx.fillStyle='#fcf8ec';ctx.fillRect(0,0,w,h);
const padL=44,padR=40,padT=26,padB=26,plotW=w-padL-padR,plotH=h-padT-padB;ctx.strokeStyle='rgba(42,34,24,.14)';ctx.lineWidth=1;
for(let i=0;i<=5;i++){const y=padT+(i/5)*plotH;strokeLine(ctx,padL,y,padL+plotW,y);}
for(let i=0;i<=8;i++){const x=padL+(i/8)*plotW;strokeLine(ctx,x,padT,x,padT+plotH);}
if(!samples||samples.length<2){ctx.fillStyle='#574636';ctx.font='700 13px system-ui,sans-serif';ctx.textAlign='center';ctx.fillText('No telemetry recorded yet — fly a sortie to plot Flight Recorder data.',w/2,h/2);return;}
const maxT=Math.max(10,samples[samples.length-1].t),alts=samples.map(s=>s.altFt),speeds=samples.map(s=>s.speedKt);
const minAlt=Math.max(0,Math.min(...alts)-200),maxAlt=Math.max(minAlt+500,Math.max(...alts)+200),minSpd=20,maxSpd=Math.max(120,Math.max(...speeds)+15);
const xOf=t=>padL+(clamp(t,0,maxT)/maxT)*plotW,yAlt=alt=>padT+(1-(alt-minAlt)/(maxAlt-minAlt))*plotH,ySpd=spd=>padT+(1-(spd-minSpd)/(maxSpd-minSpd))*plotH;
ctx.beginPath();ctx.moveTo(xOf(samples[0].t),padT+plotH);for(const sample of samples)ctx.lineTo(xOf(sample.t),yAlt(sample.altFt));ctx.lineTo(xOf(samples[samples.length-1].t),padT+plotH);ctx.closePath();
ctx.fillStyle='rgba(29,108,128,.14)';ctx.fill();
const plotLine=(getY,color,width)=>{ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();samples.forEach((s,i)=>i?ctx.lineTo(xOf(s.t),getY(s)):ctx.moveTo(xOf(s.t),getY(s)));ctx.stroke();};
plotLine(s=>yAlt(s.altFt),'#134d5c',2.6);plotLine(s=>ySpd(s.speedKt),'#b52d14',2.2);
for(const ev of events.slice(0,7)){
const ex=xOf(ev.t),color=ev.kind==='bad'?'#b52d14':ev.kind==='good'?'#1b6e3a':'#4a3869';
ctx.strokeStyle=color;ctx.setLineDash([4,3]);ctx.lineWidth=1.4;strokeLine(ctx,ex,padT,ex,padT+plotH);ctx.setLineDash([]);
ctx.fillStyle=color;ctx.beginPath();ctx.arc(ex,padT+4,4,0,Math.PI*2);ctx.fill();ctx.font='700 9px monospace';ctx.textAlign='center';ctx.fillText(ev.label,ex,padT-7);
}
ctx.font='800 9px monospace';ctx.fillStyle='#134d5c';ctx.textAlign='left';ctx.fillText(`ALT FT (${Math.round(maxAlt).toLocaleString('en-US')})`,6,padT+4);ctx.fillText(Math.round(minAlt).toLocaleString('en-US'),6,padT+plotH);
ctx.fillStyle='#b52d14';ctx.textAlign='right';ctx.fillText(`${Math.round(maxSpd)} KT`,w-4,padT+4);ctx.fillText(`${Math.round(minSpd)} KT`,w-4,padT+plotH);
ctx.fillStyle='#574636';ctx.textAlign='center';for(let i=0;i<=4;i++){const sec=(maxT*i)/4;ctx.fillText(`${Math.floor(sec/60)}:${String(Math.floor(sec%60)).padStart(2,'0')}`,padL+(plotW*i)/4,h-8);}
ctx.textAlign='left';ctx.fillStyle='#134d5c';ctx.fillText('— ALT FT',padL+4,padT+plotH-6);ctx.fillStyle='#b52d14';ctx.fillText('— SPEED KT',padL+74,padT+plotH-6);
}
export function drawTouchdownPlan(canvas,td){
const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height;ctx.clearRect(0,0,w,h);ctx.fillStyle='#2f5d5b';ctx.fillRect(0,0,w,h);
ctx.fillStyle='#363f4c';ctx.fillRect(10,14,w-20,h-28);ctx.strokeStyle='#f5ecd8';ctx.lineWidth=2;ctx.setLineDash([10,8]);strokeLine(ctx,22,h/2,w-22,h/2);ctx.setLineDash([]);
ctx.fillStyle='rgba(218,152,42,.42)';ctx.fillRect(Math.round(w*.2),16,Math.round(w*.36),h-32);ctx.fillStyle='#f5ecd8';ctx.font='800 12px monospace';ctx.textAlign='left';ctx.fillText(td.rwyNum||'27',16,28);
const px=clamp(24+(td.distPastThrM/290)*(w-48),28,w-28),py=clamp(h/2+(td.offClM/14)*((h-36)/2),20,h-20);
ctx.fillStyle=td.grade==='CRASH'?'#e03e2d':'#f4a632';ctx.strokeStyle='#141a22';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(px,py-8);ctx.lineTo(px+8,py);ctx.lineTo(px,py+8);ctx.lineTo(px-8,py);ctx.closePath();ctx.fill();ctx.stroke();
ctx.save();ctx.translate(w-66,h/2+2);ctx.rotate(-.14);ctx.fillStyle='#f4ebd4';ctx.strokeStyle=td.grade==='CRASH'?'#b52d14':'#1b5e3f';ctx.lineWidth=2.4;
ctx.fillRect(-44,-13,88,26);ctx.strokeRect(-44,-13,88,26);ctx.fillStyle=ctx.strokeStyle;ctx.font='900 12px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(td.grade||'SMOOTH',0,0);ctx.restore();
}