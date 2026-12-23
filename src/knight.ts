import * as T from 'three';
import {paladin} from '../demo-paladin/paladin.js';
import type {CombatPose} from './roster-model.js';
import {heroFinish} from './hero-surface.js';

// The draft shows 27 small figures. Collapse the knight's bind pose into
// one vertex-coloured mesh; reserve the live skeleton for podiums and combat.
export function knightStatue(){
  const model=paladin({compact:true});
  const position:number[]=[],normal:number[]=[],color:number[]=[],finish:number[]=[];
  const v=new T.Vector3();
  model.root.updateMatrixWorld(true);
  model.root.traverse(o=>{
    if(!(o instanceof T.Mesh))return;
    const geo=o.geometry as T.BufferGeometry,mat=o.material as T.MeshStandardMaterial;
    const p=geo.getAttribute('position'),n=geo.getAttribute('normal');
    const matrix=new T.Matrix3().getNormalMatrix(o.matrixWorld);
    for(let j=0;j<(geo.index?.count??p.count);j++){
      const i=geo.index?geo.index.getX(j):j;
      v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);
      position.push(v.x,v.y,v.z);
      v.fromBufferAttribute(n,i).applyNormalMatrix(matrix);
      normal.push(v.x,v.y,v.z);
      color.push(mat.color.r,mat.color.g,mat.color.b);
      finish.push(mat.metalness,mat.roughness,mat.emissive.b);
    }
  });
  model.dispose();
  const geometry=new T.BufferGeometry();
  for(const [key,array] of Object.entries({position,normal,color,finish}))
    geometry.setAttribute(key,new T.Float32BufferAttribute(array,3));
  const material=heroFinish(geometry);
  material.side=T.DoubleSide;
  const mesh=new T.Mesh(geometry,material);
  mesh.name='Hpal';
  return mesh;
}

export function knightActor(){
  const model=paladin({compact:typeof matchMedia==='undefined'||matchMedia('(pointer: coarse), (max-width: 960px)').matches});
  const node=model.root;
  const surfaces=new Set<T.MeshStandardMaterial>();
  node.name='Hpal';node.visible=false;
  node.traverse(o=>{
    if(o instanceof T.Mesh)surfaces.add(o.material);
  });
  const shadow=new T.CircleGeometry(.69,24).rotateX(-Math.PI/2);
  const alpha=new Float32Array(shadow.getAttribute('position').count*4).fill(1);
  for(let i=3;i<alpha.length;i+=4)alpha[i]=i===3?.78:0;
  shadow.setAttribute('color',new T.BufferAttribute(alpha,4));
  const shade=new T.Mesh(shadow,new T.MeshBasicMaterial({
    color:0x0a0610,transparent:true,depthWrite:false,vertexColors:true
  }));
  shade.position.y=.014;shade.scale.z=.8;node.add(shade);
  function pose(p:CombatPose,time:number,_id:string,_ally?:boolean){
    node.visible=p.hp>0;
    node.position.set(p.x,0,p.z);
    node.scale.setScalar(p.empowered?1.19:1);
    node.rotation.y=p.yaw+Math.PI;
    const cast=p.cast??0;
    model.pose(time,{moving:p.moving,attack:cast?0:p.attack,hurt:p.hurt,cast,windup:p.windup??0});
    for(const mat of surfaces){
      if(mat.metalness>.5)mat.emissive.setRGB(.58*p.hurt+.065*cast,.114*cast+.045*p.hurt,.17*cast);
      if(mat.transparent!==!!p.veiled){
        mat.transparent=!!p.veiled;
        mat.opacity=p.veiled?.36:1;
        mat.depthWrite=!p.veiled;
        mat.needsUpdate=true;
      }
    }
  }
  return {node,muzzle:model.muzzle,pose,dispose:model.dispose};
}
