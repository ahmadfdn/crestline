import*as THREE from'three';
import{createAircraftTexture}from'./textures.js';
const M=THREE.Mesh,SM=THREE.MeshStandardMaterial,BM=THREE.MeshBasicMaterial,BG=THREE.BoxGeometry,CG=THREE.CylinderGeometry,SG=THREE.SphereGeometry;
const ink=(m,sc=1.018,c=0x18202c)=>{const o=new M(m.geometry,new BM({color:c,side:THREE.BackSide}));o.scale.setScalar(sc);m.add(o);};
function wingG(sp){
const s=new THREE.Shape();s.moveTo(-1.05,0);s.quadraticCurveTo(-.45,.28,.25,.2);s.lineTo(.95,.03);s.lineTo(.95,-.02);s.quadraticCurveTo(0,-.09,-1.05,0);
const g=new THREE.ExtrudeGeometry(s,{depth:sp,bevelEnabled:true,bevelThickness:.04,bevelSize:.03,bevelSegments:1});g.rotateY(Math.PI/2);g.translate(-sp/2,0,0);return g;
}
export function buildAircraftMesh(af){
const rt=new THREE.Group(),pM=new SM({map:createAircraftTexture(af),roughness:.38,metalness:.16}),aM=new SM({color:af.livery.accent,roughness:.34,metalness:.2}),sM=new SM({color:af.livery.stripe,roughness:.44,metalness:.26}),mM=new SM({color:af.livery.metal,roughness:.3,metalness:.75}),tM=new SM({color:0x1a1e24,roughness:.88,metalness:.05}),gM=new SM({color:0x223e54,emissive:0x70481e,emissiveIntensity:.38,roughness:.1,metalness:.72});
const fs=new THREE.Shape();fs.moveTo(-.78,-.68);fs.lineTo(.78,-.68);fs.lineTo(.92,-.08);fs.lineTo(.76,.82);fs.quadraticCurveTo(0,.98,-.76,.82);fs.lineTo(-.92,-.08);fs.closePath();
const cG=new THREE.ExtrudeGeometry(fs,{depth:3.1,bevelEnabled:true,bevelThickness:.12,bevelSize:.08,bevelSegments:2});cG.translate(0,0,-1.45);
const cab=new M(cG,pM);cab.castShadow=true;ink(cab,1.03);rt.add(cab);
const nG=new CG(.46,.84,1.65,14);nG.rotateX(Math.PI/2);const nose=new M(nG,aM);nose.position.set(0,-.04,-2.28);nose.castShadow=true;ink(nose,1.038);rt.add(nose);
const gr=new M(new BG(.58,.24,.08),tM);gr.position.set(0,-.26,-3.08);rt.add(gr);
const eL=new M(new CG(.06,.06,.45,6),mM);eL.rotation.x=Math.PI*.42;eL.position.set(-.56,-.58,-2.2);const eR=eL.clone();eR.position.x=.56;rt.add(eL,eR);
if(af.twinBoom){for(const bx of[-2.4,2.4]){const tb=new M(new CG(.18,.34,5.2,8),pM);tb.rotation.x=Math.PI/2;tb.position.set(bx,.68,2.2);tb.castShadow=true;rt.add(tb);}}
else{const bG=new CG(.24,.72,4.15,10);bG.rotateX(Math.PI/2);const bm=new M(bG,pM);bm.position.set(0,.28,3.62);bm.castShadow=true;ink(bm,1.022);rt.add(bm);}
const ll=new M(new SG(.18,8,8),new BM({color:0xfff0c2}));ll.position.set(0,-.34,-3.14);
const lh=new M(new SG(.42,8,8),new BM({color:0xffe49c,transparent:true,opacity:.3}));lh.position.copy(ll.position);rt.add(ll,lh);
const ant=new M(new CG(.02,.03,.9,5),sM);ant.rotation.x=-.35;ant.position.set(0,1.32,2.2);rt.add(ant);
const ws=new M(new BG(1.52,.64,1.24),gM);ws.position.set(0,.62,-1.08);ws.rotation.x=.48;const sw=new M(new BG(1.88,.46,1.85),gM);sw.position.set(0,.46,-.05);rt.add(ws,sw);
const sp=af.engines===2?12.8:10.8,wg=new M(wingG(sp-1.8),pM);wg.position.set(0,.94,-.15);wg.castShadow=true;ink(wg,1.022);rt.add(wg);
const tG=new BG(1.15,.24,1.72),lT=new M(tG,aM);lT.position.set(-sp*.5+.52,1.02,-.15);ink(lT,1.04);const rT=lT.clone();rT.position.x=sp*.5-.52;rt.add(lT,rT);
const fG=new BG(2.9,.1,.52),leftFlap=new M(fG,aM),rightFlap=new M(fG,aM);leftFlap.position.set(-2.35,.92,.92);rightFlap.position.set(2.35,.92,.92);rt.add(leftFlap,rightFlap);
for(const s of[-1,1]){const st=new M(new CG(.05,.05,2.8,6),sM);st.position.set(s*1.95,.18,-.18);st.rotation.z=-s*.92;rt.add(st);}
const hs=new M(wingG(4.3),pM);hs.position.set(0,.42,5.25);hs.scale.set(1,.65,.55);ink(hs,1.04);rt.add(hs);
const fn=new THREE.Shape();fn.moveTo(0,0);fn.lineTo(1.75,0);fn.lineTo(1.1,2.15);fn.lineTo(-.35,2.15);fn.closePath();
const fnG=new THREE.ExtrudeGeometry(fn,{depth:.18,bevelEnabled:false});fnG.rotateY(-Math.PI/2);fnG.translate(.09,.42,4.35);
const vF=new M(fnG,aM);vF.castShadow=true;ink(vF,1.036);const vC=new M(new BG(.22,.28,1.45),sM);vC.position.set(0,2.52,4.72);rt.add(vF,vC);
const propGroups=[],eP=af.engines===2?[[-2.55,.72,-1.65],[2.55,.72,-1.65]]:[[0,-.04,-3.14]];
for(const[ex,ey,ez]of eP){
if(af.engines===2){const n=new M(new CG(.36,.46,1.9,10),aM);n.rotation.x=Math.PI/2;n.position.set(ex,ey,ez+.85);ink(n,1.045);rt.add(n);}
const pg=new THREE.Group();pg.position.set(ex,ey,ez);const pn=new M(new THREE.ConeGeometry(.28,.62,12),sM);pn.rotation.x=-Math.PI/2;
const b1=new M(new BG(2.35,.15,.045),tM),b2=b1.clone();b2.rotation.z=Math.PI/2;
pg.add(pn,b1,b2,new M(new THREE.CircleGeometry(1.22,24),new BM({color:0xe6edf5,transparent:true,opacity:.22,side:THREE.DoubleSide,depthWrite:false})));rt.add(pg);propGroups.push(pg);
}
const gearGroup=new THREE.Group();
for(const s of[-1,1]){
const lg=new M(new CG(.065,.055,1.5,6),mM);lg.position.set(s*.94,-.82,-.5);lg.rotation.z=s*.38;lg.castShadow=true;gearGroup.add(lg);
if(af.hasSkis){const sk=new M(new BG(.4,.1,2.5),aM);sk.position.set(s*1.26,-1.48,-.6);sk.castShadow=true;ink(sk,1.06);gearGroup.add(sk);}
else{const w=new M(new CG(.52,.52,.4,14),tM);w.rotation.z=Math.PI/2;w.position.set(s*1.26,-1.42,-.5);w.castShadow=true;ink(w,1.05);const hb=new M(new CG(.2,.2,.44,10),mM);hb.rotation.z=Math.PI/2;hb.position.copy(w.position);gearGroup.add(w,hb);}
}
const tw=new M(new CG(.22,.22,.14,10),tM);tw.rotation.z=Math.PI/2;tw.position.set(0,-.22,5.25);gearGroup.add(tw);rt.add(gearGroup);
const orb=(c,x,y,z,r=.15)=>{const o=new M(new SG(r,8,8),new BM({color:c}));o.position.set(x,y,z);rt.add(o);return o;};
orb(0xff3b2f,-sp*.5,1.04,-.35);orb(0x34e06f,sp*.5,1.04,-.35);
const gL=new M(new SG(.38,8,8),new BM({color:0xff453a,transparent:true,opacity:.34}));gL.position.set(-sp*.5,1.04,-.35);
const gR=new M(new SG(.38,8,8),new BM({color:0x34e06f,transparent:true,opacity:.34}));gR.position.set(sp*.5,1.04,-.35);
const beacon=orb(0xffaa2b,0,2.74,4.72,.13);rt.add(gL,gR);
return{group:rt,propGroups,leftFlap,rightFlap,gearGroup,beacon};
}