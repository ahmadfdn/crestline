import{clamp,fmtPad3}from'./math.js';
const C='#f5ecd8',A='#f0a435',B='#090d12',F='system-ui,sans-serif',M='monospace',TA='center',BM='middle';
function bz(x,cx,cy,r){
const o=x.createRadialGradient(cx-r*.25,cy-r*.25,r*.2,cx,cy,r);o.addColorStop(0,'#4d5866');o.addColorStop(.75,'#222831');o.addColorStop(1,'#0d1117');
x.fillStyle=o;x.beginPath();x.arc(cx,cy,r,0,Math.PI*2);x.fill();
x.strokeStyle='#c89b49';x.lineWidth=1.5;x.beginPath();x.arc(cx,cy,r-2.2,0,Math.PI*2);x.stroke();
const f=x.createRadialGradient(cx,cy-r*.2,r*.08,cx,cy,r-4);f.addColorStop(0,'#242933');f.addColorStop(1,'#0e131a');
x.fillStyle=f;x.beginPath();x.arc(cx,cy,r-4,0,Math.PI*2);x.fill();
}
function gl(x,cx,cy,r){
x.save();x.beginPath();x.arc(cx,cy,r-4.5,0,Math.PI*2);x.clip();
const g=x.createLinearGradient(cx-r,cy-r,cx+r*.5,cy+r*.5);g.addColorStop(0,'rgba(255,255,255,.14)');g.addColorStop(.32,'rgba(255,255,255,.03)');g.addColorStop(1,'rgba(255,255,255,0)');
x.fillStyle=g;x.fillRect(cx-r,cy-r,r*2,r*2);x.restore();
}
function nd(x,cx,cy,l,a,col=C,w=2.4){
x.save();x.translate(cx,cy);x.rotate(a);x.fillStyle=col;x.beginPath();x.moveTo(-w*.6,7);x.lineTo(0,-l);x.lineTo(w*.6,7);x.closePath();x.fill();
x.fillStyle='#c89b49';x.beginPath();x.arc(0,0,3.6,0,Math.PI*2);x.fill();x.restore();
}
function setup(cv){const x=cv.getContext('2d'),s=cv.width,c=s/2,r=c-1.5;x.clearRect(0,0,s,s);bz(x,c,c,r);x.textAlign=TA;x.textBaseline=BM;return{x,s,c,r};}
function box(x,cx,cy,w,h,txt,col,sz,fc=C){x.fillStyle=B;x.fillRect(cx-w/2,cy-h/2,w,h);x.fillStyle=fc;x.font=`800 ${sz}px ${M}`;x.fillText(txt,cx,cy+1);}
export function drawAirspeedGauge(cv,spd,stl,band){
const{x,s,c,r}=setup(cv),ta=k=>-Math.PI*.78+(clamp(k,0,160)/160)*Math.PI*1.56;
x.lineWidth=Math.max(3,s*.05);
[['#d94826',0,stl],['#38c172',band[0],band[1]],[A,120,155]].forEach(([col,a,b])=>{x.strokeStyle=col;x.beginPath();x.arc(c,c,r-7.5,ta(a)-Math.PI/2,ta(b)-Math.PI/2);x.stroke();});
x.strokeStyle=x.fillStyle=C;x.font=`700 ${Math.round(s*.1)}px ${F}`;
for(let k=20;k<=160;k+=20){const a=ta(k)-Math.PI/2;x.lineWidth=k%40?1:1.8;x.beginPath();x.moveTo(c+Math.cos(a)*(r-12),c+Math.sin(a)*(r-12));x.lineTo(c+Math.cos(a)*(r-8),c+Math.sin(a)*(r-8));x.stroke();if(s>=84&&(k===40||k===80||k===120))x.fillText(String(k),c+Math.cos(a)*(r-20),c+Math.sin(a)*(r-20));}
x.fillStyle=A;x.font=`800 ${Math.round(s*.095)}px ${F}`;x.fillText('KT',c,c-r*.25);
box(x,c,c+r*.42,s*.36,s*.15,String(Math.round(spd)),C,Math.round(s*.135));
nd(x,c,c,r-11,ta(spd),'#f7f1e0',Math.max(2,s*.028));gl(x,c,c,r);
}
export function drawAttitudeGauge(cv,pR,rR){
const{x,c,r}=setup(cv);
x.save();x.beginPath();x.arc(c,c,r-5,0,Math.PI*2);x.clip();x.translate(c,c);x.rotate(-rR);
const py=clamp(pR*r*1.4,-r*.7,r*.7);
x.fillStyle='#2d7fb0';x.fillRect(-r,-r*1.8+py,r*2,r*1.8);x.fillStyle='#8b5d33';x.fillRect(-r,py,r*2,r*1.8);
x.strokeStyle=C;x.lineWidth=1.8;x.beginPath();x.moveTo(-r,py);x.lineTo(r,py);x.stroke();
x.lineWidth=1;for(const d of[-10,10]){const o=-(d*Math.PI/180)*r*1.4+py;x.beginPath();x.moveTo(-r*.24,o);x.lineTo(r*.24,o);x.stroke();}
x.restore();x.strokeStyle='#f4a632';x.lineWidth=2.4;x.beginPath();x.moveTo(c-r*.42,c);x.lineTo(c-r*.14,c);x.lineTo(c-r*.14,c+4);x.moveTo(c+r*.42,c);x.lineTo(c+r*.14,c);x.lineTo(c+r*.14,c+4);x.stroke();
x.fillStyle='#f4a632';x.beginPath();x.arc(c,c,2.8,0,Math.PI*2);x.fill();gl(x,c,c,r);
}
export function drawAltimeterGauge(cv,msl){
const{x,s,c,r}=setup(cv);x.strokeStyle=x.fillStyle=C;x.font=`700 ${Math.round(s*.11)}px ${F}`;
for(let i=0;i<10;i++){const a=i/10*Math.PI*2-Math.PI/2;x.lineWidth=i%2?1:1.8;x.beginPath();x.moveTo(c+Math.cos(a)*(r-12),c+Math.sin(a)*(r-12));x.lineTo(c+Math.cos(a)*(r-7.5),c+Math.sin(a)*(r-7.5));x.stroke();if(s>=84&&i%2===0)x.fillText(String(i),c+Math.cos(a)*(r-20),c+Math.sin(a)*(r-20));}
x.fillStyle=A;x.font=`800 ${Math.round(s*.09)}px ${F}`;x.fillText('FT',c,c-r*.25);
box(x,c,c+r*.38,s*.44,s*.15,String(Math.round(msl)),C,Math.round(s*.115));
nd(x,c,c,r*.56,((msl%10000)/10000)*Math.PI*2,A,3);nd(x,c,c,r-12,((msl%1000)/1000)*Math.PI*2,C,2);gl(x,c,c,r);
}
export function drawTurnCoordGauge(cv,rR,slp){
const{x,s,c,r}=setup(cv);x.save();x.translate(c,c-3);x.rotate(clamp(rR*.75,-.55,.55));x.fillStyle=C;x.fillRect(-r*.44,-2,r*.88,3.5);x.fillRect(-2,-9,4,12);x.restore();
const ty=c+r*.34;x.fillStyle=C;x.fillRect(c-r*.44,ty-5,r*.88,10);x.fillStyle='#18202a';x.beginPath();x.arc(c+clamp(slp/18,-1,1)*r*.34,ty,Math.max(3.6,s*.055),0,Math.PI*2);x.fill();
x.strokeStyle='#18202a';x.lineWidth=1.4;x.beginPath();x.moveTo(c-6,ty-6);x.lineTo(c-6,ty+6);x.moveTo(c+6,ty-6);x.lineTo(c+6,ty+6);x.stroke();
x.fillStyle=A;x.font=`700 ${Math.round(s*.095)}px ${F}`;x.fillText('TURN',c,c-r*.48);gl(x,c,c,r);
}
export function drawHeadingGauge(cv,hdg,bug){
const{x,s,c,r}=setup(cv);x.save();x.translate(c,c);x.rotate(-hdg*Math.PI/180);x.strokeStyle=C;x.font=`700 ${Math.round(s*.115)}px ${F}`;
const lb={0:'N',90:'E',180:'S',270:'W'};
for(let d=0;d<360;d+=30){const a=d*Math.PI/180-Math.PI/2;x.lineWidth=d%90?1:2;x.beginPath();x.moveTo(Math.cos(a)*(r-11),Math.sin(a)*(r-11));x.lineTo(Math.cos(a)*(r-6),Math.sin(a)*(r-6));x.stroke();if(s>=84&&lb[d]){x.fillStyle='#f4a632';x.fillText(lb[d],Math.cos(a)*(r-19),Math.sin(a)*(r-19));}}
const ba=bug*Math.PI/180-Math.PI/2;x.fillStyle='#3ec1d3';x.beginPath();x.arc(Math.cos(ba)*(r-8),Math.sin(ba)*(r-8),3.4,0,Math.PI*2);x.fill();x.restore();
box(x,c,c,s*.38,s*.16,`${fmtPad3(hdg)}°`,C,Math.round(s*.115));gl(x,c,c,r);
}
export function drawVsiGauge(cv,vs){
const{x,s,c,r}=setup(cv),cl=clamp(vs,-2000,2000),ta=f=>-Math.PI*.5+(f/2000)*Math.PI*.85;
x.strokeStyle=x.fillStyle=C;x.font=`700 ${Math.round(s*.1)}px ${F}`;
for(const f of[-2000,-1000,0,1000,2000]){const a=ta(f)-Math.PI/2;x.beginPath();x.moveTo(c+Math.cos(a)*(r-13),c+Math.sin(a)*(r-13));x.lineTo(c+Math.cos(a)*(r-7.5),c+Math.sin(a)*(r-7.5));x.stroke();if(s>=84)x.fillText(String(Math.abs(f)/1000),c+Math.cos(a)*(r-23),c+Math.sin(a)*(r-23));}
x.fillStyle=A;x.font=`800 ${Math.round(s*.085)}px ${F}`;x.fillText('VS',c,c-r*.25);
box(x,c,c+r*.34,s*.46,s*.16,`${vs>=0?'+':''}${Math.round(vs)}`,C,Math.round(s*.11),cl<-600?'#ff7c61':C);
nd(x,c,c,r-12,ta(cl),cl<-600?'#ff6b4a':C,2.2);gl(x,c,c,r);
}
