import * as THREE from 'three';
import { mulberry32 } from './math.js';
function makeCanvas(w, h) {
const c = document.createElement('canvas');
c.width = w;
c.height = h;
return c;
}
export function createTerrainTexture(sectorId) {
const c=makeCanvas(256,256),ctx=c.getContext('2d'),rng=mulberry32(sectorId==='sera'?912:sectorId==='nubra'?408:517);
ctx.fillStyle='#c8cdd4';ctx.fillRect(0,0,256,256);
for(let y=0;y<256;y+=4){const v=Math.max(150,Math.min(245,Math.round(206+Math.sin(y*0.08)*14+(rng()-0.5)*18)));ctx.fillStyle=`rgb(${v-4},${v},${v+5})`;ctx.fillRect(0,y,256,4);}
for(let i=0;i<4200;i++){const x=rng()*256,y=rng()*256,s=1+rng()*2.6;ctx.fillStyle=rng()>0.45?'rgba(255,255,255,0.16)':'rgba(28,38,52,0.18)';ctx.fillRect(x,y,s,s*(0.6+rng()));}
const tex=new THREE.CanvasTexture(c);tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(16,16);tex.colorSpace=THREE.SRGBColorSpace;return tex;
}
export function createRunwayTexture(rwyNum) {
const c=makeCanvas(256,1024),ctx=c.getContext('2d'),rng=mulberry32(7331);
ctx.fillStyle='#333b46';ctx.fillRect(0,0,256,1024);
for(let i=0;i<8000;i++){const w=1+rng()*2;ctx.fillStyle=rng()>0.5?'rgba(255,255,255,0.06)':'rgba(10,14,20,0.18)';ctx.fillRect(rng()*256,rng()*1024,w,w);}
for(let y=0;y<1024;y+=8){const l=10+rng()*14,r=10+rng()*14;ctx.fillStyle='rgba(240,245,250,0.55)';ctx.fillRect(0,y,l,10);ctx.fillRect(256-r,y,r,10);}
ctx.fillStyle='#f2ede0';ctx.fillRect(18,12,6,1000);ctx.fillRect(232,12,6,1000);
for(let i=0;i<6;i++){const x=36+i*32;ctx.fillRect(x,896,16,84);ctx.fillRect(x,44,16,84);}
ctx.save();ctx.fillStyle='#f5f0e1';ctx.font='900 72px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(rwyNum,128,820);ctx.restore();
ctx.fillRect(62,690,32,58);ctx.fillRect(162,690,32,58);ctx.fillStyle='#f4efe2';
for(let y=160;y<740;y+=64)ctx.fillRect(123,y,10,36);
for(let i=0;i<42;i++){ctx.fillStyle='rgba(14,17,22,0.22)';ctx.fillRect(82+rng()*92,520+rng()*290,3+rng()*4,30+rng()*70);}
const tex=new THREE.CanvasTexture(c);tex.anisotropy=4;tex.colorSpace=THREE.SRGBColorSpace;return tex;
}
export function createAircraftTexture(airframe) {
const c=makeCanvas(256,256),ctx=c.getContext('2d'),rng=mulberry32(airframe.id.length*919);
ctx.fillStyle=airframe.livery.primary;ctx.fillRect(0,0,256,256);
for(let y=0;y<256;y+=2){ctx.fillStyle=rng()>0.5?'rgba(255,255,255,0.06)':'rgba(20,28,40,0.035)';ctx.fillRect(0,y,256,1);}
ctx.fillStyle=airframe.livery.accent;ctx.fillRect(0,86,256,56);
ctx.fillStyle=airframe.livery.stripe;ctx.fillRect(0,142,256,14);ctx.fillRect(0,74,256,8);
ctx.strokeStyle='rgba(24,32,44,0.26)';ctx.lineWidth=1.5;
for(let x=32;x<256;x+=64){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,256);ctx.stroke();}
ctx.fillStyle='rgba(24,32,44,0.24)';for(let x=38;x<256;x+=64)for(let y=12;y<256;y+=16)ctx.fillRect(x,y,2,2);
ctx.fillStyle='#182230';ctx.font='800 32px monospace';ctx.fillText(airframe.code,18,206);
const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;return tex;
}
export function createCloudTexture() {
const c=makeCanvas(128,128),ctx=c.getContext('2d'),g=ctx.createRadialGradient(64,60,10,64,64,62);
g.addColorStop(0,'rgba(255,255,255,0.92)');g.addColorStop(0.55,'rgba(230,236,248,0.52)');g.addColorStop(1,'rgba(210,220,240,0)');
ctx.fillStyle=g;ctx.fillRect(0,0,128,128);const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;return tex;
}
export function createApronTexture() {
const c=makeCanvas(256,256),ctx=c.getContext('2d'),rng=mulberry32(421);
ctx.fillStyle='#4e5864';ctx.fillRect(0,0,256,256);
for(let i=0;i<3200;i++){ctx.fillStyle=rng()>0.5?'rgba(255,255,255,0.08)':'rgba(15,20,28,0.14)';ctx.fillRect(rng()*256,rng()*256,2+rng()*3,2+rng()*3);}
ctx.strokeStyle='rgba(24,30,38,0.4)';ctx.lineWidth=2;
for(let g=0;g<=256;g+=64){ctx.beginPath();ctx.moveTo(g,0);ctx.lineTo(g,256);ctx.stroke();ctx.beginPath();ctx.moveTo(0,g);ctx.lineTo(256,g);ctx.stroke();}
ctx.strokeStyle='#e5a428';ctx.lineWidth=5;ctx.setLineDash([16,12]);ctx.beginPath();ctx.moveTo(0,210);ctx.lineTo(256,210);ctx.stroke();
const tex=new THREE.CanvasTexture(c);tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(3,3);tex.colorSpace=THREE.SRGBColorSpace;return tex;
}
export function createCorrugatedTexture(baseHex = '#c8bfb0', seamHex = '#6e6659') {
const c=makeCanvas(128,128),ctx=c.getContext('2d'),rng=mulberry32(baseHex.charCodeAt(1)*77);
ctx.fillStyle=baseHex;ctx.fillRect(0,0,128,128);
for(let x=0;x<128;x+=8){ctx.fillStyle='rgba(255,255,255,0.1)';ctx.fillRect(x,0,3,128);ctx.fillStyle='rgba(0,0,0,0.12)';ctx.fillRect(x+4,0,2,128);}
ctx.fillStyle=seamHex;ctx.fillRect(0,62,128,3);
for(let i=0;i<600;i++){ctx.fillStyle=rng()>0.5?'rgba(255,255,255,0.06)':'rgba(15,20,28,0.09)';ctx.fillRect(rng()*128,rng()*128,2,2);}
const tex=new THREE.CanvasTexture(c);tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(2,1);tex.colorSpace=THREE.SRGBColorSpace;return tex;
}
