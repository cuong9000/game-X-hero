import * as T from 'three';
import {isMelee,unitsPerMetre} from './range.js';
import type {Battle} from './battle.js';

const capacity=384;
// A single instanced mesh handles the bolt, its tapering tail, debris and hail.
export function campaignFx(scene:T.Scene){
  const shards=new T.InstancedMesh(new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({blending:T.AdditiveBlending,transparent:true,depthWrite:false}),capacity);
  shards.frustumCulled=false;
  shards.instanceMatrix.setUsage(T.DynamicDrawUsage);
  scene.add(shards);
  const shape=new T.Object3D(),color=new T.Color(),end=new T.Vector3();
  const events=Array.from({length:32},()=>({
    at:-1,origin:new T.Vector3(),target:new T.Vector3(),spell:false,mage:false,impactOnly:false
  }));
  let cursor=0;
  function draw(x:number,y:number,z:number,w:number,h:number,length:number,tint:number,power:number,face?:T.Vector3){
    if(shards.count>=capacity)return;
    shape.position.set(x,y,z);
    if(face)shape.lookAt(face);else shape.rotation.set(0,0,x*.33);
    shape.scale.set(w,h,length);shape.updateMatrix();
    shards.setMatrixAt(shards.count,shape.matrix);
    shards.setColorAt(shards.count++,color.setHex(tint).multiplyScalar(power));
  }
  function update(b:Battle,muzzle:T.Object3D,time:number){
    shards.count=0;
    if(b.flash>0){
      muzzle.getWorldPosition(end);
      const f=b.flash/.55;
      for(let i=0;i<18;i++){
        const a=i*2.4+time*6,r=(1-f)*.96;
        draw(end.x+r*Math.cos(a),end.y+r*Math.sin(a),end.z+.22*Math.sin(i),.055*f,.19*f,.055*f,b.tint,2*f);
      }
      draw(end.x,end.y,end.z,.22*f,.36*f,.22*f,0xffffff,1);
    }
    for(const hit of b.effects){
      const e=events[cursor++%events.length]!;
      e.at=time;e.mage=b.hero.id==='Hamg';e.spell=hit.spell;
      // The castle is behind the camera. Only show its impact on the enemy.
      const type=hit.attacker?.row.weapTp1??b.weapon.type;
      e.impactOnly=hit.attacker===b.castle||(!hit.spell&&(isMelee({type})||type==='instant'));
      e.target.set(hit.x,1.16,hit.z);
      if(e.spell)e.origin.set(hit.x+.45,5.3,hit.z);
      else if(hit.attacker)e.origin.set(hit.attacker.x,1.16,hit.attacker.z);
      else muzzle.getWorldPosition(e.origin);
    }
    for(const e of events){
      const age=time-e.at;
      if(age>.55)continue;
      const {target:t,origin:o}=e;
      const ink=e.mage?0x4deaff:0xff9e23;
      if(age<.2&&!e.impactOnly){
        for(let i=0;i<6;i++){
          const f=Math.max(0,age*6-i*.06);
          if(f>=1)continue;
          end.lerpVectors(o,t,f);
          const w=.105-i*.015;
          draw(end.x,end.y+Math.sin(f*Math.PI)*.2,end.z,w,w,.41-i*.054,i===0?0xffffff:ink,1.4,t);
        }
      }
      if(age<.12)continue;
      const f=(age-.12)/.43;
      for(let i=0;i<9;i++){
        const k=i*2.4+e.at*3,r=(.2+i*.11)*Math.sqrt(f);
        const w=.074*(1-f);
        draw(t.x+Math.cos(k)*r,t.y+1.8*f-2*f*f+r*Math.sin(k),t.z+Math.sin(i)*r,w,w,w*3.8,i%3?ink:0xffffff,1.35-f,t);
      }
    }
    for(const p of b.areas){
      const r=p.area/unitsPerMetre;
      for(let i=0;i<20;i++){
        const a=i*2.4+time*.6;
        const d=r*(.94+.05*Math.sin(i+time));
        draw(p.point.x+d*Math.cos(a),.09,p.point.z+d*Math.sin(a),.06,.13,.06,p.hostile?0xff3314:0x79dcff,.87);
        const f=(time*1.6+i*.47)%1;
        draw(p.point.x+r*(i%5-2)/3,5*(1-f),p.point.z+r*Math.cos(i*5)*.76,.03,.31,.03,p.hostile?0xff5716:0x91ceff,1);
      }
    }
    shards.visible=shards.count>0;
    shards.instanceMatrix.needsUpdate=true;
    if(shards.instanceColor)shards.instanceColor.needsUpdate=true;
  }
  return {update,dispose(){shards.removeFromParent();shards.dispose();shards.geometry.dispose();shards.material.dispose();}};
}
