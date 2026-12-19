import * as THREE from 'three';
import {mulberry32} from './math.js';
function mkCanvas(w,h){
const c=document.createElement('canvas');c.width=w;c.height=h; return c;
}
export function createTerrainTexture(sectorId){
const c=mkCanvas(256,256),ctx=c.getContext('2d'),rng=mulberry32(sectorId==='sera'?912:sectorId==='nubra'?408:517);
ctx.fillStyle='#d4d9df';ctx.fillRect(0,0,256,256);
ctx.lineWidth=1;
for(let i=0;i<64;i++){
const y=i*4;
ctx.strokeStyle=i % 2?'rgba(42,56,74,0.12)':'rgba(255,255,255,0.22)';
ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(256,y+(rng()-0.5)*18);ctx.stroke();
}
for(let i=0;i<3600;i++){
const x=rng()*256,y=rng()*256,w=1+rng()*1.4;
ctx.fillStyle=rng()>0.48?'rgba(255,255,255,0.2)':'rgba(30,42,58,0.14)';
ctx.fillRect(x,y,w,w);
}
const tex= new THREE.CanvasTexture(c);
tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(28,28);tex.colorSpace=THREE.SRGBColorSpace;
return tex;
}
export function createRunwayTexture(rwyNum){
const c=mkCanvas(256,1024),ctx=c.getContext('2d'),rng=mulberry32(7331);
ctx.fillStyle='#2d3540';ctx.fillRect(0,0,256,1024);
for(let i=0;i<6000;i++){
const w=1+rng()*1.8;
ctx.fillStyle=rng()>0.5?'rgba(255,255,255,0.06)':'rgba(8,12,18,0.2)';
ctx.fillRect(rng()*256,rng()*1024,w,w);
}
for(let y=0;y<1024;y+=8){
ctx.fillStyle='rgba(242,247,252,0.6)';
ctx.fillRect(0,y,8+rng()*14,10);ctx.fillRect(256-(8+rng()*14),y,22,10);
}
ctx.fillStyle='#f2ede0';ctx.fillRect(18,12,6,1000);ctx.fillRect(232,12,6,1000);
for(let i=0;i<6;i++){ const x=36+i*32;ctx.fillRect(x,896,16,84);ctx.fillRect(x,44,16,84);}
ctx.fillStyle='#f5f0e1';ctx.font='900 74px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
ctx.fillText(rwyNum,128,820);
ctx.fillRect(62,690,32,58);ctx.fillRect(162,690,32,58);
for(let y=160;y<740;y+=64)ctx.fillRect(123,y,10,36);
for(let i=0;i<42;i++){ctx.fillStyle='rgba(12,15,20,0.24)';ctx.fillRect(82+rng()*92,520+rng()*290,3+rng()*4,30+rng()*70);}
const tex= new THREE.CanvasTexture(c);tex.anisotropy=4;tex.colorSpace=THREE.SRGBColorSpace; return tex;
}
export function createAircraftTexture(airframe){
const c=mkCanvas(256,256),ctx=c.getContext('2d'),rng=mulberry32(airframe.id.length*919);
ctx.fillStyle=airframe.livery.primary;ctx.fillRect(0,0,256,256);
for(let y=0;y<256;y+=2){ctx.fillStyle=rng()>0.5?'rgba(255,255,255,0.08)':'rgba(18,26,38,0.04)';ctx.fillRect(0,y,256,1);}
ctx.fillStyle=airframe.livery.accent;ctx.fillRect(0,88,256,52);
ctx.fillStyle=airframe.livery.stripe;ctx.fillRect(0,140,256,12);ctx.fillRect(0,76,256,8);
ctx.strokeStyle='rgba(20,28,38,0.28)';ctx.lineWidth=1.4;
for(let x=32;x<256;x+=64){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,256);ctx.stroke();}
ctx.fillStyle='rgba(20,28,38,0.24)';
for(let x=38;x<256;x+=64)for(let y=12;y<256;y+=16)ctx.fillRect(x,y,2,2);
ctx.fillStyle='#182230';ctx.font='800 32px monospace';ctx.fillText(airframe.code,18,206);
const tex= new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace; return tex;
}
export function createCloudTexture(){
const c=mkCanvas(128,128),ctx=c.getContext('2d'),g=ctx.createRadialGradient(64,58,8,64,64,62);
g.addColorStop(0,'rgba(255,255,255,0.95)');g.addColorStop(0.5,'rgba(222,232,246,0.62)');g.addColorStop(1,'rgba(196,210,232,0)');
ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
const tex= new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace; return tex;
}
export function createApronTexture(){
const c=mkCanvas(256,256),ctx=c.getContext('2d'),rng=mulberry32(421);
ctx.fillStyle='#4a5460';ctx.fillRect(0,0,256,256);
for(let i=0;i<3200;i++){ctx.fillStyle=rng()>0.5?'rgba(255,255,255,0.08)':'rgba(15,20,28,0.16)';ctx.fillRect(rng()*256,rng()*256,2,2);}
ctx.strokeStyle='rgba(22,28,36,0.45)';ctx.lineWidth=2;
for(let g=0;g<=256;g+=64){ctx.beginPath();ctx.moveTo(g,0);ctx.lineTo(g,256);ctx.stroke();ctx.beginPath();ctx.moveTo(0,g);ctx.lineTo(256,g);ctx.stroke();}
ctx.strokeStyle='#e8a82c';ctx.lineWidth=5;ctx.setLineDash([16,12]);ctx.beginPath();ctx.moveTo(0,210);ctx.lineTo(256,210);ctx.stroke();
const tex= new THREE.CanvasTexture(c);tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(3,3);tex.colorSpace=THREE.SRGBColorSpace; return tex;
}
export function createCorrugatedTexture(baseHex='#c8bfb0',seamHex='#6e6659'){
const c=mkCanvas(128,128),ctx=c.getContext('2d'),rng=mulberry32(baseHex.charCodeAt(1)*77);
ctx.fillStyle=baseHex;ctx.fillRect(0,0,128,128);
for(let x=0;x<128;x+=8){ctx.fillStyle='rgba(255,255,255,0.11)';ctx.fillRect(x,0,3,128);ctx.fillStyle='rgba(0,0,0,0.14)';ctx.fillRect(x+4,0,2,128);}
ctx.fillStyle=seamHex;ctx.fillRect(0,62,128,3);
for(let i=0;i<600;i++){ctx.fillStyle=rng()>0.5?'rgba(255,255,255,0.06)':'rgba(15,20,28,0.1)';ctx.fillRect(rng()*128,rng()*128,2,2);}
const tex= new THREE.CanvasTexture(c);tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(2,1);tex.colorSpace=THREE.SRGBColorSpace; return tex;
}
export function createWindsockTexture(){
const c=mkCanvas(64,128),ctx=c.getContext('2d');
for(let i=0;i<5;i++){ctx.fillStyle=i % 2===0?'#ff551a':'#f7f4ec';ctx.fillRect(0,i*26,64,26);}
const tex= new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace; return tex;
}
