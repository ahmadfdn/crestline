import*as THREE from'three';
import{mulberry32}from'./math.js';
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d')];};
const tx=c=>{const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;};
export function createTerrainTexture(sId){
const[c,x]=mk(256,256),r=mulberry32(sId==='sera'?912:sId==='nubra'?408:517);
x.fillStyle='#d4d9df';x.fillRect(0,0,256,256);x.lineWidth=1;
for(let i=0;i<64;i++){const y=i*4;x.strokeStyle=i%2?'rgba(42,56,74,.12)':'rgba(255,255,255,.22)';x.beginPath();x.moveTo(0,y);x.lineTo(256,y+(r()-.5)*18);x.stroke();}
for(let i=0;i<3600;i++){const w=1+r()*1.4;x.fillStyle=r()>.48?'rgba(255,255,255,.2)':'rgba(30,42,58,.14)';x.fillRect(r()*256,r()*256,w,w);}
const t=tx(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(28,28);return t;
}
export function createRunwayTexture(rn){
const[c,x]=mk(256,1024),r=mulberry32(7331);x.fillStyle='#2d3540';x.fillRect(0,0,256,1024);
for(let i=0;i<6000;i++){const w=1+r()*1.8;x.fillStyle=r()>.5?'rgba(255,255,255,.06)':'rgba(8,12,18,.2)';x.fillRect(r()*256,r()*1024,w,w);}
for(let y=0;y<1024;y+=8){x.fillStyle='rgba(242,247,252,.6)';x.fillRect(0,y,8+r()*14,10);x.fillRect(256-(8+r()*14),y,22,10);}
x.fillStyle='#f2ede0';x.fillRect(18,12,6,1000);x.fillRect(232,12,6,1000);
for(let i=0;i<6;i++){const b=36+i*32;x.fillRect(b,896,16,84);x.fillRect(b,44,16,84);}
x.fillStyle='#f5f0e1';x.font='900 74px system-ui,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(rn,128,820);
x.fillRect(62,690,32,58);x.fillRect(162,690,32,58);for(let y=160;y<740;y+=64)x.fillRect(123,y,10,36);
for(let i=0;i<42;i++){x.fillStyle='rgba(12,15,20,.24)';x.fillRect(82+r()*92,520+r()*290,3+r()*4,30+r()*70);}
const t=tx(c);t.anisotropy=4;return t;
}
export function createAircraftTexture(af){
const[c,x]=mk(256,256),r=mulberry32(af.id.length*919);x.fillStyle=af.livery.primary;x.fillRect(0,0,256,256);
for(let y=0;y<256;y+=2){x.fillStyle=r()>.5?'rgba(255,255,255,.08)':'rgba(18,26,38,.04)';x.fillRect(0,y,256,1);}
x.fillStyle=af.livery.accent;x.fillRect(0,88,256,52);x.fillStyle=af.livery.stripe;x.fillRect(0,140,256,12);x.fillRect(0,76,256,8);
x.strokeStyle='rgba(20,28,38,.28)';x.lineWidth=1.4;for(let p=32;p<256;p+=64){x.beginPath();x.moveTo(p,0);x.lineTo(p,256);x.stroke();}
x.fillStyle='rgba(20,28,38,.24)';for(let p=38;p<256;p+=64)for(let y=12;y<256;y+=16)x.fillRect(p,y,2,2);
x.fillStyle='#182230';x.font='800 32px monospace';x.fillText(af.code,18,206);return tx(c);
}
export function createCloudTexture(){
const[c,x]=mk(128,128),g=x.createRadialGradient(64,58,8,64,64,62);
g.addColorStop(0,'rgba(255,255,255,.95)');g.addColorStop(.5,'rgba(222,232,246,.62)');g.addColorStop(1,'rgba(196,210,232,0)');x.fillStyle=g;x.fillRect(0,0,128,128);return tx(c);
}
export function createApronTexture(){
const[c,x]=mk(256,256),r=mulberry32(421);x.fillStyle='#4a5460';x.fillRect(0,0,256,256);
for(let i=0;i<3200;i++){x.fillStyle=r()>.5?'rgba(255,255,255,.08)':'rgba(15,20,28,.16)';x.fillRect(r()*256,r()*256,2,2);}
x.strokeStyle='rgba(22,28,36,.45)';x.lineWidth=2;for(let g=0;g<=256;g+=64){x.beginPath();x.moveTo(g,0);x.lineTo(g,256);x.stroke();x.beginPath();x.moveTo(0,g);x.lineTo(256,g);x.stroke();}
x.strokeStyle='#e8a82c';x.lineWidth=5;x.setLineDash([16,12]);x.beginPath();x.moveTo(0,210);x.lineTo(256,210);x.stroke();const t=tx(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(3,3);return t;
}
export function createCorrugatedTexture(b='#c8bfb0',sm='#6e6659'){
const[c,x]=mk(128,128),r=mulberry32(b.charCodeAt(1)*77);x.fillStyle=b;x.fillRect(0,0,128,128);
for(let p=0;p<128;p+=8){x.fillStyle='rgba(255,255,255,.11)';x.fillRect(p,0,3,128);x.fillStyle='rgba(0,0,0,.14)';x.fillRect(p+4,0,2,128);}
x.fillStyle=sm;x.fillRect(0,62,128,3);for(let i=0;i<600;i++){x.fillStyle=r()>.5?'rgba(255,255,255,.06)':'rgba(15,20,28,.1)';x.fillRect(r()*128,r()*128,2,2);}
const t=tx(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(2,1);return t;
}
export function createWindsockTexture(){
const[c,x]=mk(64,128);for(let i=0;i<5;i++){x.fillStyle=i%2?'#f7f4ec':'#ff551a';x.fillRect(0,i*26,64,26);}return tx(c);
}