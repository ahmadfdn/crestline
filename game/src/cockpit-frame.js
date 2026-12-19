import * as THREE from 'three';
import { getWindshieldFrostRatio } from './carb-icing.js';
import { mulberry32 } from './math.js';
import { createCorrugatedTexture } from './textures.js';
export function buildCockpitFrame() {
const grp = new THREE.Group();
const dM = new THREE.MeshStandardMaterial({ color: 0x1a212b, roughness: 0.56, metalness: 0.45 });
const bM = new THREE.MeshStandardMaterial({ color: 0x252d38, roughness: 0.72, metalness: 0.22 });
const brM = new THREE.MeshStandardMaterial({ color: 0xc89b49, roughness: 0.32, metalness: 0.78 });
const cM = new THREE.MeshStandardMaterial({ map: createCorrugatedTexture('#cf4422', '#872410'), roughness: 0.4, metalness: 0.22 });
const pGeo = new THREE.CylinderGeometry(0.028, 0.032, 1.18, 8);
const lP = new THREE.Mesh(pGeo, dM); lP.position.set(-0.56, 0.07, -0.78); lP.rotation.z = -0.14;
const rP = lP.clone(); rP.position.x = 0.56; rP.rotation.z = 0.14;
const lD = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.44, 6), dM); lD.position.set(-0.46, 0.48, -0.78); lD.rotation.z = -0.82;
const rD = lD.clone(); rD.position.x = 0.46; rD.rotation.z = 0.82;
const roof = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.1, 0.32), dM); roof.position.set(0, 0.58, -0.72);
const cP = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.18, 6), dM); cP.position.set(0, 0.48, -0.74);
const cmp = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.075, 12), brM); cmp.rotation.z = Math.PI / 2; cmp.position.set(0, 0.39, -0.74);
const gl = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.14, 0.72), bM); gl.position.set(0, -0.42, -0.82);
const cwG = new THREE.CylinderGeometry(0.26, 0.42, 1.38, 12); cwG.rotateX(Math.PI / 2); cwG.scale(1.25, 0.56, 1);
const cowl = new THREE.Mesh(cwG, cM); cowl.position.set(0, -0.44, -1.52); cowl.rotation.x = 0.04;
const stp = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.025, 1.24), dM); stp.position.set(0, -0.22, -1.52); stp.rotation.x = 0.04;
const pb = new THREE.Mesh(new THREE.CircleGeometry(0.68, 24), new THREE.MeshBasicMaterial({ color: 0xe6eef6, transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false })); pb.position.set(0, -0.34, -2.28);
grp.add(lP, rP, lD, rD, roof, cP, cmp, gl, cowl, stp, pb);
return grp;
}
export function drawWindshieldFrost(cv, icingPct) {
if (!cv) return;
const w = cv.width, h = cv.height, x = cv.getContext('2d');
x.clearRect(0, 0, w, h);
const r = getWindshieldFrostRatio(icingPct);
if (r <= 0.02) return;
const ew = Math.round(92 + r * 150);
const drawCorner = (cx, cy, sx, sy) => {
const g = x.createRadialGradient(cx, cy, 8, cx, cy, ew * 1.4);
g.addColorStop(0, `rgba(232,246,255,${(0.48 + r * 0.42).toFixed(2)})`);
g.addColorStop(0.55, `rgba(182,220,245,${(0.24 + r * 0.28).toFixed(2)})`);
g.addColorStop(1, 'rgba(182,220,245,0)');
x.fillStyle = g; x.fillRect(0, 44, w, h - 180);
const rng = mulberry32(Math.round(cx + cy));
x.strokeStyle = `rgba(244,251,255,${(0.36 + r * 0.44).toFixed(2)})`; x.lineWidth = 1.4;
for (let i = 0; i < Math.round(14 + r * 22); i++) {
const len = 18 + rng() * ew * 0.85, a = rng() * Math.PI * 0.5;
const px = cx + sx * Math.cos(a) * len, py = cy + sy * Math.sin(a) * len;
x.beginPath(); x.moveTo(cx, cy); x.lineTo(px, py);
x.moveTo(px * 0.6 + cx * 0.4, py * 0.6 + cy * 0.4); x.lineTo(px - sx * (6 + rng() * 14), py - sy * (2 + rng() * 12)); x.stroke();
}
};
drawCorner(0, 44, 1, 1); drawCorner(w, 44, -1, 1); drawCorner(0, h - 138, 1, -1); drawCorner(w, h - 138, -1, -1);
}
