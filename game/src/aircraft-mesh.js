import * as THREE from 'three';
import {createAircraftTexture} from './textures.js';
function addInk(mesh,scale=1.032,color=0x131a24){
const out= new THREE.Mesh(mesh.geometry, new THREE.MeshBasicMaterial({color,side:THREE.BackSide}));
out.scale.setScalar(scale);mesh.add(out);
}
function makeWingGeo(span){
const s= new THREE.Shape();
s.moveTo(-1.05,0);s.quadraticCurveTo(-0.45,0.28,0.25,0.2);s.lineTo(0.95,0.03);
s.lineTo(0.95,-0.02);s.quadraticCurveTo(0,-0.09,-1.05,0);
const geo= new THREE.ExtrudeGeometry(s,{depth:span,bevelEnabled:true,bevelThickness:0.04,bevelSize:0.03,bevelSegments:1});
geo.rotateY(Math.PI / 2);geo.translate(-span / 2,0,0);
return geo;
}
export function buildAircraftMesh(airframe){
const root= new THREE.Group();
const hullTex=createAircraftTexture(airframe);
const pMat= new THREE.MeshStandardMaterial({map:hullTex,roughness:0.38,metalness:0.16});
const aMat= new THREE.MeshStandardMaterial({color:airframe.livery.accent,roughness:0.34,metalness:0.2});
const sMat= new THREE.MeshStandardMaterial({color:airframe.livery.stripe,roughness:0.44,metalness:0.26});
const mMat= new THREE.MeshStandardMaterial({color:airframe.livery.metal,roughness:0.3,metalness:0.75});
const tMat= new THREE.MeshStandardMaterial({color:0x1a1e24,roughness:0.88,metalness:0.05});
const gMat= new THREE.MeshStandardMaterial({color:0x223e54,emissive:0x70481e,emissiveIntensity:0.38,roughness:0.1,metalness:0.72});
const fuseShape= new THREE.Shape();
fuseShape.moveTo(-0.78,-0.68);fuseShape.lineTo(0.78,-0.68);fuseShape.lineTo(0.92,-0.08);
fuseShape.lineTo(0.76,0.82);fuseShape.quadraticCurveTo(0,0.98,-0.76,0.82);fuseShape.lineTo(-0.92,-0.08);fuseShape.closePath();
const cabinGeo= new THREE.ExtrudeGeometry(fuseShape,{depth:3.1,bevelEnabled:true,bevelThickness:0.12,bevelSize:0.08,bevelSegments:2});
cabinGeo.translate(0,0,-1.45);
const cabin= new THREE.Mesh(cabinGeo,pMat);cabin.castShadow=true;addInk(cabin,1.03);root.add(cabin);
const noseGeo= new THREE.CylinderGeometry(0.46,0.84,1.65,14);noseGeo.rotateX(Math.PI / 2);
const nose= new THREE.Mesh(noseGeo,aMat);nose.position.set(0,-0.04,-2.28);nose.castShadow=true;addInk(nose,1.038);root.add(nose);
const grille= new THREE.Mesh(new THREE.BoxGeometry(0.58,0.24,0.08),tMat);grille.position.set(0,-0.26,-3.08);root.add(grille);
const exhL= new THREE.Mesh(new THREE.CylinderGeometry(0.06,0.06,0.45,6),mMat);exhL.rotation.x=Math.PI*0.42;exhL.position.set(-0.56,-0.58,-2.2);
const exhR=exhL.clone();exhR.position.x=0.56;root.add(exhL,exhR);
const boomGeo= new THREE.CylinderGeometry(0.24,0.72,4.15,10);boomGeo.rotateX(Math.PI / 2);
const boom= new THREE.Mesh(boomGeo,pMat);boom.position.set(0,0.28,3.62);boom.castShadow=true;addInk(boom,1.035);root.add(boom);
const ant= new THREE.Mesh(new THREE.CylinderGeometry(0.02,0.03,0.9,5),sMat);ant.rotation.x=-0.35;ant.position.set(0,1.32,2.2);root.add(ant);
const ws= new THREE.Mesh(new THREE.BoxGeometry(1.52,0.64,1.24),gMat);ws.position.set(0,0.62,-1.08);ws.rotation.x=0.48;root.add(ws);
const sw= new THREE.Mesh(new THREE.BoxGeometry(1.88,0.46,1.85),gMat);sw.position.set(0,0.46,-0.05);root.add(sw);
const span=airframe.engines===2?12.8:10.8;
const wing= new THREE.Mesh(makeWingGeo(span-1.8),pMat);wing.position.set(0,0.94,-0.15);wing.castShadow=true;addInk(wing,1.022);root.add(wing);
const tipGeo= new THREE.BoxGeometry(1.15,0.24,1.72);
const lTip= new THREE.Mesh(tipGeo,aMat);lTip.position.set(-span*0.5+0.52,1.02,-0.15);addInk(lTip,1.04);
const rTip=lTip.clone();rTip.position.x=span*0.5-0.52;root.add(lTip,rTip);
const flapGeo= new THREE.BoxGeometry(2.9,0.1,0.52);
const leftFlap= new THREE.Mesh(flapGeo,aMat);leftFlap.position.set(-2.35,0.92,0.92);
const rightFlap= new THREE.Mesh(flapGeo,aMat);rightFlap.position.set(2.35,0.92,0.92);root.add(leftFlap,rightFlap);
for(const s of[-1,1]){
const st= new THREE.Mesh(new THREE.CylinderGeometry(0.05,0.05,2.8,6),sMat);
st.position.set(s*1.95,0.18,-0.18);st.rotation.z=-s*0.92;root.add(st);
}
const hStab= new THREE.Mesh(makeWingGeo(4.3),pMat);hStab.position.set(0,0.42,5.25);hStab.scale.set(1,0.65,0.55);addInk(hStab,1.04);root.add(hStab);
const finS= new THREE.Shape();
finS.moveTo(0,0);finS.lineTo(1.75,0);finS.lineTo(1.1,2.15);finS.lineTo(-0.35,2.15);finS.closePath();
const finGeo= new THREE.ExtrudeGeometry(finS,{depth:0.18,bevelEnabled:false});
finGeo.rotateY(-Math.PI / 2);finGeo.translate(0.09,0.42,4.35);
const vFin= new THREE.Mesh(finGeo,aMat);vFin.castShadow=true;addInk(vFin,1.036);root.add(vFin);
const vCap= new THREE.Mesh(new THREE.BoxGeometry(0.22,0.28,1.45),sMat);vCap.position.set(0,2.52,4.72);root.add(vCap);
const propGroups=[];
const engPos=airframe.engines===2?[[-2.55,0.72,-1.65],[2.55,0.72,-1.65]]:[[0,-0.04,-3.14]];
for(const [ex,ey,ez] of engPos){
if(airframe.engines===2){
const nac= new THREE.Mesh(new THREE.CylinderGeometry(0.36,0.46,1.9,10),aMat);
nac.rotation.x=Math.PI / 2;nac.position.set(ex,ey,ez+0.85);addInk(nac,1.045);root.add(nac);
}
const pg= new THREE.Group();pg.position.set(ex,ey,ez);
const sp= new THREE.Mesh(new THREE.ConeGeometry(0.28,0.62,12),sMat);sp.rotation.x=-Math.PI / 2;pg.add(sp);
const b1= new THREE.Mesh(new THREE.BoxGeometry(2.35,0.15,0.045),tMat);
const b2=b1.clone();b2.rotation.z=Math.PI / 2;pg.add(b1,b2);
pg.add(new THREE.Mesh(new THREE.CircleGeometry(1.22,24), new THREE.MeshBasicMaterial({color:0xe6edf5,transparent:true,opacity:0.22,side:THREE.DoubleSide,depthWrite:false})));
root.add(pg);propGroups.push(pg);
}
const gearGroup= new THREE.Group();
for(const s of[-1,1]){
const leg= new THREE.Mesh(new THREE.CylinderGeometry(0.065,0.055,1.5,6),mMat);
leg.position.set(s*0.94,-0.82,-0.5);leg.rotation.z=s*0.38;leg.castShadow=true;gearGroup.add(leg);
if(airframe.hasSkis){
const ski= new THREE.Mesh(new THREE.BoxGeometry(0.4,0.1,2.5),aMat);
ski.position.set(s*1.26,-1.48,-0.6);ski.castShadow=true;addInk(ski,1.06);gearGroup.add(ski);
} else {
const w= new THREE.Mesh(new THREE.CylinderGeometry(0.52,0.52,0.4,14),tMat);
w.rotation.z=Math.PI / 2;w.position.set(s*1.26,-1.42,-0.5);w.castShadow=true;addInk(w,1.05);
const hub= new THREE.Mesh(new THREE.CylinderGeometry(0.2,0.2,0.44,10),mMat);hub.rotation.z=Math.PI / 2;hub.position.copy(w.position);
gearGroup.add(w,hub);
}
}
const tw= new THREE.Mesh(new THREE.CylinderGeometry(0.22,0.22,0.14,10),tMat);tw.rotation.z=Math.PI / 2;tw.position.set(0,-0.22,5.25);gearGroup.add(tw);
root.add(gearGroup);
const navL= new THREE.Mesh(new THREE.SphereGeometry(0.15,8,8), new THREE.MeshBasicMaterial({color:0xff3b2f}));navL.position.set(-span*0.5,1.04,-0.35);
const navR= new THREE.Mesh(new THREE.SphereGeometry(0.15,8,8), new THREE.MeshBasicMaterial({color:0x34e06f}));navR.position.set(span*0.5,1.04,-0.35);
const glL= new THREE.Mesh(new THREE.SphereGeometry(0.38,8,8), new THREE.MeshBasicMaterial({color:0xff453a,transparent:true,opacity:0.34}));glL.position.copy(navL.position);
const glR= new THREE.Mesh(new THREE.SphereGeometry(0.38,8,8), new THREE.MeshBasicMaterial({color:0x34e06f,transparent:true,opacity:0.34}));glR.position.copy(navR.position);
const beacon= new THREE.Mesh(new THREE.SphereGeometry(0.13,8,8), new THREE.MeshBasicMaterial({color:0xffaa2b}));beacon.position.set(0,2.74,4.72);
root.add(navL,navR,glL,glR,beacon);
return {group:root,propGroups,leftFlap,rightFlap,gearGroup,beacon};
}
