import*as THREE from'three';
import{getAirfieldForSector}from'./config.js';
import{clamp,lerp,mulberry32}from'./math.js';
import{createTerrainTexture}from'./textures.js';
const smooth=t=>t*t*(3-2*t);
function hash2(ix,iz,seed){let n=Math.imul(ix,374761393)+Math.imul(iz,668265263)+Math.imul(seed,1442695041);n=(n^(n>>>13))>>>0;n=Math.imul(n,1274126177)>>>0;return((n^(n>>>16))>>>0)/4294967296;}
function valueNoise(x,z,seed){const ix=Math.floor(x),iz=Math.floor(z),ux=smooth(x-ix),uz=smooth(z-iz);return lerp(lerp(hash2(ix,iz,seed),hash2(ix+1,iz,seed),ux),lerp(hash2(ix,iz+1,seed),hash2(ix+1,iz+1,seed),ux),uz);}
function ridgedFbm(x,z,seed){let sum=0,amp=.55,freq=1;for(let i=0;i<4;i++){const ridge=1-Math.abs(valueNoise(x*freq,z*freq,seed+i*31)*2-1);sum+=ridge*ridge*amp;freq*=2.08;amp*=.48;}return sum;}
export function getRunwayElevationAt(field,z){return field.baseY+clamp((field.centerZ+field.lengthM*.5-z)/field.lengthM,0,1)*field.lengthM*field.slopeRatio;}
export function sampleRawHeight(x,z,sectorId){
const seed=sectorId==='sera'?202:sectorId==='nubra'?303:sectorId==='chomo'?404:101,field=getAirfieldForSector(sectorId);
const valleyCenter=Math.sin(z*.0028+seed)*140,valleyWidth=sectorId==='sera'?240:sectorId==='nubra'?340:300,corridor=clamp((Math.abs(x-valleyCenter)-valleyWidth*.35)/valleyWidth,0,1);
let h=24+ridgedFbm(x*.00145,z*.00145,seed)*(230+360*corridor)+valueNoise(x*.0055,z*.0055,seed+77)*28;
const approach=clamp((z-(field.centerZ-40))/900,0,1);h=lerp(h*.32+22,h,lerp(clamp(Math.abs(x-field.centerX)/210,0,1),1,1-approach*.85));
const distBack=field.centerZ-field.lengthM*.5-z;if(distBack>0){const wall=clamp(distBack/620,0,1);h=Math.max(h,field.baseY+25+wall*wall*(210+ridgedFbm(x*.0021,z*.0021,seed+55)*440));}
const sidePull=Math.max(0,Math.abs(x)-290)/550;if(sidePull>0)h+=sidePull*sidePull*(170+ridgedFbm(x*.0026,z*.0026,seed+99)*280);
const dx=Math.abs(x-field.centerX),dz=z-field.centerZ,rwyW=field.widthM*.5+34,rwyL=field.lengthM*.5+48;
if(dx<rwyW+85&&Math.abs(dz)<rwyL+90)h=lerp(getRunwayElevationAt(field,z)-.35,h,smooth(Math.max(clamp((dx-rwyW)/85,0,1),clamp((Math.abs(dz)-rwyL)/90,0,1))));
const apronDx=Math.abs(x-(field.centerX+52)),apronDz=Math.abs(z-(field.centerZ-55));
if(apronDx<70&&apronDz<70)h=lerp(getRunwayElevationAt(field,field.centerZ-55)-.3,h,smooth(Math.max(clamp((apronDx-42)/28,0,1),clamp((apronDz-42)/28,0,1))));
const beyond=z-(field.centerZ+field.lengthM*.5+14);if(beyond>0&&beyond<260&&dx<140)h=lerp(h,Math.min(h,54),clamp(beyond/90,0,1)*(1-clamp((dx-40)/100,0,1))*.85);
return clamp(h,12,920);
}
export function getRidgeDraftFpm(x,z,sectorId,windKt){return clamp(-((sampleRawHeight(x+35,z,sectorId)-sampleRawHeight(x-35,z,sectorId))/70)*windKt*26,-420,420);}
export function buildTerrainMesh(sector){
const geo=new THREE.PlaneGeometry(2800,2800,124,124);geo.rotateX(-Math.PI/2);const pos=geo.attributes.position,colors=new Float32Array(pos.count*3);
const snowCol=new THREE.Color(sector.snowTint),rockCol=new THREE.Color(sector.rockTint),valleyCol=new THREE.Color(sector.valleyTint),warmCol=new THREE.Color('#d9b187'),coolCol=new THREE.Color('#3a5272'),tmp=new THREE.Color();
for(let i=0;i<pos.count;i++){const z=pos.getZ(i)-300;pos.setZ(i,z);pos.setY(i,sampleRawHeight(pos.getX(i),z,sector.id));}
geo.computeVertexNormals();const norm=geo.attributes.normal;
for(let i=0;i<pos.count;i++){
const y=pos.getY(i),ny=norm.getY(i),nx=norm.getX(i);
if(y>200&&ny>.55)tmp.copy(snowCol);else if(ny<.66)tmp.set('#344456').lerp(rockCol,.35);else if(y>122&&ny>.62)tmp.copy(rockCol).lerp(snowCol,(y-122)/90);else if(y<90)tmp.copy(valleyCol).lerp(rockCol,Math.max(0,(y-25)/75));else tmp.copy(rockCol);
if(nx<-.15&&sector.id==='khangri')tmp.lerp(warmCol,.28);else if(nx>.2)tmp.lerp(coolCol,.24);colors[i*3]=tmp.r;colors[i*3+1]=tmp.g;colors[i*3+2]=tmp.b;
}
geo.setAttribute('color',new THREE.BufferAttribute(colors,3));const mesh=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({map:createTerrainTexture(sector.id),vertexColors:true,roughness:.92,metalness:.02}));mesh.receiveShadow=true;return mesh;
}
export function buildAlpinePines(sector){
const group=new THREE.Group(),rng=mulberry32(sector.id==='sera'?88:44),field=getAirfieldForSector(sector.id),maxCount=210;
const lower=new THREE.InstancedMesh(new THREE.ConeGeometry(5.2,13,6),new THREE.MeshStandardMaterial({color:'#1b3830',roughness:.95}),maxCount);
const upper=new THREE.InstancedMesh(new THREE.ConeGeometry(3.4,9.5,6),new THREE.MeshStandardMaterial({color:'#d8e6f0',roughness:.85}),maxCount);
const dummyA=new THREE.Object3D(),dummyB=new THREE.Object3D();let placed=0;
const stamp=(inst,obj,x,y,z,s,r)=>{obj.position.set(x,y,z);obj.scale.setScalar(s);obj.rotation.y=r;obj.updateMatrix();inst.setMatrixAt(placed,obj.matrix);};
for(let i=0;i<950&&placed<maxCount;i++){
const x=(rng()-.5)*1400,z=-900+rng()*1400;if(Math.abs(x-field.centerX)<120&&Math.abs(z-field.centerZ)<250)continue;
const y=sampleRawHeight(x,z,sector.id);if(y<40||y>176)continue;const scale=.72+rng()*.92,rot=rng()*Math.PI*2;
stamp(lower,dummyA,x,y+5.5*scale,z,scale,rot);stamp(upper,dummyB,x,y+11.2*scale,z,scale,rot+.5);placed++;
}
lower.count=upper.count=placed;group.add(lower,upper);return group;
}