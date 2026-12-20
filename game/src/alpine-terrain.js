import*as THREE from'three';
import{getAirfieldForSector}from'./config.js';
import{clamp,lerp,mulberry32}from'./math.js';
import{createTerrainTexture}from'./textures.js';
function h2(ix,iz,sd){let n=Math.imul(ix,374761393)+Math.imul(iz,668265263)+Math.imul(sd,1442695041);n=(n^(n>>>13))>>>0;n=Math.imul(n,1274126177)>>>0;return((n^(n>>>16))>>>0)/4294967296;}
function vn(x,z,sd){const ix=Math.floor(x),iz=Math.floor(z),fx=x-ix,fz=z-iz,ux=fx*fx*(3-2*fx),uz=fz*fz*(3-2*fz);return lerp(lerp(h2(ix,iz,sd),h2(ix+1,iz,sd),ux),lerp(h2(ix,iz+1,sd),h2(ix+1,iz+1,sd),ux),uz);}
function rFbm(x,z,sd){let s=0,a=.55,f=1;for(let i=0;i<4;i++){const r=1-Math.abs(vn(x*f,z*f,sd+i*31)*2-1);s+=r*r*a;f*=2.08;a*=.48;}return s;}
export function getRunwayElevationAt(af,z){return af.baseY+clamp((af.centerZ+af.lengthM*.5-z)/af.lengthM,0,1)*af.lengthM*af.slopeRatio;}
export function sampleRawHeight(x,z,sId){
const sd=sId==='sera'?202:sId==='nubra'?303:sId==='chomo'?404:101,af=getAirfieldForSector(sId);
const vc=Math.sin(z*.0028+sd)*140,vw=sId==='sera'?240:sId==='nubra'?340:300,cor=clamp((Math.abs(x-vc)-vw*.35)/vw,0,1);
let h=24+rFbm(x*.00145,z*.00145,sd)*(230+360*cor)+vn(x*.0055,z*.0055,sd+77)*28;
const afF=clamp((z-(af.centerZ-40))/900,0,1);h=lerp(h*.32+22,h,lerp(clamp(Math.abs(x-af.centerX)/210,0,1),1,1-afF*.85));
const db=af.centerZ-af.lengthM*.5-z;if(db>0){const w=clamp(db/620,0,1);h=Math.max(h,af.baseY+25+w*w*(210+rFbm(x*.0021,z*.0021,sd+55)*440));}
const sp=Math.max(0,Math.abs(x)-290)/550;if(sp>0)h+=sp*sp*(170+rFbm(x*.0026,z*.0026,sd+99)*280);
const dx=Math.abs(x-af.centerX),dz=z-af.centerZ,rHW=af.widthM*.5+34,rHL=af.lengthM*.5+48;
if(dx<rHW+85&&Math.abs(dz)<rHL+90){const b=Math.max(clamp((dx-rHW)/85,0,1),clamp((Math.abs(dz)-rHL)/90,0,1));h=lerp(getRunwayElevationAt(af,z)-.35,h,b*b*(3-2*b));}
const ax=Math.abs(x-(af.centerX+52)),az=Math.abs(z-(af.centerZ-55));
if(ax<70&&az<70){const b=Math.max(clamp((ax-42)/28,0,1),clamp((az-42)/28,0,1));h=lerp(getRunwayElevationAt(af,af.centerZ-55)-.3,h,b*b*(3-2*b));}
const bt=z-(af.centerZ+af.lengthM*.5+14);if(bt>0&&bt<260&&dx<140)h=lerp(h,Math.min(h,54),clamp(bt/90,0,1)*(1-clamp((dx-40)/100,0,1))*.85);
return clamp(h,12,920);
}
export function getRidgeDraftFpm(x,z,sId,wKt){return clamp(-((sampleRawHeight(x+35,z,sId)-sampleRawHeight(x-35,z,sId))/70)*wKt*26,-420,420);}
export function buildTerrainMesh(sc){
const g=new THREE.PlaneGeometry(2800,2800,124,124);g.rotateX(-Math.PI/2);const p=g.attributes.position,c=new Float32Array(p.count*3);
const sC=new THREE.Color(sc.snowTint),rC=new THREE.Color(sc.rockTint),vC=new THREE.Color(sc.valleyTint),wC=new THREE.Color('#d2a37d'),cC=new THREE.Color('#3a506e'),t=new THREE.Color();
for(let i=0;i<p.count;i++){const z=p.getZ(i)-300;p.setZ(i,z);p.setY(i,sampleRawHeight(p.getX(i),z,sc.id));}
g.computeVertexNormals();const n=g.attributes.normal;
for(let i=0;i<p.count;i++){
const y=p.getY(i),ny=n.getY(i),nx=n.getX(i);
if(y>205&&ny>.56)t.copy(sC);else if(y>125&&ny>.63)t.copy(rC).lerp(sC,(y-125)/90);else if(y<90)t.copy(vC).lerp(rC,Math.max(0,(y-25)/75));else t.copy(rC);
if(nx<-.15&&sc.id==='khangri')t.lerp(wC,.36);else if(nx>.2)t.lerp(cC,.26);c[i*3]=t.r;c[i*3+1]=t.g;c[i*3+2]=t.b;
}
g.setAttribute('color',new THREE.BufferAttribute(c,3));const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({map:createTerrainTexture(sc.id),vertexColors:true,roughness:.92,metalness:.02}));m.receiveShadow=true;return m;
}
export function buildAlpinePines(sc){
const grp=new THREE.Group(),rng=mulberry32(sc.id==='sera'?88:44),af=getAirfieldForSector(sc.id),cnt=135;
const lo=new THREE.InstancedMesh(new THREE.ConeGeometry(5.2,13,6),new THREE.MeshStandardMaterial({color:'#1b3830',roughness:.95}),cnt);
const hi=new THREE.InstancedMesh(new THREE.ConeGeometry(3.4,9.5,6),new THREE.MeshStandardMaterial({color:'#d8e6f0',roughness:.85}),cnt);
const d1=new THREE.Object3D(),d2=new THREE.Object3D();let pl=0;
for(let i=0;i<650&&pl<cnt;i++){
const x=(rng()-.5)*1400,z=-900+rng()*1400;if(Math.abs(x-af.centerX)<120&&Math.abs(z-af.centerZ)<250)continue;
const y=sampleRawHeight(x,z,sc.id);if(y<40||y>176)continue;const s=.72+rng()*.92,r=rng()*Math.PI*2;
d1.position.set(x,y+5.5*s,z);d1.scale.setScalar(s);d1.rotation.y=r;d1.updateMatrix();
d2.position.set(x,y+11.2*s,z);d2.scale.setScalar(s);d2.rotation.y=r+.5;d2.updateMatrix();lo.setMatrixAt(pl,d1.matrix);hi.setMatrixAt(pl++,d2.matrix);
}
lo.count=hi.count=pl;grp.add(lo,hi);return grp;
}