import*as THREE from'three';
import{mulberry32}from'./math.js';
import{createCloudTexture}from'./textures.js';
const makePoints=(arr,mat)=>{const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(arr,3));return new THREE.Points(geo,mat);};
export function createParticleSystem(sector){
const count=sector.precip==='snow'?380:210,arr=new Float32Array(count*3),rng=mulberry32(1299);
for(let i=0;i<count;i++){arr[i*3]=(rng()-.5)*160;arr[i*3+1]=(rng()-.5)*85;arr[i*3+2]=(rng()-.5)*180;}
const snowPoints=makePoints(arr,new THREE.PointsMaterial({map:createCloudTexture(),color:0xffffff,size:sector.precip==='snow'?2.25:1.25,transparent:true,opacity:.64,depthWrite:false}));
const burstPoints=makePoints(new Float32Array(96),new THREE.PointsMaterial({color:0xffd166,size:2.6,transparent:true,opacity:0,depthWrite:false}));
return{snowPoints,burstPoints,bVel:Array.from({length:32},()=>({x:0,y:0,z:0})),burstLife:0};
}
export function spawnRingBurst(ps,pos){
const attr=ps.burstPoints.geometry.attributes.position,rng=mulberry32(Math.round(Math.abs(pos.x*13+pos.z*7)));
for(let i=0;i<32;i++){const ang=i/32*Math.PI*2,spd=12+rng()*18;attr.setXYZ(i,pos.x,pos.y,pos.z);ps.bVel[i]={x:Math.cos(ang)*spd,y:Math.sin(ang)*spd,z:(rng()-.5)*8};}
attr.needsUpdate=true;ps.burstLife=1;ps.burstPoints.material.opacity=1;
}
export function updateParticles(ps,flight,sector,dt,visible){
ps.snowPoints.visible=visible;
if(visible){
ps.snowPoints.position.set(flight.x,flight.y,flight.z-40);const attr=ps.snowPoints.geometry.attributes.position,windDx=-flight.crosswindKt*.45;
for(let i=0;i<attr.count;i++){
let px=attr.getX(i)+windDx*dt,py=attr.getY(i)-dt*(sector.precip==='snow'?18:10),pz=attr.getZ(i)+dt*flight.speedMs*.8;
if(px>80)px=-80;else if(px<-80)px=80;if(py<-42)py=42;if(pz>90)pz=-90;attr.setXYZ(i,px,py,pz);
}
attr.needsUpdate=true;
}
if(ps.burstLife>0){
ps.burstLife=Math.max(0,ps.burstLife-dt*1.4);ps.burstPoints.material.opacity=ps.burstLife;const attr=ps.burstPoints.geometry.attributes.position;
for(let i=0;i<32;i++)attr.setXYZ(i,attr.getX(i)+ps.bVel[i].x*dt,attr.getY(i)+ps.bVel[i].y*dt,attr.getZ(i)+ps.bVel[i].z*dt);
attr.needsUpdate=true;
}
}