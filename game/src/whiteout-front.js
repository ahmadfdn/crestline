import * as THREE from 'three';
import {mulberry32} from './math.js';
import {createCloudTexture} from './textures.js';
export function buildWhiteoutWall(sector){
const grp= new THREE.Group();
const tex=createCloudTexture();
const rng=mulberry32(sector.id==='sera'?501:301);
const coreMat= new THREE.SpriteMaterial({map:tex,color:sector.stormTint,transparent:true,opacity:0.9,depthWrite:false});
const anvilMat= new THREE.SpriteMaterial({map:tex,color:sector.stormGlow,transparent:true,opacity:0.68,depthWrite:false});
const skirtMat= new THREE.SpriteMaterial({map:tex,color:'#dfe8f5',transparent:true,opacity:0.56,depthWrite:false});
for(let i=0;i<42;i++){
const x=sector.id==='sera'?-460+rng()*920:120+rng()*720;
const tier=i % 3;
const sp= new THREE.Sprite(tier===0?coreMat:tier===1?anvilMat:skirtMat);
const y=tier===2?120+rng()*95:tier===1?300+rng()*190:185+rng()*190;
const z=-900+rng()*240;
const sc=tier===1?340+rng()*260:250+rng()*210;
sp.position.set(x,y,z);
sp.scale.set(sc*1.5,sc*0.95,1);
grp.add(sp);
}
return grp;
}
export function updateWhiteoutWall(wall,stormRatio,time){
if(!wall) return;
wall.position.z=stormRatio*290;
wall.position.x=-stormRatio*105+Math.sin(time*0.2)*14;
wall.scale.y=0.85+stormRatio*0.35;
}
