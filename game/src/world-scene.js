import * as THREE from 'three';
import { getAirfieldForSector } from './config.js';
import { damp } from './math.js';
import { buildAlpinePines, buildTerrainMesh, getRunwayElevationAt } from './alpine-terrain.js';
import { buildSkyDome, buildDistantPeaksRing } from './sky-atmosphere.js';
import { buildWhiteoutWall, updateWhiteoutWall } from './whiteout-front.js';
import { buildAirfieldProps } from './airfield-props.js';
import { buildAircraftMesh } from './aircraft-mesh.js';
import { buildCockpitFrame } from './cockpit-frame.js';
import { createFeelState, stepFeel, triggerFeelPulse } from './feel.js';
import { createParticleSystem, spawnRingBurst, updateParticles } from './particles.js';
export class WorldScene {
constructor(canvas) {
this.canvas = canvas;
this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true });
this.renderer.setPixelRatio(1);
this.renderer.setSize(window.innerWidth, window.innerHeight, false);
this.renderer.shadowMap.enabled = true;
this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
this.renderer.toneMappingExposure = 1.08;
this.scene = new THREE.Scene();
this.baseFov = 62;
this.camera = new THREE.PerspectiveCamera(this.baseFov, window.innerWidth / window.innerHeight, 0.25, 4200);
this.scene.add(this.camera);
this.sectorGroup = new THREE.Group();
this.dynamicGroup = new THREE.Group();
this.scene.add(this.sectorGroup, this.dynamicGroup);
this.cockpitFrame = buildCockpitFrame();
this.cockpitFrame.visible = false;
this.camera.add(this.cockpitFrame);
this.aircraft = null; this.activeAirframeId = null;
this.ringMeshes = []; this.papiLights = []; this.windsock = null; this.stormGroup = null; this.particles = null;
this.camPosSmooth = new THREE.Vector3(0, 260, 420);
this.camLookSmooth = new THREE.Vector3(0, 200, -400);
this.orbitAngle = 0.62; this.time = 0; this.feel = createFeelState();
this.hemiLight = new THREE.HemisphereLight(0xf6f0dc, 0x455a6e, 1.38);
this.scene.add(this.hemiLight);
this.sunLight = new THREE.DirectionalLight(0xffe7ae, 2.75);
this.sunLight.castShadow = true;
this.sunLight.shadow.mapSize.set(1024, 1024);
this.sunLight.shadow.camera.near = 20; this.sunLight.shadow.camera.far = 2600;
const sc = 420;
Object.assign(this.sunLight.shadow.camera, { left: -sc, right: sc, top: sc, bottom: -sc });
this.scene.add(this.sunLight, this.sunLight.target);
this.rimLight = new THREE.DirectionalLight(0xffcb8c, 0.92);
this.rimLight.position.set(-280, 180, 480);
this.scene.add(this.rimLight);
window.addEventListener('resize', () => this.resize());
}
resize() {
this.renderer.setSize(window.innerWidth, window.innerHeight, false);
this.camera.aspect = window.innerWidth / window.innerHeight;
this.camera.updateProjectionMatrix();
}
setAirframe(af) {
if (this.activeAirframeId === af.id && this.aircraft) return;
if (this.aircraft) this.scene.remove(this.aircraft.group);
this.aircraft = buildAircraftMesh(af);
this.scene.add(this.aircraft.group);
this.activeAirframeId = af.id;
}
triggerBurst(pos) { if (this.particles) spawnRingBurst(this.particles, pos); triggerFeelPulse(this.feel, 'ring', 1); }
triggerTouchdownFeel(n) { triggerFeelPulse(this.feel, 'touchdown', n); }
buildSector(sector, rings = [], drops = []) {
while (this.sectorGroup.children.length) this.sectorGroup.remove(this.sectorGroup.children[0]);
while (this.dynamicGroup.children.length) this.dynamicGroup.remove(this.dynamicGroup.children[0]);
if (this.particles) this.scene.remove(this.particles.snowPoints, this.particles.burstPoints);
this.scene.fog = new THREE.FogExp2(sector.fogColor, sector.fogDensity);
this.hemiLight.color.set(sector.ambientColor); this.sunLight.color.set(sector.sunColor);
this.sectorGroup.add(buildSkyDome(sector), buildDistantPeaksRing(sector), buildTerrainMesh(sector), buildAlpinePines(sector));
const afp = buildAirfieldProps(getAirfieldForSector(sector.id), sector);
this.sectorGroup.add(afp.group); this.papiLights = afp.papiLights; this.windsock = afp.windsock;
this.ringMeshes = rings.map((r) => {
const g = new THREE.Group(); g.position.set(r.x, r.y, r.z);
const t = new THREE.Mesh(new THREE.TorusGeometry(r.radius, 1.5, 10, 32), new THREE.MeshStandardMaterial({ color: 0xf4a632, emissive: 0xd97318, emissiveIntensity: 0.62, roughness: 0.25, metalness: 0.4 }));
const inn = new THREE.Mesh(new THREE.TorusGeometry(r.radius - 2.3, 0.44, 6, 32), new THREE.MeshBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: 0.78 }));
g.add(t, inn); g.userData = { ring: r, inner: inn }; this.dynamicGroup.add(g); return g;
});
for (const d of drops) {
const g = new THREE.Group(); g.position.set(d.x, d.y, d.z);
const z = new THREE.Mesh(new THREE.RingGeometry(12, 18, 24), new THREE.MeshBasicMaterial({ color: 0xff6b2b, side: THREE.DoubleSide })); z.rotation.x = -Math.PI / 2;
const pl = new THREE.Mesh(new THREE.ConeGeometry(7, 56, 8, 1, true), new THREE.MeshBasicMaterial({ color: 0xff8a47, transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false })); pl.position.y = 28;
g.add(z, pl); this.dynamicGroup.add(g);
}
this.stormGroup = buildWhiteoutWall(sector); this.sectorGroup.add(this.stormGroup);
this.particles = createParticleSystem(sector); this.scene.add(this.particles.snowPoints, this.particles.burstPoints);
}
updatePapi(fl, sector) {
const af = getAirfieldForSector(sector.id), thrZ = af.centerZ + af.lengthM * 0.5;
const deg = Math.atan2(fl.y - af.baseY, Math.max(10, fl.z - thrZ)) * (180 / Math.PI);
const reds = deg < 2.8 ? 4 : deg < 3.6 ? 3 : deg < 4.9 ? 2 : deg < 5.9 ? 1 : 0;
for (let i = 0; i < this.papiLights.length; i++) this.papiLights[i].color.setHex(i < reds ? 0xff3b30 : 0xffffff);
}
projectToScreen(wp) {
const v = new THREE.Vector3(wp.x, wp.y, wp.z).project(this.camera);
if (v.z > 1 || v.z < -1) return null;
return { x: (v.x * 0.5 + 0.5) * window.innerWidth, y: (-v.y * 0.5 + 0.5) * window.innerHeight };
}
renderFrame(fl, afObj, sector, vm, stormRatio, dt, instant = false) {
this.time += dt; this.setAirframe(afObj);
const af = getAirfieldForSector(sector.id);
if (this.windsock) this.windsock.rotation.y = -Math.PI * 0.15 + Math.sin(this.time * 7) * 0.14 + Math.min(0.45, Math.abs(fl.crosswindKt) * 0.015);
for (const rm of this.ringMeshes) { rm.visible = !rm.userData.ring.cleared; if (rm.visible) rm.userData.inner.rotation.z += dt * 0.9; }
updateWhiteoutWall(this.stormGroup, stormRatio, this.time);
const fo = stepFeel(this.feel, fl, dt, instant);
this.camera.fov = this.baseFov + fo.fovDelta; this.camera.updateProjectionMatrix();
if (vm === 'ramp') {
const az = af.centerZ - 55, ay = getRunwayElevationAt(af, az);
this.aircraft.group.visible = true; this.cockpitFrame.visible = false;
this.aircraft.group.position.set(af.centerX + 52, ay + 1.85, az + 4);
this.aircraft.group.rotation.set(0.06, 0.58, 0);
this.aircraft.leftFlap.rotation.x = 0.28; this.aircraft.rightFlap.rotation.x = 0.12;
for (const pg of this.aircraft.propGroups) pg.rotation.z += dt * 1.4;
this.orbitAngle += dt * 0.08;
const dp = new THREE.Vector3(af.centerX + 52 + Math.sin(this.orbitAngle) * 14.2, ay + 4.0, az + 4 + Math.cos(this.orbitAngle) * 14.2);
const dl = new THREE.Vector3(af.centerX + 52, ay + 2.4, az + 4);
if (instant) { this.camPosSmooth.copy(dp); this.camLookSmooth.copy(dl); }
else { this.camPosSmooth.lerp(dp, 0.12); this.camLookSmooth.lerp(dl, 0.12); }
this.camera.position.copy(this.camPosSmooth); this.camera.lookAt(this.camLookSmooth);
updateParticles(this.particles, fl, sector, dt, false);
} else {
this.aircraft.group.position.set(fl.x, fl.y, fl.z);
this.aircraft.group.rotation.order = 'YXZ'; this.aircraft.group.rotation.set(fl.pitchRad, fl.visualYaw, fl.rollRad);
this.aircraft.leftFlap.rotation.x = fl.flaps * 0.3; this.aircraft.rightFlap.rotation.x = fl.flaps * 0.3;
for (const pg of this.aircraft.propGroups) pg.rotation.z = fl.propAngle;
this.updatePapi(fl, sector);
updateParticles(this.particles, fl, sector, dt, true);
if (vm === 'cockpit') {
this.aircraft.group.visible = false; this.cockpitFrame.visible = true;
this.camera.position.set(fl.x + fo.ox * 0.4, fl.y + 0.9 + fo.oy * 0.4, fl.z - 0.5);
this.camera.rotation.order = 'YXZ'; this.camera.rotation.set(fl.pitchRad - 0.03, fl.visualYaw, fl.rollRad * 0.65);
} else {
this.aircraft.group.visible = true; this.cockpitFrame.visible = false;
const bx = Math.sin(fl.visualYaw) * 15.8 - Math.cos(fl.visualYaw) * 3.1, bz = Math.cos(fl.visualYaw) * 15.8 + Math.sin(fl.visualYaw) * 3.1;
const tp = new THREE.Vector3(fl.x + bx + fo.ox, fl.y + 4.6 - fl.pitchRad * 6 + fo.oy, fl.z + bz);
const la = new THREE.Vector3(fl.x - Math.sin(fl.visualYaw) * 36 + 0.8, fl.y + 0.5 + fl.pitchRad * 22, fl.z - Math.cos(fl.visualYaw) * 36);
if (instant) { this.camPosSmooth.copy(tp); this.camLookSmooth.copy(la); }
else { this.camPosSmooth.set(damp(this.camPosSmooth.x, tp.x, 7.5, dt), damp(this.camPosSmooth.y, tp.y, 7.5, dt), damp(this.camPosSmooth.z, tp.z, 7.5, dt)); this.camLookSmooth.set(damp(this.camLookSmooth.x, la.x, 9, dt), damp(this.camLookSmooth.y, la.y, 9, dt), damp(this.camLookSmooth.z, la.z, 9, dt)); }
this.camera.position.copy(this.camPosSmooth); this.camera.lookAt(this.camLookSmooth);
}
}
const fc = vm === 'ramp' ? new THREE.Vector3(af.centerX + 52, getRunwayElevationAt(af, af.centerZ - 55), af.centerZ - 51) : new THREE.Vector3(fl.x, fl.y, fl.z);
this.sunLight.target.position.copy(fc); this.sunLight.position.set(fc.x - 160, fc.y + 240, fc.z + 120);
this.renderer.render(this.scene, this.camera);
}
}
