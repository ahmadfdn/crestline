import*as THREE from'three';
import{getAirfieldForSector}from'./config.js';
import{damp}from'./math.js';
import{buildAlpinePines,buildTerrainMesh,getRunwayElevationAt}from'./alpine-terrain.js';
import{buildSkyDome,buildDistantPeaksRing}from'./sky-atmosphere.js';
import{buildWhiteoutWall,updateWhiteoutWall}from'./whiteout-front.js';
import{buildAirfieldProps}from'./airfield-props.js';
import{buildAlpineVillage}from'./alpine-village.js';
import{buildAircraftMesh}from'./aircraft-mesh.js';
import{buildCockpitFrame}from'./cockpit-frame.js';
import{createWingtipTrails,updateWingtipTrails}from'./wingtip-trails.js';
import{createFeelState,stepFeel,triggerFeelPulse}from'./feel.js';
import{createParticleSystem,spawnRingBurst,updateParticles}from'./particles.js';
const v3=(x,y,z)=>new THREE.Vector3(x,y,z);
export class WorldScene{
constructor(canvas){
this.canvas=canvas;const renderer=this.renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:true});
renderer.setPixelRatio(1);renderer.setSize(innerWidth,innerHeight,false);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
this.scene=new THREE.Scene();this.baseFov=62;this.camera=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,.25,4200);this.scene.add(this.camera);
this.sectorGroup=new THREE.Group();this.dynamicGroup=new THREE.Group();this.scene.add(this.sectorGroup,this.dynamicGroup);
this.cockpitFrame=buildCockpitFrame();this.cockpitFrame.visible=false;this.camera.add(this.cockpitFrame);
this.trails=createWingtipTrails();this.scene.add(this.trails.group);
this.aircraft=null;this.activeAirframeId=null;this.ringMeshes=[];this.papiLights=[];this.windsock=null;this.stormGroup=null;this.particles=null;
this.camPosSmooth=v3(0,260,420);this.camLookSmooth=v3(0,200,-400);this.orbitAngle=.62;this.time=0;this.feel=createFeelState();
this.hemiLight=new THREE.HemisphereLight(0xfff1d6,0x455a6e,1.48);
const sun=this.sunLight=new THREE.DirectionalLight(0xffe5a0,2.9);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.near=20;sun.shadow.camera.far=2600;
Object.assign(sun.shadow.camera,{left:-420,right:420,top:420,bottom:-420});
this.rimLight=new THREE.DirectionalLight(0xffbd7a,1.08);this.rimLight.position.set(-280,180,480);
this.bayLight=new THREE.PointLight(0xffaa44,0,48);this.scene.add(this.hemiLight,sun,sun.target,this.rimLight,this.bayLight);
addEventListener('resize',()=>this.resize());
}
resize(){this.renderer.setSize(innerWidth,innerHeight,false);this.camera.aspect=innerWidth/innerHeight;this.camera.updateProjectionMatrix();}
setAirframe(airframe){if(this.activeAirframeId===airframe.id&&this.aircraft)return;if(this.aircraft)this.scene.remove(this.aircraft.group);this.aircraft=buildAircraftMesh(airframe);this.scene.add(this.aircraft.group);this.activeAirframeId=airframe.id;}
triggerBurst(pos){if(this.particles)spawnRingBurst(this.particles,pos);triggerFeelPulse(this.feel,'ring',1);}
triggerTouchdownFeel(intensity){triggerFeelPulse(this.feel,'touchdown',intensity);}
aimCamera(targetPos,targetLook,ratePos,rateLook,dt,instant){
if(instant){this.camPosSmooth.copy(targetPos);this.camLookSmooth.copy(targetLook);}
else if(rateLook){this.camPosSmooth.set(damp(this.camPosSmooth.x,targetPos.x,ratePos,dt),damp(this.camPosSmooth.y,targetPos.y,ratePos,dt),damp(this.camPosSmooth.z,targetPos.z,ratePos,dt));this.camLookSmooth.set(damp(this.camLookSmooth.x,targetLook.x,rateLook,dt),damp(this.camLookSmooth.y,targetLook.y,rateLook,dt),damp(this.camLookSmooth.z,targetLook.z,rateLook,dt));}
else{this.camPosSmooth.lerp(targetPos,ratePos);this.camLookSmooth.lerp(targetLook,ratePos);}
this.camera.position.copy(this.camPosSmooth);this.camera.lookAt(this.camLookSmooth);
}
buildSector(sector,rings=[],drops=[]){
this.sectorGroup.clear();this.dynamicGroup.clear();if(this.particles)this.scene.remove(this.particles.snowPoints,this.particles.burstPoints);
this.scene.fog=new THREE.FogExp2(sector.fogColor,sector.fogDensity);this.hemiLight.color.set(sector.ambientColor);this.sunLight.color.set(sector.sunColor);
const field=getAirfieldForSector(sector.id);
this.sectorGroup.add(buildSkyDome(sector),buildDistantPeaksRing(sector),buildTerrainMesh(sector),buildAlpinePines(sector),buildAlpineVillage(field,sector));
const props=buildAirfieldProps(field,sector);this.sectorGroup.add(props.group);this.papiLights=props.papiLights;this.windsock=props.windsock;
const addGrp=(parent,pos,children)=>{const group=new THREE.Group();group.position.set(...pos);group.add(...children);parent.add(group);return group;};
this.ringMeshes=rings.map(ring=>{
const inner=new THREE.Mesh(new THREE.TorusGeometry(ring.radius-2.3,.44,6,32),new THREE.MeshBasicMaterial({color:0xffe9a8,transparent:true,opacity:.8}));
const group=addGrp(this.dynamicGroup,[ring.x,ring.y,ring.z],[new THREE.Mesh(new THREE.TorusGeometry(ring.radius,1.5,10,32),new THREE.MeshStandardMaterial({color:0xf4a632,emissive:0xd97318,emissiveIntensity:.65,roughness:.25,metalness:.4})),inner]);
group.userData={ring,inner};return group;
});
for(const drop of drops){
const zone=new THREE.Mesh(new THREE.RingGeometry(12,18,24),new THREE.MeshBasicMaterial({color:0xff6b2b,side:THREE.DoubleSide}));zone.rotation.x=-Math.PI/2;
const plume=new THREE.Mesh(new THREE.ConeGeometry(7,56,8,1,true),new THREE.MeshBasicMaterial({color:0xff8a47,transparent:true,opacity:.34,side:THREE.DoubleSide,depthWrite:false}));plume.position.y=28;
addGrp(this.dynamicGroup,[drop.x,drop.y,drop.z],[zone,plume]);
}
this.stormGroup=buildWhiteoutWall(sector);this.sectorGroup.add(this.stormGroup);this.particles=createParticleSystem(sector);this.scene.add(this.particles.snowPoints,this.particles.burstPoints);
}
updatePapi(flight,sector){
const field=getAirfieldForSector(sector.id),thrZ=field.centerZ+field.lengthM*.5,deg=Math.atan2(flight.y-field.baseY,Math.max(10,flight.z-thrZ))*57.296;
const reds=deg<2.8?4:deg<3.6?3:deg<4.9?2:deg<5.9?1:0;this.papiLights.forEach((mat,idx)=>mat.color.setHex(idx<reds?0xff3b30:0xffffff));
}
projectToScreen(worldPos){const proj=v3(worldPos.x,worldPos.y,worldPos.z).project(this.camera);return proj.z>1||proj.z<-1?null:{x:(proj.x*.5+.5)*innerWidth,y:(-proj.y*.5+.5)*innerHeight};}
renderFrame(flight,airframe,sector,viewMode,stormRatio,dt,instant=false){
this.time+=dt;this.setAirframe(airframe);const field=getAirfieldForSector(sector.id),aircraft=this.aircraft;
if(this.windsock)this.windsock.rotation.y=-Math.PI*.15+Math.sin(this.time*7)*.14+Math.min(.45,Math.abs(flight.crosswindKt)*.015);
for(const mesh of this.ringMeshes){mesh.visible=!mesh.userData.ring.cleared;if(mesh.visible)mesh.userData.inner.rotation.z+=dt*.9;}
updateWhiteoutWall(this.stormGroup,stormRatio,this.time);const feel=stepFeel(this.feel,flight,dt,instant);this.camera.fov=this.baseFov+feel.fovDelta;this.camera.updateProjectionMatrix();
if(viewMode==='ramp'){
const apronZ=field.centerZ-55,apronY=getRunwayElevationAt(field,apronZ);aircraft.group.visible=true;this.cockpitFrame.visible=false;
aircraft.group.position.set(field.centerX+52,apronY+1.85,apronZ+4);aircraft.group.rotation.set(.06,.58,0);aircraft.leftFlap.rotation.x=.28;aircraft.rightFlap.rotation.x=.12;
for(const prop of aircraft.propGroups)prop.rotation.z+=dt*1.4;this.bayLight.position.set(field.centerX+66,apronY+5.5,apronZ-4);this.bayLight.intensity=28;this.orbitAngle+=dt*.08;
this.aimCamera(v3(field.centerX+52+Math.sin(this.orbitAngle)*14.2,apronY+4,apronZ+4+Math.cos(this.orbitAngle)*14.2),v3(field.centerX+52,apronY+2.4,apronZ+4),.12,0,dt,instant);
updateParticles(this.particles,flight,sector,dt,false);updateWingtipTrails(this.trails,flight,airframe,dt,false,instant);
}else{
this.bayLight.intensity=0;aircraft.group.position.set(flight.x,flight.y,flight.z);aircraft.group.rotation.order='YXZ';aircraft.group.rotation.set(flight.pitchRad,flight.visualYaw,flight.rollRad);
aircraft.leftFlap.rotation.x=aircraft.rightFlap.rotation.x=flight.flaps*.3;for(const prop of aircraft.propGroups)prop.rotation.z=flight.propAngle;
this.updatePapi(flight,sector);updateParticles(this.particles,flight,sector,dt,true);
if(viewMode==='cockpit'){
aircraft.group.visible=false;this.cockpitFrame.visible=true;updateWingtipTrails(this.trails,flight,airframe,dt,false,instant);
this.camera.position.set(flight.x+feel.ox*.4,flight.y+.9+feel.oy*.4,flight.z-.5);this.camera.rotation.order='YXZ';this.camera.rotation.set(flight.pitchRad-.03,flight.visualYaw,flight.rollRad*.65);
}else{
aircraft.group.visible=true;this.cockpitFrame.visible=false;updateWingtipTrails(this.trails,flight,airframe,dt,true,instant);
const sinY=Math.sin(flight.visualYaw),cosY=Math.cos(flight.visualYaw);
this.aimCamera(v3(flight.x+sinY*15.8-cosY*3.1+feel.ox,flight.y+4.6-flight.pitchRad*6+feel.oy,flight.z+cosY*15.8+sinY*3.1),v3(flight.x-sinY*36+.8,flight.y+.5+flight.pitchRad*22,flight.z-cosY*36),7.5,9,dt,instant);
}
}
const focus=viewMode==='ramp'?v3(field.centerX+52,getRunwayElevationAt(field,field.centerZ-55),field.centerZ-51):v3(flight.x,flight.y,flight.z);
this.sunLight.target.position.copy(focus);this.sunLight.position.set(focus.x-160,focus.y+240,focus.z+120);this.renderer.render(this.scene,this.camera);
}
}