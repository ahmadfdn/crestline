import * as THREE from 'three';
import { mulberry32 } from './math.js';
import { createCloudTexture } from './textures.js';
export function buildWhiteoutWall(s) {
const grp = new THREE.Group(), tex = createCloudTexture();
const rng = mulberry32(s.id === 'sera' ? 501 : s.id === 'chomo' ? 611 : 301);
const core = new THREE.SpriteMaterial({ map: tex, color: s.stormTint, transparent: true, opacity: 0.88, depthWrite: false });
const anvil = new THREE.SpriteMaterial({ map: tex, color: s.stormGlow, transparent: true, opacity: 0.64, depthWrite: false });
const mist = new THREE.SpriteMaterial({ map: tex, color: '#f2e8df', transparent: true, opacity: 0.48, depthWrite: false });
for (let i = 0; i < 40; i++) {
const tier = i % 3;
const sp = new THREE.Sprite(tier === 0 ? core : tier === 1 ? anvil : mist);
const x = s.id === 'sera' ? 140 + rng() * 680 : 210 + rng() * 680;
const y = tier === 2 ? 120 + rng() * 90 : tier === 1 ? 310 + rng() * 190 : 180 + rng() * 180;
const z = -920 + rng() * 260, sc = tier === 1 ? 320 + rng() * 240 : 240 + rng() * 200;
sp.position.set(x, y, z); sp.scale.set(sc * 1.45, sc * 0.9, 1); grp.add(sp);
}
return grp;
}
export function updateWhiteoutWall(wall, sr, t) {
if (!wall) return;
wall.position.z = sr * 270;
wall.position.x = -sr * 70 + Math.sin(t * 0.2) * 14;
wall.scale.y = 0.88 + sr * 0.3;
}
