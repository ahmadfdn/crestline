import*as THREE from'three';
const SEGMENTS=22;
function makeRibbon(color,opacity){
const geo=new THREE.BufferGeometry();
geo.setAttribute('position',new THREE.BufferAttribute(new Float32Array((SEGMENTS-1)*18),3));
return new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color,transparent:true,opacity,side:THREE.DoubleSide,depthWrite:false}));
}
function fillRibbon(mesh,points,wStart,wEnd,vert){
const out=mesh.geometry.attributes.position.array;let idx=0;
const push=(pt,half)=>{out[idx++]=pt.x-(vert?0:half);out[idx++]=pt.y-(vert?half:0);out[idx++]=pt.z;};
for(let i=0;i<SEGMENTS-1;i++){
const p0=points[Math.min(i,points.length-1)],p1=points[Math.min(i+1,points.length-1)];if(!p0||!p1)continue;
const hw0=(wStart+(wEnd-wStart)*(i/(SEGMENTS-1)))*.5,hw1=(wStart+(wEnd-wStart)*((i+1)/(SEGMENTS-1)))*.5;
push(p0,-hw0);push(p0,hw0);push(p1,-hw1);push(p0,hw0);push(p1,hw1);push(p1,-hw1);
}
mesh.geometry.attributes.position.needsUpdate=true;
}
export function createWingtipTrails(){
const group=new THREE.Group();
const leftH=makeRibbon(0xffffff,.88),rightH=makeRibbon(0xffffff,.88),leftV=makeRibbon(0xffffff,.8),rightV=makeRibbon(0xffffff,.8);
const leftGlow=makeRibbon(0x7ee8ff,.62),rightGlow=makeRibbon(0x7ee8ff,.62);
group.add(leftGlow,rightGlow,leftH,rightH,leftV,rightV);
return{group,leftH,rightH,leftV,rightV,leftGlow,rightGlow,ptsL:[],ptsR:[]};
}
export function updateWingtipTrails(trails,flight,airframe,dt,visible,instant=false){
trails.group.visible=visible;if(!visible)return;
const halfSpan=(airframe.engines===2?12.8:10.8)*.5,cosR=Math.cos(flight.rollRad),sinR=Math.sin(flight.rollRad),cosY=Math.cos(flight.visualYaw),sinY=Math.sin(flight.visualYaw);
const tipAt=side=>({x:flight.x+side*halfSpan*cosR*cosY,y:flight.y+1.02+side*halfSpan*sinR,z:flight.z-side*halfSpan*cosR*sinY});
const tipL=tipAt(-1),tipR=tipAt(1);
if(instant||!trails.ptsL.length){
trails.ptsL=[];trails.ptsR=[];const fwdX=-Math.sin(flight.visualYaw),fwdZ=-Math.cos(flight.visualYaw);
for(let i=0;i<SEGMENTS;i++){const dist=i*1.6+.5,curl=Math.sin(i*.42)*.12,dy=i*.055;trails.ptsL.push({x:tipL.x-fwdX*dist-i*.04+curl,y:tipL.y+dy,z:tipL.z-fwdZ*dist});trails.ptsR.push({x:tipR.x-fwdX*dist+i*.04-curl,y:tipR.y+dy,z:tipR.z-fwdZ*dist});}
}else{
trails.ptsL.unshift(tipL);trails.ptsR.unshift(tipR);if(trails.ptsL.length>SEGMENTS){trails.ptsL.pop();trails.ptsR.pop();}
const windDrift=flight.crosswindKt*dt*.08;for(let i=1;i<trails.ptsL.length;i++){trails.ptsL[i].x-=windDrift;trails.ptsR[i].x-=windDrift;}
}
fillRibbon(trails.leftH,trails.ptsL,.36,.05,false);fillRibbon(trails.rightH,trails.ptsR,.36,.05,false);
fillRibbon(trails.leftV,trails.ptsL,.36,.05,true);fillRibbon(trails.rightV,trails.ptsR,.36,.05,true);
fillRibbon(trails.leftGlow,trails.ptsL,.85,.16,false);fillRibbon(trails.rightGlow,trails.ptsR,.85,.16,false);
}