import*as THREE from'three';
import{createAircraftTexture}from'./textures.js';
const stdMat=opts=>new THREE.MeshStandardMaterial(opts);
const addInk=(mesh,scale=1.018,color=0x18202c)=>{const out=new THREE.Mesh(mesh.geometry,new THREE.MeshBasicMaterial({color,side:THREE.BackSide}));out.scale.setScalar(scale);mesh.add(out);};
function wingGeo(span){
const shape=new THREE.Shape();shape.moveTo(-1.05,0);shape.quadraticCurveTo(-.45,.28,.25,.2);shape.lineTo(.95,.03);shape.lineTo(.95,-.02);shape.quadraticCurveTo(0,-.09,-1.05,0);
const geo=new THREE.ExtrudeGeometry(shape,{depth:span,bevelEnabled:true,bevelThickness:.04,bevelSize:.03,bevelSegments:1});geo.rotateY(Math.PI/2);geo.translate(-span/2,0,0);return geo;
}
export function buildAircraftMesh(airframe){
const root=new THREE.Group(),add=(geo,mat,x=0,y=0,z=0,shadow=false,outline=0,parent=root)=>{const mesh=new THREE.Mesh(geo,mat);mesh.position.set(x,y,z);mesh.castShadow=shadow;if(outline)addInk(mesh,outline);parent.add(mesh);return mesh;};
const bodyMat=stdMat({map:createAircraftTexture(airframe),roughness:.38,metalness:.16}),accentMat=stdMat({color:airframe.livery.accent,roughness:.34,metalness:.2}),stripeMat=stdMat({color:airframe.livery.stripe,roughness:.44,metalness:.26}),metalMat=stdMat({color:airframe.livery.metal,roughness:.3,metalness:.75}),tireMat=stdMat({color:0x1a1e24,roughness:.88,metalness:.05}),glassMat=stdMat({color:0x223e54,emissive:0x70481e,emissiveIntensity:.38,roughness:.1,metalness:.72});
const orb=(r,col,x,y,z,op=1)=>add(new THREE.SphereGeometry(r,8,8),new THREE.MeshBasicMaterial({color:col,transparent:op<1,opacity:op}),x,y,z);
const box=(w,h,d,mat,x,y,z,sh=false,out=0,par=root)=>add(new THREE.BoxGeometry(w,h,d),mat,x,y,z,sh,out,par);
const cyl=(rt,rb,ln,sg,mat,x,y,z,sh=false,out=0,par=root)=>add(new THREE.CylinderGeometry(rt,rb,ln,sg),mat,x,y,z,sh,out,par);
const fuse=new THREE.Shape();fuse.moveTo(-.78,-.68);fuse.lineTo(.78,-.68);fuse.lineTo(.92,-.08);fuse.lineTo(.76,.82);fuse.quadraticCurveTo(0,.98,-.76,.82);fuse.lineTo(-.92,-.08);fuse.closePath();
const cabinGeo=new THREE.ExtrudeGeometry(fuse,{depth:3.1,bevelEnabled:true,bevelThickness:.12,bevelSize:.08,bevelSegments:2});cabinGeo.translate(0,0,-1.45);add(cabinGeo,bodyMat,0,0,0,true,1.03);
const noseGeo=new THREE.CylinderGeometry(.46,.84,1.65,14);noseGeo.rotateX(Math.PI/2);add(noseGeo,accentMat,0,-.04,-2.28,true,1.038);
box(.58,.24,.08,tireMat,0,-.26,-3.08);
for(const side of[-1,1])cyl(.06,.06,.45,6,metalMat,side*.56,-.58,-2.2).rotation.x=Math.PI*.42;
if(airframe.twinBoom){for(const bx of[-2.4,2.4])cyl(.18,.34,5.2,8,bodyMat,bx,.68,2.2,true).rotation.x=Math.PI/2;}
else{const boomGeo=new THREE.CylinderGeometry(.24,.72,4.15,10);boomGeo.rotateX(Math.PI/2);add(boomGeo,bodyMat,0,.28,3.62,true,1.022);}
orb(.18,0xfff0c2,0,-.34,-3.14);orb(.42,0xffe49c,0,-.34,-3.14,.3);
cyl(.02,.03,.9,5,stripeMat,0,1.32,2.2).rotation.x=-.35;
box(1.52,.64,1.24,glassMat,0,.62,-1.08).rotation.x=.48;box(1.88,.46,1.85,glassMat,0,.46,-.05);
const span=airframe.engines===2?12.8:10.8;add(wingGeo(span-1.8),bodyMat,0,.94,-.15,true,1.022);
const tipGeo=new THREE.BoxGeometry(1.15,.24,1.72);add(tipGeo,accentMat,-span*.5+.52,1.02,-.15,false,1.04);add(tipGeo,accentMat,span*.5-.52,1.02,-.15,false,1.04);
const flapGeo=new THREE.BoxGeometry(2.9,.1,.52),leftFlap=add(flapGeo,accentMat,-2.35,.92,.92),rightFlap=add(flapGeo,accentMat,2.35,.92,.92);
for(const side of[-1,1])cyl(.05,.05,2.8,6,stripeMat,side*1.95,.18,-.18).rotation.z=-side*.92;
add(wingGeo(4.3),bodyMat,0,.42,5.25,false,1.04).scale.set(1,.65,.55);
const fin=new THREE.Shape();fin.moveTo(0,0);fin.lineTo(1.75,0);fin.lineTo(1.1,2.15);fin.lineTo(-.35,2.15);fin.closePath();
const finGeo=new THREE.ExtrudeGeometry(fin,{depth:.18,bevelEnabled:false});finGeo.rotateY(-Math.PI/2);finGeo.translate(.09,.42,4.35);
add(finGeo,accentMat,0,0,0,true,1.036);box(.22,.28,1.45,stripeMat,0,2.52,4.72);
const spS=new THREE.Shape();spS.moveTo(0,0);spS.lineTo(3,0);spS.lineTo(3,.62);spS.lineTo(0,.16);spS.closePath();
const spG=new THREE.ExtrudeGeometry(spS,{depth:.16,bevelEnabled:false});spG.rotateY(-Math.PI/2);spG.translate(.08,.76,1.42);add(spG,accentMat,0,0,0,true,1.03);
const propGroups=[],enginePos=airframe.engines===2?[[-2.55,.72,-1.65],[2.55,.72,-1.65]]:[[0,-.04,-3.14]];
for(const[ex,ey,ez]of enginePos){
if(airframe.engines===2)cyl(.36,.46,1.9,10,accentMat,ex,ey,ez+.85,false,1.045).rotation.x=Math.PI/2;
const prop=new THREE.Group();prop.position.set(ex,ey,ez);
add(new THREE.ConeGeometry(.28,.62,12),stripeMat,0,0,0,false,0,prop).rotation.x=-Math.PI/2;
box(2.35,.15,.045,tireMat,0,0,0,false,0,prop);box(2.35,.15,.045,tireMat,0,0,0,false,0,prop).rotation.z=Math.PI/2;
add(new THREE.CircleGeometry(1.22,24),new THREE.MeshBasicMaterial({color:0xe6edf5,transparent:true,opacity:.22,side:THREE.DoubleSide,depthWrite:false}),0,0,0,false,0,prop);
root.add(prop);propGroups.push(prop);
}
const gearGroup=new THREE.Group();
for(const side of[-1,1]){
cyl(.065,.055,1.5,6,metalMat,side*.94,-.82,-.5,true,0,gearGroup).rotation.z=side*.38;
if(airframe.hasSkis)box(.4,.1,2.5,accentMat,side*1.26,-1.48,-.6,true,1.06,gearGroup);
else{cyl(.52,.52,.4,14,tireMat,side*1.26,-1.42,-.5,true,1.05,gearGroup).rotation.z=Math.PI/2;cyl(.2,.2,.44,10,metalMat,side*1.26,-1.42,-.5,false,0,gearGroup).rotation.z=Math.PI/2;}
}
cyl(.22,.22,.14,10,tireMat,0,-.22,5.25,false,0,gearGroup).rotation.z=Math.PI/2;root.add(gearGroup);
orb(.15,0xff3b2f,-span*.5,1.04,-.35);orb(.15,0x34e06f,span*.5,1.04,-.35);
orb(.48,0xff453a,-span*.5,1.04,-.35,.48);orb(.48,0x34e06f,span*.5,1.04,-.35,.48);
const beacon=orb(.13,0xffaa2b,0,2.74,4.72);
return{group:root,propGroups,leftFlap,rightFlap,gearGroup,beacon};
}