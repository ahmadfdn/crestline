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
export class WorldScene{
constructor(cv){
this.canvas=cv;const r=this.renderer=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:true});
r.setPixelRatio(1);r.setSize(innerWidth,innerHeight,false);r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;
r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=1.12;
this.scene=new THREE.Scene();this.baseFov=62;this.camera=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,.25,4200);
this.scene.add(this.camera);this.sectorGroup=new THREE.Group();this.dynamicGroup=new THREE.Group();this.scene.add(this.sectorGroup,this.dynamicGroup);
this.cockpitFrame=buildCockpitFrame();this.cockpitFrame.visible=false;this.camera.add(this.cockpitFrame);
this.trails=createWingtipTrails();this.scene.add(this.trails.group);
this.aircraft=null;this.activeAirframeId=null;this.ringMeshes=[];this.papiLights=[];this.windsock=null;this.stormGroup=null;this.particles=null;
this.camPosSmooth=new THREE.Vector3(0,260,420);this.camLookSmooth=new THREE.Vector3(0,200,-400);this.orbitAngle=.62;this.time=0;this.feel=createFeelState();
this.hemiLight=new THREE.HemisphereLight(0xfff1d6,0x455a6e,1.48);this.scene.add(this.hemiLight);
const sl=this.sunLight=new THREE.DirectionalLight(0xffe5a0,2.9);sl.castShadow=true;sl.shadow.mapSize.set(1024,1024);sl.shadow.camera.near=20;sl.shadow.camera.far=2600;
Object.assign(sl.shadow.camera,{left:-420,right:420,top:420,bottom:-420});this.scene.add(sl,sl.target);
this.rimLight=new THREE.DirectionalLight(0xffbd7a,1.08);this.rimLight.position.set(-280,180,480);this.scene.add(this.rimLight);
this.bayLight=new THREE.PointLight(0xffaa44,0,48);this.scene.add(this.bayLight);addEventListener('resize',()=>this.resize());
}
resize(){this.renderer.setSize(innerWidth,innerHeight,false);this.camera.aspect=innerWidth/innerHeight;this.camera.updateProjectionMatrix();}
setAirframe(af){if(this.activeAirframeId===af.id&&this.aircraft)return;if(this.aircraft)this.scene.remove(this.aircraft.group);this.aircraft=buildAircraftMesh(af);this.scene.add(this.aircraft.group);this.activeAirframeId=af.id;}
triggerBurst(p){if(this.particles)spawnRingBurst(this.particles,p);triggerFeelPulse(this.feel,'ring',1);}
triggerTouchdownFeel(n){triggerFeelPulse(this.feel,'touchdown',n);}
buildSector(s,rings=[],drops=[]){
this.sectorGroup.clear();this.dynamicGroup.clear();
if(this.particles)this.scene.remove(this.particles.snowPoints,this.particles.burstPoints);
this.scene.fog=new THREE.FogExp2(s.fogColor,s.fogDensity);this.hemiLight.color.set(s.ambientColor);this.sunLight.color.set(s.sunColor);
const af=getAirfieldForSector(s.id);
this.sectorGroup.add(buildSkyDome(s),buildDistantPeaksRing(s),buildTerrainMesh(s),buildAlpinePines(s),buildAlpineVillage(af,s));
const afp=buildAirfieldProps(af,s);this.sectorGroup.add(afp.group);this.papiLights=afp.papiLights;this.windsock=afp.windsock;
this.ringMeshes=rings.map(r=>{
const g=new THREE.Group();g.position.set(r.x,r.y,r.z);
const t=new THREE.Mesh(new THREE.TorusGeometry(r.radius,1.5,10,32),new THREE.MeshStandardMaterial({color:0xf4a632,emissive:0xd97318,emissiveIntensity:.65,roughness:.25,metalness:.4}));
const inn=new THREE.Mesh(new THREE.TorusGeometry(r.radius-2.3,.44,6,32),new THREE.MeshBasicMaterial({color:0xffe9a8,transparent:true,opacity:.8}));
g.add(t,inn);g.userData={ring:r,inner:inn};this.dynamicGroup.add(g);return g;
});
for(const d of drops){
const g=new THREE.Group();g.position.set(d.x,d.y,d.z);
const z=new THREE.Mesh(new THREE.RingGeometry(12,18,24),new THREE.MeshBasicMaterial({color:0xff6b2b,side:THREE.DoubleSide}));z.rotation.x=-Math.PI/2;
const pl=new THREE.Mesh(new THREE.ConeGeometry(7,56,8,1,true),new THREE.MeshBasicMaterial({color:0xff8a47,transparent:true,opacity:.34,side:THREE.DoubleSide,depthWrite:false}));pl.position.y=28;g.add(z,pl);this.dynamicGroup.add(g);
}
this.stormGroup=buildWhiteoutWall(s);this.sectorGroup.add(this.stormGroup);
this.particles=createParticleSystem(s);this.scene.add(this.particles.snowPoints,this.particles.burstPoints);
}
updatePapi(fl,s){
const af=getAirfieldForSector(s.id),tz=af.centerZ+af.lengthM*.5,deg=Math.atan2(fl.y-af.baseY,Math.max(10,fl.z-tz))*57.296;
const reds=deg<2.8?4:deg<3.6?3:deg<4.9?2:deg<5.9?1:0;
this.papiLights.forEach((m,i)=>m.color.setHex(i<reds?0xff3b30:0xffffff));
}
projectToScreen(wp){const v=new THREE.Vector3(wp.x,wp.y,wp.z).project(this.camera);return v.z>1||v.z<-1?null:{x:(v.x*.5+.5)*innerWidth,y:(-v.y*.5+.5)*innerHeight};}
renderFrame(fl,afO,s,vm,sr,dt,inst=false){
this.time+=dt;this.setAirframe(afO);const af=getAirfieldForSector(s.id),ac=this.aircraft;
if(this.windsock)this.windsock.rotation.y=-Math.PI*.15+Math.sin(this.time*7)*.14+Math.min(.45,Math.abs(fl.crosswindKt)*.015);
for(const rm of this.ringMeshes){rm.visible=!rm.userData.ring.cleared;if(rm.visible)rm.userData.inner.rotation.z+=dt*.9;}
updateWhiteoutWall(this.stormGroup,sr,this.time);const fo=stepFeel(this.feel,fl,dt,inst);
this.camera.fov=this.baseFov+fo.fovDelta;this.camera.updateProjectionMatrix();
if(vm==='ramp'){
const az=af.centerZ-55,ay=getRunwayElevationAt(af,az);ac.group.visible=true;this.cockpitFrame.visible=false;
ac.group.position.set(af.centerX+52,ay+1.85,az+4);ac.group.rotation.set(.06,.58,0);ac.leftFlap.rotation.x=.28;ac.rightFlap.rotation.x=.12;
for(const pg of ac.propGroups)pg.rotation.z+=dt*1.4;this.bayLight.position.set(af.centerX+66,ay+5.5,az-4);this.bayLight.intensity=28;this.orbitAngle+=dt*.08;
const dp=new THREE.Vector3(af.centerX+52+Math.sin(this.orbitAngle)*14,ay+3.6,az+4+Math.cos(this.orbitAngle)*14),dl=new THREE.Vector3(af.centerX+52,ay+2.5,az+4);
if(inst){this.camPosSmooth.copy(dp);this.camLookSmooth.copy(dl);}else{this.camPosSmooth.lerp(dp,.12);this.camLookSmooth.lerp(dl,.12);}
this.camera.position.copy(this.camPosSmooth);this.camera.lookAt(this.camLookSmooth);updateParticles(this.particles,fl,s,dt,false);updateWingtipTrails(this.trails,fl,afO,dt,false,inst);
}else{
this.bayLight.intensity=0;ac.group.position.set(fl.x,fl.y,fl.z);ac.group.rotation.order='YXZ';ac.group.rotation.set(fl.pitchRad,fl.visualYaw,fl.rollRad);
ac.leftFlap.rotation.x=ac.rightFlap.rotation.x=fl.flaps*.3;for(const pg of ac.propGroups)pg.rotation.z=fl.propAngle;
this.updatePapi(fl,s);updateParticles(this.particles,fl,s,dt,true);
if(vm==='cockpit'){
ac.group.visible=false;this.cockpitFrame.visible=true;updateWingtipTrails(this.trails,fl,afO,dt,false,inst);
this.camera.position.set(fl.x+fo.ox*.4,fl.y+.9+fo.oy*.4,fl.z-.5);this.camera.rotation.order='YXZ';this.camera.rotation.set(fl.pitchRad-.03,fl.visualYaw,fl.rollRad*.65);
}else{
ac.group.visible=true;this.cockpitFrame.visible=false;updateWingtipTrails(this.trails,fl,afO,dt,true,inst);
const sy=Math.sin(fl.visualYaw),cy=Math.cos(fl.visualYaw),tp=new THREE.Vector3(fl.x+sy*14.8-cy*3.2+fo.ox,fl.y+4.1-fl.pitchRad*6+fo.oy,fl.z+cy*14.8+sy*3.2),la=new THREE.Vector3(fl.x-sy*38+.8,fl.y+.4+fl.pitchRad*22,fl.z-cy*38);
if(inst){this.camPosSmooth.copy(tp);this.camLookSmooth.copy(la);}else{this.camPosSmooth.set(damp(this.camPosSmooth.x,tp.x,7.5,dt),damp(this.camPosSmooth.y,tp.y,7.5,dt),damp(this.camPosSmooth.z,tp.z,7.5,dt));this.camLookSmooth.set(damp(this.camLookSmooth.x,la.x,9,dt),damp(this.camLookSmooth.y,la.y,9,dt),damp(this.camLookSmooth.z,la.z,9,dt));}
this.camera.position.copy(this.camPosSmooth);this.camera.lookAt(this.camLookSmooth);
}
}
const fc=vm==='ramp'?new THREE.Vector3(af.centerX+52,getRunwayElevationAt(af,af.centerZ-55),af.centerZ-51):new THREE.Vector3(fl.x,fl.y,fl.z);
this.sunLight.target.position.copy(fc);this.sunLight.position.set(fc.x-160,fc.y+240,fc.z+120);this.renderer.render(this.scene,this.camera);
}
}