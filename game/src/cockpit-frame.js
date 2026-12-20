import*as THREE from'three';
import{getWindshieldFrostRatio}from'./carb-icing.js';
import{mulberry32}from'./math.js';
import{createCorrugatedTexture}from'./textures.js';
const std=opts=>new THREE.MeshStandardMaterial(opts);
export function buildCockpitFrame(){
const group=new THREE.Group(),add=(geo,mat,x=0,y=0,z=0)=>{const mesh=new THREE.Mesh(geo,mat);mesh.position.set(x,y,z);group.add(mesh);return mesh;};
const darkMat=std({color:0x1b222c,roughness:.48,metalness:.56}),bodyMat=std({color:0x262f3b,roughness:.68,metalness:.28}),brassMat=std({color:0xc89b49,roughness:.3,metalness:.8});
const cowlMat=std({map:createCorrugatedTexture('#c94324','#7e2310'),roughness:.34,metalness:.28}),alumMat=std({color:0x8fa0b2,roughness:.26,metalness:.82});
const postGeo=new THREE.CylinderGeometry(.025,.03,1.18,10);
add(postGeo,darkMat,-.58,.07,-.78).rotation.z=-.14;add(postGeo,darkMat,.58,.07,-.78).rotation.z=.14;
add(new THREE.CylinderGeometry(.015,.015,.44,6),darkMat,-.48,.48,-.78).rotation.z=-.82;
add(new THREE.CylinderGeometry(.015,.015,.44,6),darkMat,.48,.48,-.78).rotation.z=.82;
add(new THREE.BoxGeometry(1.82,.1,.32),darkMat,0,.58,-.72);add(new THREE.CylinderGeometry(.013,.013,.18,6),darkMat,0,.48,-.74);
add(new THREE.CylinderGeometry(.056,.056,.075,12),brassMat,0,.39,-.74).rotation.z=Math.PI/2;
add(new THREE.BoxGeometry(2.3,.13,.72),bodyMat,0,-.42,-.82);
const cowlGeo=new THREE.CylinderGeometry(.24,.44,1.44,20);cowlGeo.rotateX(Math.PI/2);cowlGeo.scale(1.32,.52,1);
add(cowlGeo,cowlMat,0,-.47,-1.52).rotation.x=.05;
add(new THREE.CylinderGeometry(.032,.048,1.38,10),alumMat,0,-.265,-1.52).rotation.x=Math.PI/2+.05;
const bas=(c,op)=>new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:op,side:THREE.DoubleSide,depthWrite:false});
add(new THREE.CircleGeometry(.7,28),bas(0xe6eef6,.13),0,-.35,-2.32);
add(new THREE.RingGeometry(.46,.72,24,1,.35,1.9),bas(0xffe4a8,.26),0,-.35,-2.31);
add(new THREE.PlaneGeometry(1.4,.08),bas(0xdff0ff,.1),0,.48,-.74);
return group;
}
export function drawWindshieldFrost(canvas,icingPct){
if(!canvas)return;const w=canvas.width,h=canvas.height,ctx=canvas.getContext('2d');ctx.clearRect(0,0,w,h);
const ratio=getWindshieldFrostRatio(icingPct);if(ratio<=.02)return;const reach=Math.round(92+ratio*145);
const drawCorner=(cx,cy,sx,sy)=>{
const grad=ctx.createRadialGradient(cx,cy,8,cx,cy,reach*1.38);
grad.addColorStop(0,`rgba(232,246,255,${(.46+ratio*.42).toFixed(2)})`);grad.addColorStop(.55,`rgba(182,220,245,${(.22+ratio*.28).toFixed(2)})`);grad.addColorStop(1,'rgba(182,220,245,0)');
ctx.fillStyle=grad;ctx.fillRect(0,44,w,h-180);const rng=mulberry32(Math.round(cx+cy));
ctx.strokeStyle=`rgba(244,251,255,${(.36+ratio*.44).toFixed(2)})`;ctx.lineWidth=1.3;
for(let i=0;i<Math.round(14+ratio*20);i++){
const len=18+rng()*reach*.82,ang=rng()*Math.PI*.5,px=cx+sx*Math.cos(ang)*len,py=cy+sy*Math.sin(ang)*len;
ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(px,py);ctx.moveTo(px*.6+cx*.4,py*.6+cy*.4);ctx.lineTo(px-sx*(6+rng()*14),py-sy*(2+rng()*12));ctx.stroke();
}
};
drawCorner(0,44,1,1);drawCorner(w,44,-1,1);drawCorner(0,h-138,1,-1);drawCorner(w,h-138,-1,-1);
const sRng=mulberry32(71);ctx.strokeStyle='rgba(244,250,255,.46)';ctx.lineWidth=1.5;
for(let i=0;i<14;i++){const a=sRng()*Math.PI*2,r0=175+sRng()*190,r1=r0+38+sRng()*70,cx=w*.5,cy=h*.44;ctx.beginPath();ctx.moveTo(cx+Math.cos(a)*r0,cy+Math.sin(a)*r0*.68);ctx.lineTo(cx+Math.cos(a)*r1,cy+Math.sin(a)*r1*.68);ctx.stroke();}
}