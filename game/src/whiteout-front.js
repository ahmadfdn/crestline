import * as THREE from 'three';
import { mulberry32 } from './math.js';
import { createCloudTexture } from './textures.js';
export function buildWhiteoutWall(sector) {
const group = new THREE.Group(), tex = createCloudTexture();
const rng = mulberry32(sector.id === 'sera' ? 501 : sector.id === 'chomo' ? 611 : 301);
const core = new THREE.SpriteMaterial({ map: tex, color: sector.stormTint, transparent: true, opacity: 0.9, depthWrite: false });
const anvil = new THREE.SpriteMaterial({ map: tex, color: sector.stormGlow, transparent: true, opacity: 0.66, depthWrite: false });
const mist = new THREE.SpriteMaterial({ map: tex, color: '#e6eff8', transparent: true, opacity: 0.52, depthWrite: false });
for (let i = 0; i < 42; i++) {
const tier = i % 3, sprite = new THREE.Sprite(tier === 0 ? core : tier === 1 ? anvil : mist);
const x = sector.id === 'sera' ? 140 + rng() * 680 : 220 + rng() * 680;
const y = tier === 2 ? 120 + rng() * 90 : tier === 1 ? 310 + rng() * 190 : 185 + rng() * 185;
const z = -920 + rng() * 260, scale = tier === 1 ? 330 + rng() * 250 : 250 + rng() * 200;
sprite.position.set(x, y, z); sprite.scale.set(scale * 1.48, scale * 0.92, 1); group.add(sprite);
}
return group;
}
export function updateWhiteoutWall(wall, stormRatio, time) {
if (!wall) return;
wall.position.z = stormRatio * 270;
wall.position.x = -stormRatio * 75 + Math.sin(time * 0.2) * 14;
wall.scale.y = 0.88 + stormRatio * 0.32;
}