import * as THREE from 'three';
import { createAircraftTexture } from './textures.js';
function addInk(m, sc = 1.032, col = 0x131a24) {
const o = new THREE.Mesh(m.geometry, new THREE.MeshBasicMaterial({ color: col, side: THREE.BackSide }));
o.scale.setScalar(sc); m.add(o);
}
function makeWingGeo(span) {
const s = new THREE.Shape();
s.moveTo(-1.05, 0); s.quadraticCurveTo(-0.45, 0.28, 0.25, 0.2); s.lineTo(0.95, 0.03);
s.lineTo(0.95, -0.02); s.quadraticCurveTo(0, -0.09, -1.05, 0);
const g = new THREE.ExtrudeGeometry(s, { depth: span, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.03, bevelSegments: 1 });
g.rotateY(Math.PI / 2); g.translate(-span / 2, 0, 0); return g;
}
export function buildAircraftMesh(af) {
const root = new THREE.Group();
const pMat = new THREE.MeshStandardMaterial({ map: createAircraftTexture(af), roughness: 0.38, metalness: 0.16 });
const aMat = new THREE.MeshStandardMaterial({ color: af.livery.accent, roughness: 0.34, metalness: 0.2 });
const sMat = new THREE.MeshStandardMaterial({ color: af.livery.stripe, roughness: 0.44, metalness: 0.26 });
const mMat = new THREE.MeshStandardMaterial({ color: af.livery.metal, roughness: 0.3, metalness: 0.75 });
const tMat = new THREE.MeshStandardMaterial({ color: 0x1a1e24, roughness: 0.88, metalness: 0.05 });
const gMat = new THREE.MeshStandardMaterial({ color: 0x223e54, emissive: 0x70481e, emissiveIntensity: 0.38, roughness: 0.1, metalness: 0.72 });
const fs = new THREE.Shape();
fs.moveTo(-0.78, -0.68); fs.lineTo(0.78, -0.68); fs.lineTo(0.92, -0.08);
fs.lineTo(0.76, 0.82); fs.quadraticCurveTo(0, 0.98, -0.76, 0.82); fs.lineTo(-0.92, -0.08); fs.closePath();
const cGeo = new THREE.ExtrudeGeometry(fs, { depth: 3.1, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.08, bevelSegments: 2 });
cGeo.translate(0, 0, -1.45);
const cab = new THREE.Mesh(cGeo, pMat); cab.castShadow = true; addInk(cab, 1.03); root.add(cab);
const nGeo = new THREE.CylinderGeometry(0.46, 0.84, 1.65, 14); nGeo.rotateX(Math.PI / 2);
const nose = new THREE.Mesh(nGeo, aMat); nose.position.set(0, -0.04, -2.28); nose.castShadow = true; addInk(nose, 1.038); root.add(nose);
const gr = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.24, 0.08), tMat); gr.position.set(0, -0.26, -3.08); root.add(gr);
const eL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.45, 6), mMat); eL.rotation.x = Math.PI * 0.42; eL.position.set(-0.56, -0.58, -2.2);
const eR = eL.clone(); eR.position.x = 0.56; root.add(eL, eR);
const bGeo = new THREE.CylinderGeometry(0.24, 0.72, 4.15, 10); bGeo.rotateX(Math.PI / 2);
const boom = new THREE.Mesh(bGeo, pMat); boom.position.set(0, 0.28, 3.62); boom.castShadow = true; addInk(boom, 1.035); root.add(boom);
const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.9, 5), sMat); ant.rotation.x = -0.35; ant.position.set(0, 1.32, 2.2); root.add(ant);
const ws = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.64, 1.24), gMat); ws.position.set(0, 0.62, -1.08); ws.rotation.x = 0.48; root.add(ws);
const sw = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.46, 1.85), gMat); sw.position.set(0, 0.46, -0.05); root.add(sw);
const span = af.engines === 2 ? 12.8 : 10.8;
const wing = new THREE.Mesh(makeWingGeo(span - 1.8), pMat); wing.position.set(0, 0.94, -0.15); wing.castShadow = true; addInk(wing, 1.022); root.add(wing);
const tGeo = new THREE.BoxGeometry(1.15, 0.24, 1.72);
const lT = new THREE.Mesh(tGeo, aMat); lT.position.set(-span * 0.5 + 0.52, 1.02, -0.15); addInk(lT, 1.04);
const rT = lT.clone(); rT.position.x = span * 0.5 - 0.52; root.add(lT, rT);
const fGeo = new THREE.BoxGeometry(2.9, 0.1, 0.52);
const leftFlap = new THREE.Mesh(fGeo, aMat); leftFlap.position.set(-2.35, 0.92, 0.92);
const rightFlap = new THREE.Mesh(fGeo, aMat); rightFlap.position.set(2.35, 0.92, 0.92); root.add(leftFlap, rightFlap);
for (const s of [-1, 1]) {
const st = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.8, 6), sMat);
st.position.set(s * 1.95, 0.18, -0.18); st.rotation.z = -s * 0.92; root.add(st);
}
const hs = new THREE.Mesh(makeWingGeo(4.3), pMat); hs.position.set(0, 0.42, 5.25); hs.scale.set(1, 0.65, 0.55); addInk(hs, 1.04); root.add(hs);
const fn = new THREE.Shape(); fn.moveTo(0, 0); fn.lineTo(1.75, 0); fn.lineTo(1.1, 2.15); fn.lineTo(-0.35, 2.15); fn.closePath();
const fnG = new THREE.ExtrudeGeometry(fn, { depth: 0.18, bevelEnabled: false }); fnG.rotateY(-Math.PI / 2); fnG.translate(0.09, 0.42, 4.35);
const vFin = new THREE.Mesh(fnG, aMat); vFin.castShadow = true; addInk(vFin, 1.036); root.add(vFin);
const vCap = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 1.45), sMat); vCap.position.set(0, 2.52, 4.72); root.add(vCap);
const propGroups = [];
const ePos = af.engines === 2 ? [[-2.55, 0.72, -1.65], [2.55, 0.72, -1.65]] : [[0, -0.04, -3.14]];
for (const [ex, ey, ez] of ePos) {
if (af.engines === 2) { const nac = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.46, 1.9, 10), aMat); nac.rotation.x = Math.PI / 2; nac.position.set(ex, ey, ez + 0.85); addInk(nac, 1.045); root.add(nac); }
const pg = new THREE.Group(); pg.position.set(ex, ey, ez);
const sp = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.62, 12), sMat); sp.rotation.x = -Math.PI / 2; pg.add(sp);
const b1 = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.15, 0.045), tMat), b2 = b1.clone(); b2.rotation.z = Math.PI / 2; pg.add(b1, b2);
pg.add(new THREE.Mesh(new THREE.CircleGeometry(1.22, 24), new THREE.MeshBasicMaterial({ color: 0xe6edf5, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false })));
root.add(pg); propGroups.push(pg);
}
const gearGroup = new THREE.Group();
for (const s of [-1, 1]) {
const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 1.5, 6), mMat);
leg.position.set(s * 0.94, -0.82, -0.5); leg.rotation.z = s * 0.38; leg.castShadow = true; gearGroup.add(leg);
if (af.hasSkis) {
const sk = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.1, 2.5), aMat); sk.position.set(s * 1.26, -1.48, -0.6); sk.castShadow = true; addInk(sk, 1.06); gearGroup.add(sk);
} else {
const w = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.4, 14), tMat); w.rotation.z = Math.PI / 2; w.position.set(s * 1.26, -1.42, -0.5); w.castShadow = true; addInk(w, 1.05);
const hb = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.44, 10), mMat); hb.rotation.z = Math.PI / 2; hb.position.copy(w.position); gearGroup.add(w, hb);
}
}
const tw = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.14, 10), tMat); tw.rotation.z = Math.PI / 2; tw.position.set(0, -0.22, 5.25); gearGroup.add(tw); root.add(gearGroup);
const nL = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff3b2f })); nL.position.set(-span * 0.5, 1.04, -0.35);
const nR = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), new THREE.MeshBasicMaterial({ color: 0x34e06f })); nR.position.set(span * 0.5, 1.04, -0.35);
const gL = new THREE.Mesh(new THREE.SphereGeometry(0.38, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff453a, transparent: true, opacity: 0.34 })); gL.position.copy(nL.position);
const gR = new THREE.Mesh(new THREE.SphereGeometry(0.38, 8, 8), new THREE.MeshBasicMaterial({ color: 0x34e06f, transparent: true, opacity: 0.34 })); gR.position.copy(nR.position);
const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffaa2b })); beacon.position.set(0, 2.74, 4.72);
root.add(nL, nR, gL, gR, beacon);
return { group: root, propGroups, leftFlap, rightFlap, gearGroup, beacon };
}
