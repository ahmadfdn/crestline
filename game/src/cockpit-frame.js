import * as THREE from 'three';
import { getWindshieldFrostRatio } from './carb-icing.js';
import { mulberry32 } from './math.js';
import { createCorrugatedTexture } from './textures.js';
export function buildCockpitFrame() {
const grp = new THREE.Group();
const dM = new THREE.MeshStandardMaterial({ color: 0x1b222c, roughness: 0.48, metalness: 0.56 });
const bM = new THREE.MeshStandardMaterial({ color: 0x262f3b, roughness: 0.68, metalness: 0.28 });
const brM = new THREE.MeshStandardMaterial({ color: 0xc89b49, roughness: 0.3, metalness: 0.8 });
const cM = new THREE.MeshStandardMaterial({ map: createCorrugatedTexture('#c94324', '#7e2310'), roughness: 0.34, metalness: 0.28 });
const aM = new THREE.MeshStandardMaterial({ color: 0x8fa0b2, roughness: 0.26, metalness: 0.82 });
const pGeo = new THREE.CylinderGeometry(0.025, 0.03, 1.18, 10);
const lP = new THREE.Mesh(pGeo, dM); lP.position.set(-0.58, 0.07, -0.78); lP.rotation.z = -0.14;
const rP = lP.clone(); rP.position.x = 0.58; rP.rotation.z = 0.14;
const lD = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.44, 6), dM); lD.position.set(-0.48, 0.48, -0.78); lD.rotation.z = -0.82;
const rD = lD.clone(); rD.position.x = 0.48; rD.rotation.z = 0.82;
const roof = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.1, 0.32), dM); roof.position.set(0, 0.58, -0.72);
const cP = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.18, 6), dM); cP.position.set(0, 0.48, -0.74);
const cmp = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.075, 12), brM); cmp.rotation.z = Math.PI / 2; cmp.position.set(0, 0.39, -0.74);
const gl = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.13, 0.72), bM); gl.position.set(0, -0.42, -0.82);
const cwG = new THREE.CylinderGeometry(0.24, 0.44, 1.44, 20); cwG.rotateX(Math.PI / 2); cwG.scale(1.32, 0.52, 1);
const cowl = new THREE.Mesh(cwG, cM); cowl.position.set(0, -0.47, -1.52); cowl.rotation.x = 0.05;
const trim = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.048, 1.38, 10), aM); trim.rotation.x = Math.PI / 2 + 0.05; trim.position.set(0, -0.265, -1.52);
const pb = new THREE.Mesh(new THREE.CircleGeometry(0.7, 28), new THREE.MeshBasicMaterial({ color: 0xe6eef6, transparent: true, opacity: 0.13, side: THREE.DoubleSide, depthWrite: false })); pb.position.set(0, -0.35, -2.32);
const sheen = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.08), new THREE.MeshBasicMaterial({ color: 0xdff0ff, transparent: true, opacity: 0.1, depthWrite: false })); sheen.position.set(0, 0.48, -0.74);
grp.add(lP, rP, lD, rD, roof, cP, cmp, gl, cowl, trim, pb, sheen);
return grp;
}
export function drawWindshieldFrost(cv, icingPct) {
if (!cv) return;
const w = cv.width, h = cv.height, x = cv.getContext('2d');
x.clearRect(0, 0, w, h);
const r = getWindshieldFrostRatio(icingPct);
if (r <= 0.02) return;
const ew = Math.round(92 + r * 145);
const drawCorner = (cx, cy, sx, sy) => {
const g = x.createRadialGradient(cx, cy, 8, cx, cy, ew * 1.38);
g.addColorStop(0, `rgba(232,246,255,${(0.46 + r * 0.42).toFixed(2)})`);
g.addColorStop(0.55, `rgba(182,220,245,${(0.22 + r * 0.28).toFixed(2)})`);
g.addColorStop(1, 'rgba(182,220,245,0)');
x.fillStyle = g; x.fillRect(0, 44, w, h - 180);
const rng = mulberry32(Math.round(cx + cy));
x.strokeStyle = `rgba(244,251,255,${(0.36 + r * 0.44).toFixed(2)})`; x.lineWidth = 1.3;
for (let i = 0; i < Math.round(14 + r * 20); i++) {
const len = 18 + rng() * ew * 0.82, a = rng() * Math.PI * 0.5;
const px = cx + sx * Math.cos(a) * len, py = cy + sy * Math.sin(a) * len;
x.beginPath(); x.moveTo(cx, cy); x.lineTo(px, py);
x.moveTo(px * 0.6 + cx * 0.4, py * 0.6 + cy * 0.4); x.lineTo(px - sx * (6 + rng() * 14), py - sy * (2 + rng() * 12)); x.stroke();
}
};
drawCorner(0, 44, 1, 1); drawCorner(w, 44, -1, 1); drawCorner(0, h - 138, 1, -1); drawCorner(w, h - 138, -1, -1);
}
