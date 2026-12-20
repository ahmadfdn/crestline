import*as THREE from'three';
import{getRunwayElevationAt,sampleRawHeight}from'./alpine-terrain.js';
const addMesh=(parent,geo,mat,x=0,y=0,z=0,shadow=false)=>{const mesh=new THREE.Mesh(geo,mat);mesh.position.set(x,y,z);mesh.castShadow=shadow;parent.add(mesh);return mesh;};
export function buildAlpineVillage(field,sector){
const group=new THREE.Group(),stone=new THREE.MeshStandardMaterial({color:'#7d7468',roughness:.9}),roof=new THREE.MeshStandardMaterial({color:'#d8e4ee',roughness:.8}),win=new THREE.MeshBasicMaterial({color:'#ffbe66'});
for(const[hx,hz]of[[field.centerX-36,field.centerZ+115],[field.centerX-48,field.centerZ+96],[field.centerX+38,field.centerZ+128]]){
const hut=new THREE.Group();hut.position.set(hx,Math.max(sampleRawHeight(hx,hz,sector.id),field.baseY-12),hz);
addMesh(hut,new THREE.BoxGeometry(7.2,4.2,5.4),stone,0,2.1,0,true);
addMesh(hut,new THREE.ConeGeometry(5.6,2.8,4),roof,0,5.4,0).rotation.y=Math.PI/4;
addMesh(hut,new THREE.BoxGeometry(1.5,1.3,.25),win,0,2.2,2.75);group.add(hut);
}
const apronZ=field.centerZ-55,bowser=new THREE.Group();bowser.position.set(field.centerX+61,getRunwayElevationAt(field,apronZ)+.2,apronZ-4);
addMesh(bowser,new THREE.BoxGeometry(2.6,1.2,5.2),new THREE.MeshStandardMaterial({color:'#f2ede0',roughness:.5}),0,.8,0,true);
addMesh(bowser,new THREE.CylinderGeometry(.95,.95,3.8,10),new THREE.MeshStandardMaterial({color:'#d94826',roughness:.4}),0,1.9,-.3,true).rotation.x=Math.PI/2;group.add(bowser);
const riverGeo=new THREE.PlaneGeometry(44,780,1,12);riverGeo.rotateX(-Math.PI/2);const pos=riverGeo.attributes.position;
for(let i=0;i<pos.count;i++){const wz=pos.getZ(i)+field.centerZ+430;pos.setZ(i,wz);pos.setX(i,pos.getX(i)+Math.sin(wz*.009)*34-45);}
addMesh(group,riverGeo,new THREE.MeshStandardMaterial({color:sector.id==='chomo'?'#3d6980':'#24a8bf',emissive:'#14586a',emissiveIntensity:.34,roughness:.2,metalness:.5}),0,66,0);
const flareMat=new THREE.MeshBasicMaterial({color:0xffaa3b,transparent:true,opacity:.36,depthWrite:false}),thrZ=field.centerZ+field.lengthM*.5;
const pCols=[0x2a6fb0,0xf5f2e6,0xd93829,0x2f8f5b,0xf0a435];
for(let i=0;i<12;i++)addMesh(group,new THREE.BoxGeometry(2.6,1.8,.25),new THREE.MeshBasicMaterial({color:pCols[i%5]}),field.centerX-33+i*6,field.baseY-22-Math.sin(i/11*Math.PI)*4,thrZ+135);
for(let i=1;i<=5;i++){const lz=thrZ+i*36,ly=Math.max(sampleRawHeight(field.centerX,lz,sector.id)+3,field.baseY-i*4.2);for(const sideX of[-11,11])addMesh(group,new THREE.SphereGeometry(2.8,8,8),flareMat,field.centerX+sideX,ly,lz);}
return group;
}