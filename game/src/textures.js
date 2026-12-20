import*as THREE from'three';
import{mulberry32}from'./math.js';
const makeCanvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d')];};
const toTex=(canvas,rx=0,ry=0)=>{const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;if(rx){tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(rx,ry);}return tex;};
const speckle=(ctx,rng,count,w,h,light,dark,maxSz)=>{for(let i=0;i<count;i++){const sz=maxSz?1+rng()*maxSz:2;ctx.fillStyle=rng()>.5?light:dark;ctx.fillRect(rng()*w,rng()*h,sz,sz);}};
const rect=(ctx,c,x,y,w,h)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
export function createTerrainTexture(sectorId){
const[canvas,ctx]=makeCanvas(256,256),rng=mulberry32(sectorId==='sera'?912:sectorId==='nubra'?408:517);
rect(ctx,'#d4d9df',0,0,256,256);ctx.lineWidth=1;
for(let i=0;i<64;i++){ctx.strokeStyle=i%2?'rgba(42,56,74,.12)':'rgba(255,255,255,.22)';ctx.beginPath();ctx.moveTo(0,i*4);ctx.lineTo(256,i*4+(rng()-.5)*18);ctx.stroke();}
speckle(ctx,rng,3600,256,256,'rgba(255,255,255,.2)','rgba(30,42,58,.14)',1.4);return toTex(canvas,28,28);
}
export function createRunwayTexture(rwyNum){
const[canvas,ctx]=makeCanvas(256,1024),rng=mulberry32(7331);rect(ctx,'#2d3540',0,0,256,1024);
speckle(ctx,rng,6000,256,1024,'rgba(255,255,255,.06)','rgba(8,12,18,.2)',1.8);
ctx.fillStyle='rgba(242,247,252,.6)';for(let y=0;y<1024;y+=8){ctx.fillRect(0,y,8+rng()*14,10);ctx.fillRect(256-(8+rng()*14),y,22,10);}
rect(ctx,'#f2ede0',18,12,6,1000);ctx.fillRect(232,12,6,1000);
for(let i=0;i<6;i++){const bx=36+i*32;ctx.fillRect(bx,896,16,84);ctx.fillRect(bx,44,16,84);}
ctx.font='900 74px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(rwyNum,128,820);
ctx.fillRect(62,690,32,58);ctx.fillRect(162,690,32,58);for(let y=160;y<740;y+=64)ctx.fillRect(123,y,10,36);
ctx.fillStyle='rgba(12,15,20,.24)';for(let i=0;i<42;i++)ctx.fillRect(82+rng()*92,520+rng()*290,3+rng()*4,30+rng()*70);
const tex=toTex(canvas);tex.anisotropy=4;return tex;
}
export function createAircraftTexture(airframe){
const[canvas,ctx]=makeCanvas(256,256),rng=mulberry32(airframe.id.length*919);rect(ctx,airframe.livery.primary,0,0,256,256);
for(let y=0;y<256;y+=2){ctx.fillStyle=rng()>.5?'rgba(255,255,255,.08)':'rgba(18,26,38,.04)';ctx.fillRect(0,y,256,1);}
rect(ctx,airframe.livery.accent,0,88,256,52);ctx.fillRect(0,22,256,14);rect(ctx,airframe.livery.stripe,0,140,256,12);ctx.fillRect(0,76,256,8);ctx.fillRect(0,36,256,5);
ctx.strokeStyle='rgba(20,28,38,.28)';ctx.lineWidth=1.4;for(let px=32;px<256;px+=64){ctx.beginPath();ctx.moveTo(px,0);ctx.lineTo(px,256);ctx.stroke();}
ctx.fillStyle='rgba(20,28,38,.24)';for(let px=38;px<256;px+=64)for(let py=12;py<256;py+=16)ctx.fillRect(px,py,2,2);
ctx.fillStyle='#182230';ctx.font='900 38px monospace';ctx.fillText(airframe.code,18,206);ctx.fillText(airframe.code,124,62);return toTex(canvas);
}
export function createCloudTexture(){
const[canvas,ctx]=makeCanvas(128,128),grad=ctx.createRadialGradient(64,58,8,64,64,62);
grad.addColorStop(0,'rgba(255,255,255,.95)');grad.addColorStop(.5,'rgba(222,232,246,.62)');grad.addColorStop(1,'rgba(196,210,232,0)');
ctx.fillStyle=grad;ctx.fillRect(0,0,128,128);return toTex(canvas);
}
export function createApronTexture(){
const[canvas,ctx]=makeCanvas(512,512),rng=mulberry32(421);ctx.fillStyle='#4a5460';ctx.fillRect(0,0,512,512);
speckle(ctx,rng,7500,512,512,'rgba(255,255,255,.09)','rgba(12,18,26,.2)',1.4);
ctx.strokeStyle='rgba(18,24,32,.5)';ctx.lineWidth=3;for(let g=0;g<=512;g+=128){ctx.beginPath();ctx.moveTo(g,0);ctx.lineTo(g,512);ctx.moveTo(0,g);ctx.lineTo(512,g);ctx.stroke();}
ctx.fillStyle='rgba(16,18,22,.22)';for(let i=0;i<6;i++)ctx.fillRect(80+i*62,140+rng()*80,26,180);
for(let x=0;x<512;x+=32){ctx.fillStyle=x%64?'#161c24':'#f0a435';ctx.fillRect(x,438,32,14);}
ctx.fillStyle='rgba(236,244,252,.36)';for(let x=0;x<512;x+=12)ctx.fillRect(x,0,14,14+rng()*18);
return toTex(canvas,2,2);
}
export function createCorrugatedTexture(base='#c8bfb0',seam='#6e6659'){
const[canvas,ctx]=makeCanvas(128,128),rng=mulberry32(base.charCodeAt(1)*77);ctx.fillStyle=base;ctx.fillRect(0,0,128,128);
for(let px=0;px<128;px+=8){ctx.fillStyle='rgba(255,255,255,.11)';ctx.fillRect(px,0,3,128);ctx.fillStyle='rgba(0,0,0,.14)';ctx.fillRect(px+4,0,2,128);}
ctx.fillStyle=seam;ctx.fillRect(0,62,128,3);speckle(ctx,rng,600,128,128,'rgba(255,255,255,.06)','rgba(15,20,28,.1)',0);return toTex(canvas,2,1);
}
export function createWindsockTexture(){const[canvas,ctx]=makeCanvas(64,128);for(let i=0;i<5;i++){ctx.fillStyle=i%2?'#f7f4ec':'#ff551a';ctx.fillRect(0,i*26,64,26);}return toTex(canvas);}