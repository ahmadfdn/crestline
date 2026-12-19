import * as THREE from 'three';
import { getRunwayElevationAt, sampleRawHeight } from './alpine-terrain.js';
import { createApronTexture, createCorrugatedTexture, createRunwayTexture, createWindsockTexture } from './textures.js';
export function buildAirfieldProps(af, sct) {
const grp = new THREE.Group();
const rGeo = new THREE.PlaneGeometry(af.widthM, af.lengthM, 1, 16); rGeo.rotateX(-Math.PI / 2);
const p = rGeo.attributes.position;
for (let i = 0; i < p.count; i++) { const wz = p.getZ(i) + af.centerZ; p.setZ(i, wz); p.setY(i, getRunwayElevationAt(af, wz) + 0.16); }
rGeo.computeVertexNormals();
const rwy = new THREE.Mesh(rGeo, new THREE.MeshStandardMaterial({ map: createRunwayTexture(af.rwyNum), roughness: 0.84, metalness: 0.05 }));
rwy.receiveShadow = true; grp.add(rwy);
const thrZ = af.centerZ + af.lengthM * 0.5;
const wall = new THREE.Mesh(new THREE.BoxGeometry(af.widthM + 14, 34, 8), new THREE.MeshStandardMaterial({ map: createCorrugatedTexture('#555d69', '#2b323d'), roughness: 0.94 }));
wall.position.set(af.centerX, af.baseY - 17, thrZ + 3); grp.add(wall);
const flMat = new THREE.MeshBasicMaterial({ color: 0xffc857 });
for (let i = 1; i <= 7; i++) {
const lz = thrZ + i * 28, ly = Math.max(sampleRawHeight(af.centerX, lz, sct.id) + 2, af.baseY - i * 4.5);
for (const sx of [-1.8, 1.8]) { const dot = new THREE.Mesh(new THREE.SphereGeometry(1.25, 6, 6), flMat); dot.position.set(af.centerX + sx, ly, lz); grp.add(dot); }
}
const papiLights = [];
for (let i = 0; i < 4; i++) {
const m = new THREE.MeshBasicMaterial({ color: i < 2 ? 0xffffff : 0xff3b30 });
const orb = new THREE.Mesh(new THREE.SphereGeometry(1.55, 8, 8), m);
orb.position.set(af.centerX - af.widthM * 0.5 - 8 - i * 4.4, af.baseY + 2.6, thrZ - 35);
grp.add(orb); papiLights.push(m);
}
const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 13, 6), new THREE.MeshStandardMaterial({ color: 0xf1f5f9 }));
pole.position.set(af.centerX + af.widthM * 0.5 + 8, af.baseY + 6.5, thrZ - 22); grp.add(pole);
const windsock = new THREE.Group(); windsock.position.set(0, 5.8, 0); pole.add(windsock);
const sGeo = new THREE.CylinderGeometry(0.65, 1.45, 7.6, 10, 1, true); sGeo.rotateZ(-Math.PI / 2); sGeo.translate(3.8, 0, 0);
windsock.add(new THREE.Mesh(sGeo, new THREE.MeshStandardMaterial({ map: createWindsockTexture(), side: THREE.DoubleSide, roughness: 0.65 })));
const az = af.centerZ - 55, ay = getRunwayElevationAt(af, az);
const apron = new THREE.Mesh(new THREE.BoxGeometry(72, 2, 80), new THREE.MeshStandardMaterial({ map: createApronTexture(), roughness: 0.85 }));
apron.position.set(af.centerX + 52, ay - 0.85, az); apron.receiveShadow = true; grp.add(apron);
const hangar = new THREE.Group(); hangar.position.set(af.centerX + 68, ay, az - 16);
const wTex = createCorrugatedTexture('#cfc5b4', '#6d6457'), rTex = createCorrugatedTexture('#9e3122', '#521810');
const bMat = new THREE.MeshStandardMaterial({ color: '#242f3d', emissive: '#e89835', emissiveIntensity: 0.34 });
const hBody = new THREE.Mesh(new THREE.BoxGeometry(26, 10, 20), new THREE.MeshStandardMaterial({ map: wTex, roughness: 0.78 })); hBody.position.y = 5; hBody.castShadow = true;
const rs = new THREE.Shape(); rs.moveTo(-14.5, 0); rs.lineTo(0, 4.8); rs.lineTo(14.5, 0); rs.closePath();
const rG = new THREE.ExtrudeGeometry(rs, { depth: 22, bevelEnabled: false }); rG.translate(0, 10, -11);
const hRoof = new THREE.Mesh(rG, new THREE.MeshStandardMaterial({ map: rTex, roughness: 0.58 })); hRoof.castShadow = true;
const hDoor = new THREE.Mesh(new THREE.BoxGeometry(17, 7.6, 0.4), bMat); hDoor.position.set(0, 3.8, 10.1);
const vent = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 2, 8), new THREE.MeshStandardMaterial({ color: '#455160', metalness: 0.6 })); vent.position.set(0, 15.2, 0);
hangar.add(hBody, hRoof, hDoor, vent);
for (let i = 0; i < 3; i++) {
const dr = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 1.5, 8), new THREE.MeshStandardMaterial({ color: i === 1 ? '#d94826' : '#2a6c8e', roughness: 0.55 }));
dr.position.set(-10 + i * 1.6, 0.75, 12.2); dr.castShadow = true; hangar.add(dr);
}
grp.add(hangar);
const tower = new THREE.Group(); tower.position.set(af.centerX + 44, ay, az - 30);
const tS = new THREE.Mesh(new THREE.BoxGeometry(6, 17, 6), new THREE.MeshStandardMaterial({ map: wTex, roughness: 0.8 })); tS.position.y = 8.5; tS.castShadow = true;
const tC = new THREE.Mesh(new THREE.BoxGeometry(8.8, 4.6, 8.8), new THREE.MeshStandardMaterial({ color: '#1d3247', emissive: '#f0a435', emissiveIntensity: 0.48 })); tC.position.y = 19;
const tR = new THREE.Mesh(new THREE.BoxGeometry(10.2, 1.2, 10.2), new THREE.MeshStandardMaterial({ color: '#d94826' })); tR.position.y = 21.8;
const tL = new THREE.Mesh(new THREE.SphereGeometry(0.6, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff453a })); tL.position.y = 23;
tower.add(tS, tC, tR, tL); grp.add(tower);
const fCols = [0x2a6fb0, 0xf2f0e6, 0xd93829, 0x2f8f5b, 0xe8a825];
for (let i = 0; i < 10; i++) {
const f = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.25, 0.2), new THREE.MeshBasicMaterial({ color: fCols[i % fCols.length] }));
f.position.set(af.centerX - 18 + i * 4, af.baseY + 8 - Math.sin((i / 9) * Math.PI) * 1.5, thrZ + 12); grp.add(f);
}
return { group: grp, papiLights, windsock };
}
