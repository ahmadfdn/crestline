import * as THREE from 'three';
import {getAirfieldForSector} from './config.js';
import {clamp,lerp,mulberry32} from './math.js';
import {createTerrainTexture} from './textures.js';
function hash2(ix,iz,seed){
let n=Math.imul(ix,374761393)+Math.imul(iz,668265263)+Math.imul(seed,1442695041);
n=(n ^(n>>>13))>>>0;
n=Math.imul(n,1274126177)>>>0;
return ((n ^(n>>>16))>>>0) / 4294967296;
}
function valueNoise(x,z,seed){
const ix=Math.floor(x),iz=Math.floor(z),fx=x-ix,fz=z-iz;
const ux=fx*fx*(3-2*fx),uz=fz*fz*(3-2*fz);
return lerp(lerp(hash2(ix,iz,seed),hash2(ix+1,iz,seed),ux),lerp(hash2(ix,iz+1,seed),hash2(ix+1,iz+1,seed),ux),uz);
}
function ridgedFbm(x,z,seed){
let sum=0,amp=0.55,freq=1;
for(let i=0;i<4;i++){
const r=1-Math.abs(valueNoise(x*freq,z*freq,seed+i*31)*2-1);
sum+=r*r*amp;freq*=2.08;amp*=0.48;
}
return sum;
}
export function getRunwayElevationAt(af,z){
return af.baseY+clamp((af.centerZ+af.lengthM*0.5-z) / af.lengthM,0,1)*af.lengthM*af.slopeRatio;
}
export function sampleRawHeight(x,z,sectorId){
const seed=sectorId==='sera'?202:sectorId==='nubra'?303:101;
const af=getAirfieldForSector(sectorId);
const valleyCenter=Math.sin(z*0.0028+seed)*140;
const vw=sectorId==='sera'?240:sectorId==='nubra'?340:300;
const corridor=clamp((Math.abs(x-valleyCenter)-vw*0.35) / vw,0,1);
let h=24+ridgedFbm(x*0.00145,z*0.00145,seed)*(230+360*corridor)+valueNoise(x*0.0055,z*0.0055,seed+77)*28;
const afFactor=clamp((z-(af.centerZ-40)) / 900,0,1);
h=lerp(h*0.32+22,h,lerp(clamp(Math.abs(x-af.centerX) / 210,0,1),1,1-afFactor*0.85));
const distBehind=(af.centerZ-af.lengthM*0.5)-z;
if(distBehind>0){
const wall=clamp(distBehind / 620,0,1);
h=Math.max(h,af.baseY+25+wall*wall*(210+ridgedFbm(x*0.0021,z*0.0021,seed+55)*440));
}
const sideSpire=Math.max(0,Math.abs(x)-290) / 550;
if(sideSpire>0)h+=sideSpire*sideSpire*(170+ridgedFbm(x*0.0026,z*0.0026,seed+99)*280);
const dx=Math.abs(x-af.centerX),dz=z-af.centerZ;
const rHW=af.widthM*0.5+34,rHL=af.lengthM*0.5+48;
if(dx<rHW+85&&Math.abs(dz)<rHL+90){
const bl=Math.max(clamp((dx-rHW) / 85,0,1),clamp((Math.abs(dz)-rHL) / 90,0,1));
h=lerp(getRunwayElevationAt(af,z)-0.35,h,bl*bl*(3-2*bl));
}
const adx=Math.abs(x-(af.centerX+52)),adz=Math.abs(z-(af.centerZ-55));
if(adx<70&&adz<70){
const bl=Math.max(clamp((adx-42) / 28,0,1),clamp((adz-42) / 28,0,1));
h=lerp(getRunwayElevationAt(af,af.centerZ-55)-0.3,h,bl*bl*(3-2*bl));
}
const bThr=z-(af.centerZ+af.lengthM*0.5+14);
if(bThr>0&&bThr<260&&dx<140){
h=lerp(h,Math.min(h,54),clamp(bThr / 90,0,1)*(1-clamp((dx-40) / 100,0,1))*0.85);
}
return clamp(h,12,920);
}
export function getRidgeDraftFpm(x,z,sectorId,windKt){
const slopeX=(sampleRawHeight(x+35,z,sectorId)-sampleRawHeight(x-35,z,sectorId)) / 70;
return clamp(-slopeX*windKt*26,-420,420);
}
export function buildTerrainMesh(sector){
const geo= new THREE.PlaneGeometry(2800,2800,124,124);geo.rotateX(-Math.PI / 2);
const pos=geo.attributes.position,colors= new Float32Array(pos.count*3);
const snowC= new THREE.Color(sector.snowTint),rockC= new THREE.Color(sector.rockTint),valC= new THREE.Color(sector.valleyTint),warmC= new THREE.Color('#d2a37d'),coolC= new THREE.Color('#3a506e'),tmp= new THREE.Color();
for(let i=0;i<pos.count;i++){ const z=pos.getZ(i)-300;pos.setZ(i,z);pos.setY(i,sampleRawHeight(pos.getX(i),z,sector.id));}
geo.computeVertexNormals();
const norm=geo.attributes.normal;
for(let i=0;i<pos.count;i++){
const y=pos.getY(i),ny=norm.getY(i),nx=norm.getX(i);
if(y>205&&ny>0.56)tmp.copy(snowC);
else if(y>125&&ny>0.63)tmp.copy(rockC).lerp(snowC,(y-125) / 90);
else if(y<90)tmp.copy(valC).lerp(rockC,Math.max(0,(y-25) / 75));
else tmp.copy(rockC);
if(nx<-0.15&&sector.id==='khangri')tmp.lerp(warmC,0.36);
else if(nx>0.2)tmp.lerp(coolC,0.26);
colors[i*3]=tmp.r;colors[i*3+1]=tmp.g;colors[i*3+2]=tmp.b;
}
geo.setAttribute('color', new THREE.BufferAttribute(colors,3));
const mesh= new THREE.Mesh(geo, new THREE.MeshStandardMaterial({map:createTerrainTexture(sector.id),vertexColors:true,roughness:0.92,metalness:0.02}));
mesh.receiveShadow=true;
return mesh;
}
export function buildAlpinePines(sector){
const grp= new THREE.Group();
const rng=mulberry32(sector.id==='sera'?88:44);
const af=getAirfieldForSector(sector.id);
const count=135;
const lower= new THREE.InstancedMesh(new THREE.ConeGeometry(5.2,13,6), new THREE.MeshStandardMaterial({color:'#1b3830',roughness:0.95}),count);
const upper= new THREE.InstancedMesh(new THREE.ConeGeometry(3.6,11,6), new THREE.MeshStandardMaterial({color:'#274c41',roughness:0.92}),count);
const d1= new THREE.Object3D(),d2= new THREE.Object3D();
let placed=0;
for(let i=0;i<650&&placed<count;i++){
const x=(rng()-0.5)*1400,z=-900+rng()*1400;
if(Math.abs(x-af.centerX)<120&&Math.abs(z-af.centerZ)<250)continue;
const y=sampleRawHeight(x,z,sector.id);
if(y<40||y>176)continue;
const s=0.72+rng()*0.92,rot=rng()*Math.PI*2;
d1.position.set(x,y+5.5*s,z);d1.scale.setScalar(s);d1.rotation.y=rot;d1.updateMatrix();
d2.position.set(x,y+11.2*s,z);d2.scale.setScalar(s);d2.rotation.y=rot+0.5;d2.updateMatrix();
lower.setMatrixAt(placed,d1.matrix);upper.setMatrixAt(placed++,d2.matrix);
}
lower.count=upper.count=placed;
grp.add(lower,upper);
return grp;
}
