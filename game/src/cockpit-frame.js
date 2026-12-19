import * as THREE from 'three';
import {getWindshieldFrostRatio} from './carb-icing.js';
import {mulberry32} from './math.js';
import {createCorrugatedTexture} from './textures.js';
export function buildCockpitFrame(){
const grp= new THREE.Group();
const darkMetal= new THREE.MeshStandardMaterial({color:0x1a212b,roughness:0.56,metalness:0.45});
const browMat= new THREE.MeshStandardMaterial({color:0x252d38,roughness:0.72,metalness:0.22});
const brassMat= new THREE.MeshStandardMaterial({color:0xc89b49,roughness:0.32,metalness:0.78});
const cowlMat= new THREE.MeshStandardMaterial({map:createCorrugatedTexture('#cf4422','#872410'),roughness:0.4,metalness:0.22});
const postGeo= new THREE.CylinderGeometry(0.028,0.032,1.18,8);
const lPost= new THREE.Mesh(postGeo,darkMetal);lPost.position.set(-0.56,0.07,-0.78);lPost.rotation.z=-0.14;
const rPost=lPost.clone();rPost.position.x=0.56;rPost.rotation.z=0.14;
const lDiag= new THREE.Mesh(new THREE.CylinderGeometry(0.016,0.016,0.44,6),darkMetal);
lDiag.position.set(-0.46,0.48,-0.78);lDiag.rotation.z=-0.82;
const rDiag=lDiag.clone();rDiag.position.x=0.46;rDiag.rotation.z=0.82;
const roof= new THREE.Mesh(new THREE.BoxGeometry(1.78,0.1,0.32),darkMetal);roof.position.set(0,0.58,-0.72);
const cPost= new THREE.Mesh(new THREE.CylinderGeometry(0.014,0.014,0.18,6),darkMetal);cPost.position.set(0,0.48,-0.74);
const compass= new THREE.Mesh(new THREE.CylinderGeometry(0.056,0.056,0.075,12),brassMat);compass.rotation.z=Math.PI / 2;compass.position.set(0,0.39,-0.74);
const glare= new THREE.Mesh(new THREE.BoxGeometry(2.25,0.14,0.72),browMat);glare.position.set(0,-0.42,-0.82);
const cowlGeo= new THREE.CylinderGeometry(0.26,0.42,1.38,12);cowlGeo.rotateX(Math.PI / 2);cowlGeo.scale(1.25,0.56,1);
const cowl= new THREE.Mesh(cowlGeo,cowlMat);cowl.position.set(0,-0.44,-1.52);cowl.rotation.x=0.04;
const strip= new THREE.Mesh(new THREE.BoxGeometry(0.11,0.025,1.24),darkMetal);strip.position.set(0,-0.22,-1.52);strip.rotation.x=0.04;
const propBlur= new THREE.Mesh(new THREE.CircleGeometry(0.68,24), new THREE.MeshBasicMaterial({color:0xe6eef6,transparent:true,opacity:0.14,side:THREE.DoubleSide,depthWrite:false}));
propBlur.position.set(0,-0.34,-2.28);
grp.add(lPost,rPost,lDiag,rDiag,roof,cPost,compass,glare,cowl,strip,propBlur);
return grp;
}
export function drawWindshieldFrost(canvas,icingPct){
if(!canvas) return;
const w=canvas.width,h=canvas.height;
const ctx=canvas.getContext('2d');
ctx.clearRect(0,0,w,h);
const ratio=getWindshieldFrostRatio(icingPct);
if(ratio<=0.02) return;
const edgeW=Math.round(92+ratio*150);
const drawCorner=(cx,cy,sx,sy)=>{
const g=ctx.createRadialGradient(cx,cy,8,cx,cy,edgeW*1.4);
g.addColorStop(0,`rgba(232,246,255,${(0.48 + ratio * 0.42).toFixed(2)})`);
g.addColorStop(0.55,`rgba(182,220,245,${(0.24 + ratio * 0.28).toFixed(2)})`);
g.addColorStop(1,'rgba(182,220,245,0)');
ctx.fillStyle=g;
ctx.fillRect(0,44,w,h-180);
const rng=mulberry32(Math.round(cx+cy));
ctx.strokeStyle=`rgba(244,251,255,${(0.36 + ratio * 0.44).toFixed(2)})`;
ctx.lineWidth=1.4;
for(let i=0;i<Math.round(14+ratio*22);i++){
const len=18+rng()*edgeW*0.85,a=rng()*Math.PI*0.5;
const px=cx+sx*Math.cos(a)*len,py=cy+sy*Math.sin(a)*len;
ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(px,py);
ctx.moveTo(px*0.6+cx*0.4,py*0.6+cy*0.4);ctx.lineTo(px-sx*(6+rng()*14),py-sy*(2+rng()*12));
ctx.stroke();
}
};
drawCorner(0,44,1,1);drawCorner(w,44,-1,1);drawCorner(0,h-138,1,-1);drawCorner(w,h-138,-1,-1);
}
