import * as THREE from 'three';
import { damp, mulberry32 } from './math.js';
import { AIRFIELDS, getAirfieldForSector, getRunwayElevationAt, sampleRawHeight } from './terrain.js';
import { createApronTexture, createCloudTexture, createCorrugatedTexture, createRunwayTexture, createTerrainTexture } from './textures.js';
import { buildAircraftMesh, buildCockpitFrame } from './aircraft-mesh.js';
export class WorldScene {
constructor(canvas) {
this.canvas = canvas;
this.renderer = new THREE.WebGLRenderer({
canvas,
antialias: true,
powerPreference: 'high-performance',
preserveDrawingBuffer: true,
});
this.renderer.setPixelRatio(1);
this.renderer.setSize(window.innerWidth, window.innerHeight, false);
this.renderer.shadowMap.enabled = true;
this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
this.renderer.toneMappingExposure = 1.08;
this.scene = new THREE.Scene();
this.camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.25, 4200);
this.scene.add(this.camera);
this.sectorGroup = new THREE.Group();
this.scene.add(this.sectorGroup);
this.dynamicGroup = new THREE.Group();
this.scene.add(this.dynamicGroup);
this.cockpitFrame = buildCockpitFrame();
this.cockpitFrame.visible = false;
this.camera.add(this.cockpitFrame);
this.aircraft = null;
this.activeAirframeId = null;
this.activeSectorId = null;
this.ringMeshes = [];
this.dropBeacons = [];
this.papiLights = [];
this.windsock = null;
this.stormGroup = null;
this.precipPoints = null;
this.camPosSmooth = new THREE.Vector3(0, 260, 420);
this.camLookSmooth = new THREE.Vector3(0, 200, -400);
this.orbitAngle = 0.62;
this.time = 0;
this.hemiLight = new THREE.HemisphereLight(0xf6f0dc, 0x455a6e, 1.38);
this.scene.add(this.hemiLight);
this.sunLight = new THREE.DirectionalLight(0xffe7ae, 2.7);
this.sunLight.castShadow = true;
this.sunLight.shadow.mapSize.set(1024, 1024);
this.sunLight.shadow.camera.near = 20;
this.sunLight.shadow.camera.far = 2600;
const sc = 420;
this.sunLight.shadow.camera.left = -sc;
this.sunLight.shadow.camera.right = sc;
this.sunLight.shadow.camera.top = sc;
this.sunLight.shadow.camera.bottom = -sc;
this.scene.add(this.sunLight);
this.scene.add(this.sunLight.target);
this.rimLight = new THREE.DirectionalLight(0xffcb8c, 0.95);
this.rimLight.position.set(-280, 180, 480);
this.scene.add(this.rimLight);
window.addEventListener('resize', () => this.resize());
}
resize() {
const w = window.innerWidth;
const h = window.innerHeight;
this.renderer.setSize(w, h, false);
this.camera.aspect = w / h;
this.camera.updateProjectionMatrix();
}
setAirframe(airframe) {
if (this.activeAirframeId === airframe.id && this.aircraft) return;
if (this.aircraft) this.scene.remove(this.aircraft.group);
this.aircraft = buildAircraftMesh(airframe);
this.scene.add(this.aircraft.group);
this.activeAirframeId = airframe.id;
}
buildSector(sector, rings = [], drops = []) {
while (this.sectorGroup.children.length) {
this.sectorGroup.remove(this.sectorGroup.children[0]);
}
while (this.dynamicGroup.children.length) {
this.dynamicGroup.remove(this.dynamicGroup.children[0]);
}
this.ringMeshes = [];
this.dropBeacons = [];
this.papiLights = [];
this.activeSectorId = sector.id;
this.scene.fog = new THREE.FogExp2(sector.fogColor, sector.fogDensity);
this.hemiLight.color.set(sector.ambientColor);
this.sunLight.color.set(sector.sunColor);
this.sunLight.position.set(sector.sunPos[0], sector.sunPos[1] + 220, sector.sunPos[2] + 650);
const skyGeo = new THREE.SphereGeometry(2900, 32, 20);
const skyMat = new THREE.ShaderMaterial({
side: THREE.BackSide,
depthWrite: false,
uniforms: {
cZenith: { value: new THREE.Color(sector.skyZenith) },
cMid: { value: new THREE.Color(sector.skyMid) },
cHorizon: { value: new THREE.Color(sector.skyHorizon) },
sunDir: { value: new THREE.Vector3(...sector.sunPos).normalize() },
sunColor: { value: new THREE.Color(sector.sunColor) },
},
vertexShader:`varying vec3 vWorld;void main(){vec4 wp=modelMatrix*vec4(position,1.0);vWorld=normalize(position);gl_Position=projectionMatrix*viewMatrix*wp;}`,
fragmentShader:`uniform vec3 cZenith,cMid,cHorizon,sunDir,sunColor;varying vec3 vWorld;void main(){float h=clamp(vWorld.y,0.0,1.0);vec3 col=mix(cHorizon,cMid,smoothstep(0.0,0.30,h));col=mix(col,cZenith,smoothstep(0.22,0.85,h));float sd=max(dot(normalize(vWorld),sunDir),0.0);col+=sunColor*pow(sd,9.0)*0.42+sunColor*smoothstep(0.9965,0.9992,sd)*1.15;gl_FragColor=vec4(col,1.0);}`,
});
this.sectorGroup.add(new THREE.Mesh(skyGeo,skyMat));
const tGeo=new THREE.PlaneGeometry(2800,2800,116,116);tGeo.rotateX(-Math.PI/2);
const pos=tGeo.attributes.position,colors=new Float32Array(pos.count*3);
const snowC=new THREE.Color(sector.snowTint),rockC=new THREE.Color(sector.rockTint),valleyC=new THREE.Color(sector.valleyTint),warmFaceC=new THREE.Color('#c8a788'),cTmp=new THREE.Color();
for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getZ(i)-300;pos.setZ(i,z);pos.setY(i,sampleRawHeight(x,z,sector.id));}
tGeo.computeVertexNormals();const norm=tGeo.attributes.normal;
for(let i=0;i<pos.count;i++){const y=pos.getY(i),ny=norm.getY(i),nx=norm.getX(i);if(y>200&&ny>0.56){cTmp.copy(snowC);if(nx<-0.15&&sector.id==='khangri')cTmp.lerp(warmFaceC,0.25);}else if(y>125&&ny>0.65){cTmp.copy(rockC).lerp(snowC,(y-125)/90);}else if(y<90){cTmp.copy(valleyC).lerp(rockC,Math.max(0,(y-25)/75));}else{cTmp.copy(rockC);if(nx<-0.18&&sector.id==='khangri')cTmp.lerp(warmFaceC,0.42);}colors[i*3]=cTmp.r;colors[i*3+1]=cTmp.g;colors[i*3+2]=cTmp.b;}
tGeo.setAttribute('color',new THREE.BufferAttribute(colors,3));
const terrainTex = createTerrainTexture(sector.id);
terrainTex.repeat.set(22, 22);
const tMat = new THREE.MeshStandardMaterial({
map: terrainTex,
vertexColors: true,
roughness: 0.9,
metalness: 0.02,
flatShading: false,
});
const terrain = new THREE.Mesh(tGeo, tMat);
terrain.receiveShadow = true;
this.sectorGroup.add(terrain);
this.buildAlpinePines(sector);
const af = getAirfieldForSector(sector.id);
this.buildAirfield(af, sector);
this.buildRings(rings);
this.buildDropBeacons(drops);
this.buildStormWall(sector);
this.buildPrecip(sector);
}
buildAlpinePines(sector) {
const rng = mulberry32(sector.id === 'sera' ? 88 : 44);
const pineGeo = new THREE.ConeGeometry(4.6, 15, 5);
const pineMat = new THREE.MeshStandardMaterial({ color: '#1e3a32', roughness: 0.95 });
const count = 140;
const inst = new THREE.InstancedMesh(pineGeo, pineMat, count);
const dummy = new THREE.Object3D();
const af = getAirfieldForSector(sector.id);
let placed = 0;
for (let i = 0; i < 600 && placed < count; i++) {
const x = (rng() - 0.5) * 1400;
const z = -900 + rng() * 1400;
if (Math.abs(x - af.centerX) < 120 && Math.abs(z - af.centerZ) < 250) continue;
const y = sampleRawHeight(x, z, sector.id);
if (y < 42 || y > 175) continue;
dummy.position.set(x, y + 6, z);
dummy.scale.setScalar(0.75 + rng() * 0.9);
dummy.rotation.y = rng() * Math.PI * 2;
dummy.updateMatrix();
inst.setMatrixAt(placed++, dummy.matrix);
}
inst.count = placed;
this.sectorGroup.add(inst);
}
buildAirfield(af, sector) {
const grp = new THREE.Group();
const rwyTex = createRunwayTexture(af.rwyNum);
const rwyGeo = new THREE.PlaneGeometry(af.widthM, af.lengthM, 1, 16);
rwyGeo.rotateX(-Math.PI / 2);
const p = rwyGeo.attributes.position;
for (let i = 0; i < p.count; i++) {
const wz = p.getZ(i) + af.centerZ;
p.setZ(i, wz);
p.setY(i, getRunwayElevationAt(af, wz) + 0.15);
}
rwyGeo.computeVertexNormals();
const rwyMesh = new THREE.Mesh(
rwyGeo,
new THREE.MeshStandardMaterial({ map: rwyTex, roughness: 0.85, metalness: 0.04 }),
);
rwyMesh.receiveShadow = true;
grp.add(rwyMesh);
const thrZ = af.centerZ + af.lengthM * 0.5;
const wall = new THREE.Mesh(
new THREE.BoxGeometry(af.widthM + 12, 34, 8),
new THREE.MeshStandardMaterial({ color: '#474f5a', roughness: 0.95 }),
);
wall.position.set(af.centerX, af.baseY - 17, thrZ + 3);
grp.add(wall);
const rabbitMat = new THREE.MeshBasicMaterial({ color: 0xffd166 });
for (let i = 1; i <= 7; i++) {
const lz = thrZ + i * 28;
const ly = Math.max(sampleRawHeight(af.centerX, lz, sector.id) + 2, af.baseY - i * 4.5);
for (const sx of [-1.8, 1.8]) {
const dot = new THREE.Mesh(new THREE.SphereGeometry(1.15, 6, 6), rabbitMat);
dot.position.set(af.centerX + sx, ly, lz);
grp.add(dot);
}
}
this.papiLights = [];
for (let i = 0; i < 4; i++) {
const mat = new THREE.MeshBasicMaterial({ color: i < 2 ? 0xffffff : 0xff3b30 });
const orb = new THREE.Mesh(new THREE.SphereGeometry(1.45, 8, 8), mat);
orb.position.set(af.centerX - af.widthM * 0.5 - 8 - i * 4.2, af.baseY + 2.5, thrZ - 35);
grp.add(orb);
this.papiLights.push(mat);
}
const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.3, 10, 6), new THREE.MeshStandardMaterial({ color: 0xf1f5f9 }));
pole.position.set(af.centerX + af.widthM * 0.5 + 8, af.baseY + 5, thrZ - 20);
grp.add(pole);
const sock = new THREE.Mesh(new THREE.ConeGeometry(1.1, 5.2, 8), new THREE.MeshStandardMaterial({ color: 0xff5a1f, roughness: 0.6 }));
sock.rotation.z = -Math.PI / 2;
sock.position.set(2.6, 4.4, 0);
pole.add(sock);
this.windsock = sock;
const apronZ = af.centerZ - 55;
const apronY = getRunwayElevationAt(af, apronZ);
const apron = new THREE.Mesh(
new THREE.BoxGeometry(68, 2, 76),
new THREE.MeshStandardMaterial({ map: createApronTexture(), roughness: 0.85 }),
);
apron.position.set(af.centerX + 52, apronY - 0.85, apronZ);
apron.receiveShadow = true;
grp.add(apron);
const hangar = new THREE.Group();
hangar.position.set(af.centerX + 68, apronY, apronZ - 14);
const wallTex = createCorrugatedTexture('#c8bfb0', '#6d6457');
const roofTex = createCorrugatedTexture('#9c2f21', '#541911');
const doorTex = createCorrugatedTexture('#2e3947', '#171f28');
const hBody = new THREE.Mesh(
new THREE.BoxGeometry(24, 10, 18),
new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.78 }),
);
hBody.position.y = 5;
hBody.castShadow = true;
const hRoof = new THREE.Mesh(
new THREE.BoxGeometry(26, 2, 20),
new THREE.MeshStandardMaterial({ map: roofTex, roughness: 0.62 }),
);
hRoof.position.y = 10.6;
const hDoor = new THREE.Mesh(
new THREE.BoxGeometry(16, 7.6, 0.4),
new THREE.MeshStandardMaterial({ map: doorTex, emissive: '#6e491e', emissiveIntensity: 0.25 }),
);
hDoor.position.set(0, 3.8, 9.1);
hangar.add(hBody, hRoof, hDoor);
grp.add(hangar);
const tower = new THREE.Group();
tower.position.set(af.centerX + 46, apronY, apronZ - 28);
const tShaft = new THREE.Mesh(new THREE.BoxGeometry(6, 16, 6), new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.8 }));
tShaft.position.y = 8;
const tCab = new THREE.Mesh(new THREE.BoxGeometry(8.5, 4.5, 8.5), new THREE.MeshStandardMaterial({ color: '#22384c', emissive: '#f0a435', emissiveIntensity: 0.42 }));
tCab.position.y = 18;
const tCap = new THREE.Mesh(new THREE.BoxGeometry(9.6, 1.1, 9.6), new THREE.MeshStandardMaterial({ color: '#d94826' }));
tCap.position.y = 20.6;
tower.add(tShaft, tCab, tCap);
grp.add(tower);
const flagCols = [0x2a6fb0, 0xf2f0e6, 0xd93829, 0x2f8f5b, 0xe8a825];
for (let i = 0; i < 10; i++) {
const f = new THREE.Mesh(
new THREE.BoxGeometry(1.6, 1.2, 0.2),
new THREE.MeshBasicMaterial({ color: flagCols[i % flagCols.length] }),
);
f.position.set(af.centerX - 18 + i * 4, af.baseY + 8 - Math.sin((i / 9) * Math.PI) * 1.4, thrZ + 12);
grp.add(f);
}
this.sectorGroup.add(grp);
}
buildRings(rings) {
this.ringMeshes = [];
for (const r of rings) {
const g = new THREE.Group();
g.position.set(r.x, r.y, r.z);
const torus = new THREE.Mesh(
new THREE.TorusGeometry(r.radius, 1.45, 10, 32),
new THREE.MeshStandardMaterial({
color: 0xf4a632,
emissive: 0xd97318,
emissiveIntensity: 0.58,
roughness: 0.25,
metalness: 0.4,
}),
);
const inner = new THREE.Mesh(
new THREE.TorusGeometry(r.radius - 2.3, 0.42, 6, 32),
new THREE.MeshBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: 0.72 }),
);
g.add(torus, inner);
g.userData = { ring: r, torus, inner };
this.dynamicGroup.add(g);
this.ringMeshes.push(g);
}
}
buildDropBeacons(drops) {
this.dropBeacons = [];
for (const d of drops) {
const g = new THREE.Group();
g.position.set(d.x, d.y, d.z);
const zone = new THREE.Mesh(
new THREE.RingGeometry(12, 18, 24),
new THREE.MeshBasicMaterial({ color: 0xff6b2b, side: THREE.DoubleSide }),
);
zone.rotation.x = -Math.PI / 2;
const plume = new THREE.Mesh(
new THREE.ConeGeometry(7, 56, 8, 1, true),
new THREE.MeshBasicMaterial({ color: 0xff8a47, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false }),
);
plume.position.y = 28;
g.add(zone, plume);
g.userData = { drop: d, plume };
this.dynamicGroup.add(g);
this.dropBeacons.push(g);
}
}
buildStormWall(sector) {
const grp = new THREE.Group();
const cloudTex = createCloudTexture();
const rng = mulberry32(sector.id === 'sera' ? 501 : 301);
const matA = new THREE.SpriteMaterial({ map: cloudTex, color: sector.stormTint, transparent: true, opacity: 0.78, depthWrite: false });
const matB = new THREE.SpriteMaterial({ map: cloudTex, color: sector.stormGlow, transparent: true, opacity: 0.52, depthWrite: false });
for (let i = 0; i < 34; i++) {
const sp = new THREE.Sprite(i % 3 === 0 ? matB : matA);
const x = sector.id === 'sera' ? -520 + rng() * 1040 : 210 + rng() * 720;
const y = 145 + rng() * 310;
const z = -980 + rng() * 260;
const sc = 240 + rng() * 220;
sp.position.set(x, y, z);
sp.scale.set(sc * 1.4, sc * 0.85, 1);
grp.add(sp);
}
this.stormGroup = grp;
this.sectorGroup.add(grp);
}
buildPrecip(sector) {
const count = sector.precip === 'snow' ? 320 : 180;
const arr = new Float32Array(count * 3);
const rng = mulberry32(1299);
for (let i = 0; i < count; i++) {
arr[i * 3] = (rng() - 0.5) * 160;
arr[i * 3 + 1] = (rng() - 0.5) * 90;
arr[i * 3 + 2] = (rng() - 0.5) * 180;
}
const geo = new THREE.BufferGeometry();
geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
const snowTex = createCloudTexture();
const mat = new THREE.PointsMaterial({
map: snowTex,
color: 0xffffff,
size: sector.precip === 'snow' ? 2.1 : 1.15,
transparent: true,
opacity: 0.58,
depthWrite: false,
});
this.precipPoints = new THREE.Points(geo, mat);
this.scene.add(this.precipPoints);
}
updatePapi(flight, sector) {
const af = getAirfieldForSector(sector.id);
const thrZ = af.centerZ + af.lengthM * 0.5;
const dist = Math.max(10, flight.z - thrZ);
const glideDeg = Math.atan2(flight.y - af.baseY, dist) * (180 / Math.PI);
const reds = glideDeg < 2.8 ? 4 : glideDeg < 3.6 ? 3 : glideDeg < 4.9 ? 2 : glideDeg < 5.9 ? 1 : 0;
for (let i = 0; i < this.papiLights.length; i++) {
this.papiLights[i].color.setHex(i < reds ? 0xff3b30 : 0xffffff);
}
}
projectToScreen(worldPos) {
const v = new THREE.Vector3(worldPos.x, worldPos.y, worldPos.z).project(this.camera);
if (v.z > 1 || v.z < -1) return null;
return {
x: (v.x * 0.5 + 0.5) * window.innerWidth,
y: (-v.y * 0.5 + 0.5) * window.innerHeight,
};
}
renderFrame(flight, airframe, sector, viewMode, stormWallRatio, dt, instant = false) {
this.time += dt;
this.setAirframe(airframe);
const af = getAirfieldForSector(sector.id);
if (this.windsock) {
this.windsock.rotation.y = Math.sin(this.time * 7) * 0.14;
}
for (const rm of this.ringMeshes) {
const done = rm.userData.ring.cleared;
rm.visible = !done;
if (!done) {
rm.userData.inner.rotation.z += dt * 0.9;
}
}
if (this.stormGroup) {
this.stormGroup.position.z = stormWallRatio * 180;
this.stormGroup.position.x = Math.sin(this.time * 0.18) * 18;
}
if (viewMode === 'ramp') {
const apronZ = af.centerZ - 55;
const apronY = getRunwayElevationAt(af, apronZ);
this.aircraft.group.visible = true;
this.cockpitFrame.visible = false;
this.aircraft.group.position.set(af.centerX + 52, apronY + 1.85, apronZ + 4);
this.aircraft.group.rotation.set(0.06, 0.58, 0);
this.aircraft.leftFlap.rotation.x = 0.28;
this.aircraft.rightFlap.rotation.x = 0.12;
for (const pg of this.aircraft.propGroups) pg.rotation.z += dt * 1.4;
this.orbitAngle += dt * 0.08;
const desiredPos = new THREE.Vector3(
af.centerX + 52 + Math.sin(this.orbitAngle) * 14.5,
apronY + 4.9,
apronZ + 4 + Math.cos(this.orbitAngle) * 14.5,
);
const desiredLook = new THREE.Vector3(af.centerX + 52, apronY + 2.0, apronZ + 4);
if (instant) {
this.camPosSmooth.copy(desiredPos);
this.camLookSmooth.copy(desiredLook);
} else {
this.camPosSmooth.lerp(desiredPos, 0.12);
this.camLookSmooth.lerp(desiredLook, 0.12);
}
this.camera.position.copy(this.camPosSmooth);
this.camera.lookAt(this.camLookSmooth);
this.precipPoints.visible = false;
} else {
this.aircraft.group.position.set(flight.x, flight.y, flight.z);
this.aircraft.group.rotation.order = 'YXZ';
this.aircraft.group.rotation.set(flight.pitchRad, flight.visualYaw, flight.rollRad);
this.aircraft.leftFlap.rotation.x = flight.flaps * 0.3;
this.aircraft.rightFlap.rotation.x = flight.flaps * 0.3;
for (const pg of this.aircraft.propGroups) pg.rotation.z = flight.propAngle;
this.updatePapi(flight, sector);
this.precipPoints.visible = true;
this.precipPoints.position.set(flight.x, flight.y, flight.z - 40);
const pp = this.precipPoints.geometry.attributes.position;
for (let i = 0; i < pp.count; i++) {
let py = pp.getY(i) - dt * (sector.precip === 'snow' ? 18 : 10);
let pz = pp.getZ(i) + dt * flight.speedMs * 0.8;
if (py < -45) py = 45;
if (pz > 90) pz = -90;
pp.setY(i, py);
pp.setZ(i, pz);
}
pp.needsUpdate = true;
if (viewMode === 'cockpit') {
this.aircraft.group.visible = false;
this.cockpitFrame.visible = true;
this.camera.position.set(flight.x, flight.y + 0.9, flight.z - 0.5);
this.camera.rotation.order = 'YXZ';
this.camera.rotation.set(flight.pitchRad - 0.03, flight.visualYaw, flight.rollRad * 0.65);
} else {
this.aircraft.group.visible = true;
this.cockpitFrame.visible = false;
const backX = Math.sin(flight.visualYaw) * 16.5 - Math.cos(flight.visualYaw) * 3.4;
const backZ = Math.cos(flight.visualYaw) * 16.5 + Math.sin(flight.visualYaw) * 3.4;
const targetPos = new THREE.Vector3(flight.x + backX, flight.y + 4.9 - flight.pitchRad * 6, flight.z + backZ);
const lookAt = new THREE.Vector3(
flight.x - Math.sin(flight.visualYaw) * 36 + 0.8,
flight.y + 0.6 + flight.pitchRad * 22,
flight.z - Math.cos(flight.visualYaw) * 36,
);
if (instant) {
this.camPosSmooth.copy(targetPos);
this.camLookSmooth.copy(lookAt);
} else {
this.camPosSmooth.x = damp(this.camPosSmooth.x, targetPos.x, 7.5, dt);
this.camPosSmooth.y = damp(this.camPosSmooth.y, targetPos.y, 7.5, dt);
this.camPosSmooth.z = damp(this.camPosSmooth.z, targetPos.z, 7.5, dt);
this.camLookSmooth.x = damp(this.camLookSmooth.x, lookAt.x, 9, dt);
this.camLookSmooth.y = damp(this.camLookSmooth.y, lookAt.y, 9, dt);
this.camLookSmooth.z = damp(this.camLookSmooth.z, lookAt.z, 9, dt);
}
this.camera.position.copy(this.camPosSmooth);
this.camera.lookAt(this.camLookSmooth);
}
}
const focusPt = viewMode === 'ramp'
? new THREE.Vector3(af.centerX + 52, getRunwayElevationAt(af, af.centerZ - 55), af.centerZ - 51)
: new THREE.Vector3(flight.x, flight.y, flight.z);
this.sunLight.target.position.copy(focusPt);
this.sunLight.position.set(focusPt.x - 160, focusPt.y + 240, focusPt.z + 120);
this.renderer.render(this.scene, this.camera);
}
}
