import * as THREE from 'three';
const N = 22;
function mkMesh(color, opacity) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((N - 1) * 6 * 3), 3));
  return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false }));
}
function fillRibbon(mesh, pts, w0, w1, yOff = 0) {
  const a = mesh.geometry.attributes.position.array;
  let k = 0;
  for (let i = 0; i < N - 1; i++) {
    const p0 = pts[Math.min(i, pts.length - 1)], p1 = pts[Math.min(i + 1, pts.length - 1)];
    if (!p0 || !p1) continue;
    const t0 = i / (N - 1), t1 = (i + 1) / (N - 1);
    const hw0 = (w0 + (w1 - w0) * t0) * 0.5, hw1 = (w0 + (w1 - w0) * t1) * 0.5;
    const x0 = p0.x, y0 = p0.y + yOff, z0 = p0.z, x1 = p1.x, y1 = p1.y + yOff, z1 = p1.z;
    a[k++] = x0 - hw0; a[k++] = y0; a[k++] = z0;
    a[k++] = x0 + hw0; a[k++] = y0; a[k++] = z0;
    a[k++] = x1 - hw1; a[k++] = y1; a[k++] = z1;
    a[k++] = x0 + hw0; a[k++] = y0; a[k++] = z0;
    a[k++] = x1 + hw1; a[k++] = y1; a[k++] = z1;
    a[k++] = x1 - hw1; a[k++] = y1; a[k++] = z1;
  }
  mesh.geometry.attributes.position.needsUpdate = true;
}
export function createWingtipTrails() {
  const group = new THREE.Group();
  const lC = mkMesh(0xfff7e6, 0.66), rC = mkMesh(0xfff7e6, 0.66);
  const lG = mkMesh(0xf6c782, 0.34), rG = mkMesh(0xf6c782, 0.34);
  group.add(lG, rG, lC, rC);
  return { group, lC, rC, lG, rG, ptsL: [], ptsR: [] };
}
export function updateWingtipTrails(tr, fl, af, dt, visible, instant = false) {
  tr.group.visible = visible;
  if (!visible) return;
  const span = (af.engines === 2 ? 12.8 : 10.8) * 0.5;
  const cR = Math.cos(fl.rollRad), sR = Math.sin(fl.rollRad), cY = Math.cos(fl.visualYaw), sY = Math.sin(fl.visualYaw);
  const tip = s => ({ x: fl.x + s * span * cR * cY, y: fl.y + 1.02 + s * span * sR, z: fl.z - s * span * cR * sY });
  const tL = tip(-1), tR = tip(1);
  if (instant || !tr.ptsL.length) {
    tr.ptsL = []; tr.ptsR = [];
    const fx = -Math.sin(fl.visualYaw), fz = -Math.cos(fl.visualYaw);
    for (let i = 0; i < N; i++) {
      const d = i * 1.9, dr = i * i * 0.014;
      tr.ptsL.push({ x: tL.x - fx * d + dr, y: tL.y - i * fl.pitchRad * 1.5, z: tL.z - fz * d });
      tr.ptsR.push({ x: tR.x - fx * d + dr, y: tR.y - i * fl.pitchRad * 1.5, z: tR.z - fz * d });
    }
  } else {
    tr.ptsL.unshift(tL); tr.ptsR.unshift(tR);
    if (tr.ptsL.length > N) { tr.ptsL.pop(); tr.ptsR.pop(); }
    for (let i = 1; i < tr.ptsL.length; i++) { const dx = fl.crosswindKt * dt * 0.08; tr.ptsL[i].x -= dx; tr.ptsR[i].x -= dx; }
  }
  fillRibbon(tr.lC, tr.ptsL, 0.34, 0.05); fillRibbon(tr.rC, tr.ptsR, 0.34, 0.05);
  fillRibbon(tr.lG, tr.ptsL, 0.72, 0.14, -0.02); fillRibbon(tr.rG, tr.ptsR, 0.72, 0.14, -0.02);
}