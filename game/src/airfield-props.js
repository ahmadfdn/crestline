import*as THREE from'three';
import{getRunwayElevationAt,sampleRawHeight}from'./alpine-terrain.js';
import{createApronTexture,createCorrugatedTexture,createRunwayTexture,createWindsockTexture}from'./textures.js';
const addMesh=(parent,geo,mat,x=0,y=0,z=0,shadow=false)=>{const mesh=new THREE.Mesh(geo,mat);mesh.position.set(x,y,z);mesh.castShadow=shadow;parent.add(mesh);return mesh;};
const std=opts=>new THREE.MeshStandardMaterial(opts),bas=c=>new THREE.MeshBasicMaterial({color:c});
const box=(p,w,h,d,m,x=0,y=0,z=0,sh=false)=>addMesh(p,new THREE.BoxGeometry(w,h,d),m,x,y,z,sh);
const sph=(p,r,s,m,x=0,y=0,z=0)=>addMesh(p,new THREE.SphereGeometry(r,s,s),m,x,y,z);
export function buildAirfieldProps(field,sector){
const group=new THREE.Group(),rwyGeo=new THREE.PlaneGeometry(field.widthM,field.lengthM,1,16);rwyGeo.rotateX(-Math.PI/2);
const pos=rwyGeo.attributes.position;for(let i=0;i<pos.count;i++){const wz=pos.getZ(i)+field.centerZ;pos.setZ(i,wz);pos.setY(i,getRunwayElevationAt(field,wz)+.16);}
rwyGeo.computeVertexNormals();addMesh(group,rwyGeo,std({map:createRunwayTexture(field.rwyNum),roughness:.84,metalness:.05})).receiveShadow=true;
const thrZ=field.centerZ+field.lengthM*.5;
box(group,field.widthM+14,34,8,std({map:createCorrugatedTexture('#555d69','#2b323d'),roughness:.94}),field.centerX,field.baseY-17,thrZ+3);
const flareMat=bas(0xffc857),haloMat=new THREE.MeshBasicMaterial({color:0xffb84d,transparent:true,opacity:.26,depthWrite:false});
for(let i=1;i<=7;i++){const lz=thrZ+i*28,ly=Math.max(sampleRawHeight(field.centerX,lz,sector.id)+2,field.baseY-i*4.5);for(const sideX of[-1.8,1.8]){sph(group,1.25,6,flareMat,field.centerX+sideX,ly,lz);sph(group,2.6,6,haloMat,field.centerX+sideX,ly,lz);}}
const papiLights=[];for(let i=0;i<4;i++){const mat=bas(i<2?0xffffff:0xff3b30);sph(group,1.85,8,mat,field.centerX-field.widthM*.5-8-i*4.4,field.baseY+2.6,thrZ-35);papiLights.push(mat);}
const pole=addMesh(group,new THREE.CylinderGeometry(.28,.34,13,6),std({color:0xf1f5f9}),field.centerX+field.widthM*.5+8,field.baseY+6.5,thrZ-22);
const windsock=new THREE.Group();windsock.position.set(0,5.8,0);pole.add(windsock);
const sockGeo=new THREE.CylinderGeometry(.65,1.45,7.6,10,1,true);sockGeo.rotateZ(-Math.PI/2);sockGeo.translate(3.8,0,0);
addMesh(windsock,sockGeo,std({map:createWindsockTexture(),side:THREE.DoubleSide,roughness:.65}));
const apronZ=field.centerZ-55,apronY=getRunwayElevationAt(field,apronZ);
box(group,72,2,80,std({map:createApronTexture(),roughness:.85}),field.centerX+52,apronY-.85,apronZ).receiveShadow=true;
const wallTex=createCorrugatedTexture('#cfc5b4','#6d6457'),roofTex=createCorrugatedTexture('#9e3122','#521810');
const hangar=new THREE.Group();hangar.position.set(field.centerX+68,apronY,apronZ-16);
box(hangar,26,10,20,std({map:wallTex,roughness:.78}),0,5,0,true);
const roofShape=new THREE.Shape();roofShape.moveTo(-14.5,0);roofShape.lineTo(0,4.8);roofShape.lineTo(14.5,0);roofShape.closePath();
const roofGeo=new THREE.ExtrudeGeometry(roofShape,{depth:22,bevelEnabled:false});roofGeo.translate(0,10,-11);
addMesh(hangar,roofGeo,std({map:roofTex,roughness:.58}),0,0,0,true);
box(hangar,17,7.6,.4,std({color:'#242f3d',emissive:'#e89835',emissiveIntensity:.34}),0,3.8,10.1);
addMesh(hangar,new THREE.CylinderGeometry(1.1,1.3,2,8),std({color:'#455160',metalness:.6}),0,15.2,0);
for(let i=0;i<3;i++)addMesh(hangar,new THREE.CylinderGeometry(.65,.65,1.5,8),std({color:i===1?'#d94826':'#2a6c8e',roughness:.55}),-10+i*1.6,.75,12.2,true);
group.add(hangar);
const tower=new THREE.Group();tower.position.set(field.centerX+44,apronY,apronZ-30);
box(tower,6,17,6,std({map:wallTex,roughness:.8}),0,8.5,0,true);
box(tower,8.8,4.6,8.8,std({color:'#1d3247',emissive:'#f0a435',emissiveIntensity:.48}),0,19);
box(tower,10.2,1.2,10.2,std({color:'#d94826'}),0,21.8);sph(tower,.6,8,bas(0xff453a),0,23);group.add(tower);
const flagColors=[0x2a6fb0,0xf2f0e6,0xd93829,0x2f8f5b,0xe8a825];
for(let i=0;i<10;i++)box(group,1.7,1.25,.2,bas(flagColors[i%5]),field.centerX-18+i*4,field.baseY+8-Math.sin(i/9*Math.PI)*1.5,thrZ+12);
return{group,papiLights,windsock};
}