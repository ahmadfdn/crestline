import * as THREE from 'three';
import { createAircraftTexture, createCorrugatedTexture } from './textures.js';
function addInkOutline(mesh, scale = 1.045, color = 0x131a24) {
const mat = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide });
const out = new THREE.Mesh(mesh.geometry, mat);
out.scale.setScalar(scale);
mesh.add(out);
return out;
}
export function buildAircraftMesh(airframe) {
const root = new THREE.Group();
const hullTex = createAircraftTexture(airframe);
const primaryMat = new THREE.MeshStandardMaterial({map:hullTex,roughness:0.42,metalness:0.14});
const accentMat = new THREE.MeshStandardMaterial({color:airframe.livery.accent,roughness:0.36,metalness:0.18});
const stripeMat = new THREE.MeshStandardMaterial({color:airframe.livery.stripe,roughness:0.45,metalness:0.25});
const metalMat = new THREE.MeshStandardMaterial({color:airframe.livery.metal,roughness:0.32,metalness:0.72});
const tireMat = new THREE.MeshStandardMaterial({color:0x1c2026,roughness:0.88,metalness:0.05});
const glassMat = new THREE.MeshStandardMaterial({color:0x26465c,emissive:0x6b451c,emissiveIntensity:0.32,roughness:0.12,metalness:0.65});
const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.75,1.55,3.6),primaryMat);
cabin.position.set(0,0.1,0.1);cabin.castShadow=true;addInkOutline(cabin,1.045);root.add(cabin);
const noseGeo = new THREE.CylinderGeometry(0.56,0.82,1.45,8);noseGeo.rotateX(Math.PI/2);
const nose = new THREE.Mesh(noseGeo,accentMat);
nose.position.set(0,-0.02,-2.35);nose.castShadow=true;addInkOutline(nose,1.055);root.add(nose);
const boomGeo = new THREE.CylinderGeometry(0.32,0.78,4.1,6);boomGeo.rotateX(Math.PI/2);
const boom = new THREE.Mesh(boomGeo,primaryMat);
boom.position.set(0,0.28,3.7);boom.castShadow=true;addInkOutline(boom,1.045);root.add(boom);
const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.62,0.68,1.3),glassMat);
windshield.position.set(0,0.64,-1.18);windshield.rotation.x=0.38;root.add(windshield);
const sideWin = new THREE.Mesh(new THREE.BoxGeometry(1.82,0.5,1.65),glassMat);
sideWin.position.set(0,0.52,-0.1);root.add(sideWin);
const span = airframe.engines===2?12.6:10.6;
const wing = new THREE.Mesh(new THREE.BoxGeometry(span,0.22,1.95),primaryMat);
wing.position.set(0,1.02,-0.25);wing.castShadow=true;addInkOutline(wing,1.03);root.add(wing);
const leftTip = new THREE.Mesh(new THREE.BoxGeometry(1.25,0.25,1.98),accentMat);
leftTip.position.set(-span*0.5+0.55,1.03,-0.25);addInkOutline(leftTip,1.045);
const rightTip = leftTip.clone();rightTip.position.x=span*0.5-0.55;root.add(leftTip,rightTip);
const flapGeo = new THREE.BoxGeometry(2.8,0.12,0.55);
const leftFlap = new THREE.Mesh(flapGeo,accentMat);leftFlap.position.set(-2.3,0.96,0.85);
const rightFlap = new THREE.Mesh(flapGeo,accentMat);rightFlap.position.set(2.3,0.96,0.85);
root.add(leftFlap,rightFlap);
const lStrut = new THREE.Mesh(new THREE.CylinderGeometry(0.055,0.055,2.7,6),stripeMat);
lStrut.position.set(-1.9,0.2,-0.2);lStrut.rotation.z=-0.92;
const rStrut = lStrut.clone();rStrut.position.x=1.9;rStrut.rotation.z=0.92;root.add(lStrut,rStrut);
const hStab = new THREE.Mesh(new THREE.BoxGeometry(4.1,0.14,1.05),primaryMat);
hStab.position.set(0,0.45,5.25);addInkOutline(hStab,1.05);root.add(hStab);
const vFin = new THREE.Mesh(new THREE.BoxGeometry(0.2,2.1,1.6),accentMat);
vFin.position.set(0,1.38,5.15);vFin.rotation.x=0.22;vFin.castShadow=true;addInkOutline(vFin,1.05);root.add(vFin);
const vTop = new THREE.Mesh(new THREE.BoxGeometry(0.22,0.36,1.1),stripeMat);
vTop.position.set(0,2.38,5.38);root.add(vTop);
const propGroups = [];
const enginePositions = airframe.engines === 2 ? [[-2.5, 0.72, -1.65], [2.5, 0.72, -1.65]] : [[0, -0.02, -3.12]];
for (const [ex, ey, ez] of enginePositions) {
if (airframe.engines === 2) {
const nac = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 1.85, 8), accentMat);
nac.rotation.x = Math.PI / 2;
nac.position.set(ex, ey, ez + 0.85);
addInkOutline(nac, 1.055);
root.add(nac);
}
const pGroup = new THREE.Group();
pGroup.position.set(ex, ey, ez);
const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.56, 8), stripeMat);
spinner.rotation.x = -Math.PI / 2;
pGroup.add(spinner);
const bladeGeo = new THREE.BoxGeometry(2.25, 0.16, 0.05);
const b1 = new THREE.Mesh(bladeGeo, tireMat);
const b2 = new THREE.Mesh(bladeGeo, tireMat);
b2.rotation.z = Math.PI / 2;
pGroup.add(b1, b2);
const discMat = new THREE.MeshBasicMaterial({
color: 0xe6edf5,
transparent: true,
opacity: 0.24,
side: THREE.DoubleSide,
depthWrite: false,
});
const disc = new THREE.Mesh(new THREE.CircleGeometry(1.16, 20), discMat);
pGroup.add(disc);
root.add(pGroup);
propGroups.push(pGroup);
}
const gearGroup = new THREE.Group();
const legGeo = new THREE.CylinderGeometry(0.06, 0.06, 1.45, 6);
for (const side of [-1, 1]) {
const leg = new THREE.Mesh(legGeo, metalMat);
leg.position.set(side * 0.95, -0.82, -0.55);
leg.rotation.z = side * 0.36;
gearGroup.add(leg);
if (airframe.hasSkis) {
const ski = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.1, 2.35), accentMat);
ski.position.set(side * 1.25, -1.48, -0.65);
addInkOutline(ski, 1.07);
gearGroup.add(ski);
} else {
const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.34, 12), tireMat);
wheel.rotation.z = Math.PI / 2;
wheel.position.set(side * 1.24, -1.42, -0.55);
addInkOutline(wheel, 1.06);
gearGroup.add(wheel);
const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.38, 10), metalMat);
hub.rotation.z = Math.PI / 2;
hub.position.copy(wheel.position);
gearGroup.add(hub);
}
}
const tailWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.14, 10), tireMat);
tailWheel.rotation.z = Math.PI / 2;
tailWheel.position.set(0, -0.25, 5.25);
gearGroup.add(tailWheel);
root.add(gearGroup);
const navL = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff3b2f }));
navL.position.set(-span * 0.5, 1.05, -0.45);
const navR = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), new THREE.MeshBasicMaterial({ color: 0x34e06f }));
navR.position.set(span * 0.5, 1.05, -0.45);
const navGlowL = new THREE.Mesh(new THREE.SphereGeometry(0.38, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff453a, transparent: true, opacity: 0.34 }));
navGlowL.position.copy(navL.position);
const navGlowR = new THREE.Mesh(new THREE.SphereGeometry(0.38, 8, 8), new THREE.MeshBasicMaterial({ color: 0x34e06f, transparent: true, opacity: 0.34 }));
navGlowR.position.copy(navR.position);
root.add(navL, navR, navGlowL, navGlowR);
const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffaa2b }));
beacon.position.set(0, 2.58, 5.4);
root.add(beacon);
return {
group: root,
propGroups,
leftFlap,
rightFlap,
gearGroup,
beacon,
};
}
export function buildCockpitFrame() {
const grp = new THREE.Group();
const darkMetal = new THREE.MeshStandardMaterial({ color: 0x1b222c, roughness: 0.58, metalness: 0.42 });
const browMat = new THREE.MeshStandardMaterial({ color: 0x262e39, roughness: 0.72, metalness: 0.2 });
const cowlTex = createCorrugatedTexture('#cf4422', '#8c2712');
const trimMat = new THREE.MeshStandardMaterial({ map: cowlTex, roughness: 0.42, metalness: 0.24 });
const postGeo = new THREE.BoxGeometry(0.055, 1.2, 0.055);
const lPost = new THREE.Mesh(postGeo, darkMetal);
lPost.position.set(-0.56, 0.08, -0.78);
lPost.rotation.z = -0.1;
const rPost = lPost.clone();
rPost.position.x = 0.56;
rPost.rotation.z = 0.1;
grp.add(lPost, rPost);
const roof = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.1, 0.32), darkMetal);
roof.position.set(0, 0.58, -0.72);
grp.add(roof);
const cPost = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.2, 6), darkMetal);
cPost.position.set(0, 0.47, -0.74);
const compass = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.08, 10), browMat);
compass.rotation.z = Math.PI / 2;
compass.position.set(0, 0.39, -0.74);
grp.add(cPost, compass);
const glare = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.16, 0.72), browMat);
glare.position.set(0, -0.44, -0.82);
grp.add(glare);
const cowl = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.22, 1.32), trimMat);
cowl.rotation.x = 0.06;
cowl.position.set(0, -0.46, -1.52);
grp.add(cowl);
const strip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 1.28), darkMetal);
strip.rotation.x = 0.06;
strip.position.set(0, -0.34, -1.52);
grp.add(strip);
return grp;
}
