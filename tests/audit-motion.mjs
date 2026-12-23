// Exercise the actual combat rigs without WebGL. Distances are in world metres.
import {createServer} from 'vite';
import * as T from 'three';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {sequence} from '../demo-paladin/sequence.js';

const dir='artifacts/combat-audit/'+(process.argv[2]||'current');
await mkdir(dir,{recursive:true});
const server=await createServer({server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true},appType:'custom'});
try{
  const {rosterActor,rosterWeapon}=await server.ssrLoadModule('/src/roster-model.ts');
  const {roster,palette}=await server.ssrLoadModule('/src/hero-skills.ts');
  const {weaponTrail}=await server.ssrLoadModule('/src/weapon-trail.ts');
  const {attacks,transformed}=await server.ssrLoadModule('/src/hero-vfx.ts');
  const result=[];
  const round=x=>+x.toFixed(4);
  for(const compact of [false,true]){
    globalThis.matchMedia=()=>({matches:compact});
    for(const id of roster){
      const a=rosterActor(id),skin=a.node.children.find(c=>c.isSkinnedMesh);
      const {skeleton:rig,geometry}=skin;
      const {position,skinIndex,skinWeight}=geometry.attributes;
      const v=new T.Vector3(),last=new T.Vector3(),tip=new T.Vector3();
      const mounted=!!rig.getBoneByName('saddle');
      const soles=[];
      for(let i=0;i<position.count;i++){
        if(position.getY(i)>.24||skinWeight.getX(i)!==1)continue;
        const joint=skinIndex.getX(i),name=rig.bones[joint].name;
        if(id!=='N00W'&&!(mounted?/^hock/:id==='Ucrl'?/^shin/:/^boot/).test(name))continue;
        soles.push(i);
      }
      let minY=Infinity,maxY=-Infinity,travel=0,peak=0;
      for(let frame=0;frame<=402;frame++){
        const t=frame/60,p=sequence(t);
        a.pose(p,t,id);a.node.updateMatrixWorld(true);
        a.muzzle.getWorldPosition(tip);
        assert(tip.toArray().every(Number.isFinite)&&rig.bones.every(b=>b.matrixWorld.elements.every(Number.isFinite)),id);
        if(frame){
          const distance=tip.distanceTo(last);
          travel+=distance;peak=Math.max(peak,distance);
        }
        last.copy(tip);
        if(t>1&&t<2.45&&soles.length){
          let y=Infinity;
          for(const i of soles){
            v.fromBufferAttribute(position,i);
            skin.applyBoneTransform(i,v).applyMatrix4(skin.matrixWorld);
            y=Math.min(y,v.y);
          }
          minY=Math.min(minY,y);maxY=Math.max(maxY,y);
        }
      }
      const still={...sequence(0),yaw:0};
      a.pose({...still,hp:0},7,id);assert(!a.node.visible,id+' defeat');
      a.pose(still,7.1,id);assert(a.node.visible,id+' revive');
      assert(travel>.5,id+' frozen');
      const record={id,compact,weapon:rosterWeapon(id),path:attacks[id].path,travel:round(travel),peak:round(peak),
        floor:soles.length?[round(minY),round(maxY)]:null};
      if(id==='H008'||id==='H002'){
        const base=(id==='H008'?[-.023,.191,.134]:[-.113,.185,.225]);
        const axis=a.muzzle.position.clone().sub(new T.Vector3(...base).multiply(new T.Vector3(.82,.94,.88))).normalize();
        const errors=[];
        for(const height of [1.16,.65,2.25])for(const moving of [false,true])for(const yaw of [0,.8,-2.3]){
          const goal=new T.Vector3(-6*Math.sin(yaw),height,-6*Math.cos(yaw));
          a.pose({...still,yaw,moving,attack:1,aim:goal},7.2+errors.length*.08,id);
          a.node.updateMatrixWorld(true);
          const line=axis.clone().transformDirection(a.muzzle.parent.matrixWorld);
          errors.push(round(T.MathUtils.radToDeg(line.angleTo(goal.sub(a.muzzle.getWorldPosition(tip))))));
        }
        record.aimError=errors;
      }
      result.push(record);
      a.dispose();
    }
  }
  globalThis.matchMedia=()=>({matches:false});
  const scene=new T.Scene(),tip=new T.Object3D(),trail=weaponTrail(scene);
  const group=scene.children[0],ribbon=group.children[0];
  trail.update(0,tip,{x:0,z:-1},0,palette.Harf);
  trail.hide();trail.update(.05,tip,undefined,1,palette.Obla);
  const tone=ribbon.material.color.getHex()===palette.Obla;
  tip.position.x=10;
  trail.update(.08,tip,undefined,0,palette.Obla);
  assert(!group.visible,'teleport');
  trail.dispose();assert.equal(scene.children.length,0);
  const forms=Object.keys(transformed).map(code=>[code,transformed[code].path]);
  await writeFile(dir+'/motion.json',JSON.stringify({result,tone,forms},null,2));
  console.table(result.filter(r=>!r.compact).map(({id,peak,floor,aimError})=>({id,peak,floor:floor?.join(' / '),gun:aimError&&Math.max(...aimError)})));
  console.log({tone,forms});
  assert(tone,'charge inherited the previous weapon colour');
  assert.equal(result.length,54);
  for(const {id,floor,aimError} of result){
    assert(floor,id+' missing support geometry');
    if(id==='N00W')assert(floor[0]>.02,id+' floating veil');
    else assert(floor[0]>=-.005&&floor[1]<=.005,id+' stance '+floor);
    if(aimError)assert(Math.max(...aimError)<.1,id+' barrel direction');
  }
}finally{await server.close()}
