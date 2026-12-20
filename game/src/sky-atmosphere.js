import * as THREE from 'three';
import { mulberry32 } from './math.js';
export function buildSkyDome(s) {
const mat = new THREE.ShaderMaterial({
side: THREE.BackSide, depthWrite: false,
uniforms: {
cZ: { value: new THREE.Color(s.skyZenith) },
cM: { value: new THREE.Color(s.skyMid) },
cH: { value: new THREE.Color(s.skyHorizon) },
sD: { value: new THREE.Vector3(...s.sunPos).normalize() },
sC: { value: new THREE.Color(s.sunColor) },
},
vertexShader: 'varying vec3 vW;void main(){vW=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
fragmentShader: 'uniform vec3 cZ,cM,cH,sD,sC;varying vec3 vW;void main(){float h=clamp(vW.y,0.0,1.0);vec3 col=mix(cH,cM,smoothstep(0.0,0.34,h));col=mix(col,cZ,smoothstep(0.24,0.88,h));float sd=max(dot(normalize(vW),sD),0.0);col+=sC*pow(sd,6.0)*0.56+sC*smoothstep(0.995,0.999,sd)*1.35;col+=cH*exp(-abs(vW.y-0.04)*9.0)*0.22;gl_FragColor=vec4(col,1.0);}',
});
return new THREE.Mesh(new THREE.SphereGeometry(2950, 32, 20), mat);
}
export function buildDistantPeaksRing(s) {
const grp = new THREE.Group(), rng = mulberry32(s.id === 'sera' ? 771 : s.id === 'chomo' ? 409 : 619);
const rockM = new THREE.MeshBasicMaterial({ color: new THREE.Color(s.rockTint).lerp(new THREE.Color(s.skyHorizon), 0.34), fog: true });
const snowM = new THREE.MeshBasicMaterial({ color: new THREE.Color(s.snowTint).lerp(new THREE.Color(s.skyHorizon), 0.25), fog: true });
for (let i = 0; i < 32; i++) {
const a = (i / 32) * Math.PI * 2, rad = 1860 + rng() * 340, h = 420 + rng() * 520, w = 260 + rng() * 220;
const pk = new THREE.Mesh(new THREE.ConeGeometry(w, h, 5), rockM);
pk.position.set(Math.cos(a) * rad, h * 0.36 + 24, Math.sin(a) * rad - 350); pk.rotation.y = rng() * Math.PI;
const cap = new THREE.Mesh(new THREE.ConeGeometry(w * 0.42, h * 0.42, 5), snowM);
cap.position.set(pk.position.x, pk.position.y + h * 0.3, pk.position.z); cap.rotation.y = pk.rotation.y;
grp.add(pk, cap);
}
return grp;
}
