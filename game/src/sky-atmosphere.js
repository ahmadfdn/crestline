import * as THREE from 'three';
import {mulberry32} from './math.js';
export function buildSkyDome(sector){
const mat= new THREE.ShaderMaterial({
side:THREE.BackSide,
depthWrite:false,
uniforms:{
cZenith:{value: new THREE.Color(sector.skyZenith)},
cMid:{value: new THREE.Color(sector.skyMid)},
cHorizon:{value: new THREE.Color(sector.skyHorizon)},
sunDir:{value: new THREE.Vector3(...sector.sunPos).normalize()},
sunColor:{value: new THREE.Color(sector.sunColor)},
},
vertexShader:'varying vec3 vW;void main(){vW=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
fragmentShader:'uniform vec3 cZenith,cMid,cHorizon,sunDir,sunColor;varying vec3 vW;void main(){float h=clamp(vW.y,0.0,1.0);vec3 col=mix(cHorizon,cMid,smoothstep(0.0,0.32,h));col=mix(col,cZenith,smoothstep(0.24,0.85,h));float sd=max(dot(normalize(vW),sunDir),0.0);col+=sunColor*pow(sd,8.0)*0.48+sunColor*smoothstep(0.996,0.999,sd)*1.25;gl_FragColor=vec4(col,1.0);}',
});
return new THREE.Mesh(new THREE.SphereGeometry(2950,32,20),mat);
}
export function buildDistantPeaksRing(sector){
const grp= new THREE.Group();
const rng=mulberry32(sector.id==='sera'?771:619);
const col= new THREE.Color(sector.rockTint).lerp(new THREE.Color(sector.skyHorizon),0.38);
const mat= new THREE.MeshBasicMaterial({color:col,fog:true});
for(let i=0;i<28;i++){
const a=(i / 28)*Math.PI*2;
const rad=1880+rng()*320;
const h=380+rng()*480;
const cone= new THREE.Mesh(new THREE.ConeGeometry(280+rng()*200,h,5),mat);
cone.position.set(Math.cos(a)*rad,h*0.38+30,Math.sin(a)*rad-350);
cone.rotation.y=rng()*Math.PI;
grp.add(cone);
}
return grp;
}
