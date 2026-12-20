import*as THREE from'three';
import{mulberry32}from'./math.js';
export function buildSkyDome(sector){
const mat=new THREE.ShaderMaterial({
side:THREE.BackSide,depthWrite:false,
uniforms:{cZ:{value:new THREE.Color(sector.skyZenith)},cM:{value:new THREE.Color(sector.skyMid)},cH:{value:new THREE.Color(sector.skyHorizon)},sD:{value:new THREE.Vector3(...sector.sunPos).normalize()},sC:{value:new THREE.Color(sector.sunColor)}},
vertexShader:'varying vec3 vW;void main(){vW=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
fragmentShader:'uniform vec3 cZ,cM,cH,sD,sC;varying vec3 vW;void main(){float h=clamp(vW.y,0.0,1.0);vec3 col=mix(cH,cM,smoothstep(0.0,0.34,h));col=mix(col,cZ,smoothstep(0.24,0.88,h));float sd=max(dot(normalize(vW),sD),0.0);col+=sC*pow(sd,6.0)*0.56+sC*smoothstep(0.995,0.999,sd)*1.35;col+=cH*exp(-abs(vW.y-0.04)*9.0)*0.22;gl_FragColor=vec4(col,1.0);}',
});
return new THREE.Mesh(new THREE.SphereGeometry(2950,32,20),mat);
}
export function buildDistantPeaksRing(sector){
const group=new THREE.Group(),rng=mulberry32(sector.id==='sera'?771:sector.id==='chomo'?409:619);
const rockMat=new THREE.MeshBasicMaterial({color:new THREE.Color(sector.rockTint).lerp(new THREE.Color(sector.skyHorizon),.34),fog:true});
const snowMat=new THREE.MeshBasicMaterial({color:new THREE.Color(sector.snowTint).lerp(new THREE.Color(sector.skyHorizon),.25),fog:true});
for(let i=0;i<32;i++){
const ang=i/32*Math.PI*2,rad=1860+rng()*340,ht=420+rng()*520,wd=260+rng()*220,rot=rng()*Math.PI;
const peak=new THREE.Mesh(new THREE.ConeGeometry(wd,ht,5),rockMat);peak.position.set(Math.cos(ang)*rad,ht*.36+24,Math.sin(ang)*rad-350);peak.rotation.y=rot;
const cap=new THREE.Mesh(new THREE.ConeGeometry(wd*.42,ht*.42,5),snowMat);cap.position.set(peak.position.x,peak.position.y+ht*.3,peak.position.z);cap.rotation.y=rot;group.add(peak,cap);
}
return group;
}