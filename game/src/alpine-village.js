import * as THREE from 'three';
import { getRunwayElevationAt, sampleRawHeight } from './alpine-terrain.js';
export function buildAlpineVillage(af, sct) {
const grp = new THREE.Group();
const stone = new THREE.MeshStandardMaterial({ color: '#7d7468', roughness: 0.9 });
const roof = new THREE.MeshStandardMaterial({ color: '#d8e4ee', roughness: 0.8 });
const win = new THREE.MeshBasicMaterial({ color: '#ffbe66' });
const hutCoords = [[af.centerX - 36, af.centerZ + 115], [af.centerX - 48, af.centerZ + 96], [af.centerX + 38, af.centerZ + 128]];
for (const [hx, hz] of hutCoords) {
const hy = Math.max(sampleRawHeight(hx, hz, sct.id), af.baseY - 12);
const hut = new THREE.Group(); hut.position.set(hx, hy, hz);
const body = new THREE.Mesh(new THREE.BoxGeometry(7.2, 4.2, 5.4), stone); body.position.y = 2.1; body.castShadow = true;
const top = new THREE.Mesh(new THREE.ConeGeometry(5.6, 2.8, 4), roof); top.rotation.y = Math.PI / 4; top.position.y = 5.4;
const glow = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.3, 0.25), win); glow.position.set(0, 2.2, 2.75);
hut.add(body, top, glow); grp.add(hut);
}
const az = af.centerZ - 55, ay = getRunwayElevationAt(af, az);
const bowser = new THREE.Group(); bowser.position.set(af.centerX + 61, ay + 0.2, az - 4);
const ch = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.2, 5.2), new THREE.MeshStandardMaterial({ color: '#f2ede0', roughness: 0.5 })); ch.position.y = 0.8; ch.castShadow = true;
const tk = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 3.8, 10), new THREE.MeshStandardMaterial({ color: '#d94826', roughness: 0.4 })); tk.rotation.x = Math.PI / 2; tk.position.set(0, 1.9, -0.3); tk.castShadow = true;
bowser.add(ch, tk); grp.add(bowser);
const riverMat = new THREE.MeshStandardMaterial({ color: sct.id === 'chomo' ? '#3d6980' : '#2e90a3', emissive: '#164654', emissiveIntensity: 0.24, roughness: 0.25, metalness: 0.45 });
const rGeo = new THREE.PlaneGeometry(36, 780, 1, 12); rGeo.rotateX(-Math.PI / 2);
const rp = rGeo.attributes.position;
for (let i = 0; i < rp.count; i++) { const wz = rp.getZ(i) + af.centerZ + 430; rp.setZ(i, wz); rp.setX(i, rp.getX(i) + Math.sin(wz * 0.009) * 34 - 45); }
const riv = new THREE.Mesh(rGeo, riverMat); riv.position.y = 58; grp.add(riv);
const flareGlow = new THREE.MeshBasicMaterial({ color: 0xffaa3b, transparent: true, opacity: 0.36, depthWrite: false });
const thrZ = af.centerZ + af.lengthM * 0.5;
for (let i = 1; i <= 5; i++) {
const lz = thrZ + i * 36, ly = Math.max(sampleRawHeight(af.centerX, lz, sct.id) + 3, af.baseY - i * 4.2);
for (const sx of [-11, 11]) {
const halo = new THREE.Mesh(new THREE.SphereGeometry(2.8, 8, 8), flareGlow);
halo.position.set(af.centerX + sx, ly, lz); grp.add(halo);
}
}
return grp;
}
