import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createServer} from 'vite';

const server=await createServer({server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true},appType:'custom'});
try{
  const {Battle}=await server.ssrLoadModule('/src/battle.ts');
  const {abilities,roster,upgradedRifle}=await server.ssrLoadModule('/src/hero-skills.ts');
  const {campaignFx}=await server.ssrLoadModule('/src/campaign-fx.ts');
  const {attackFx,attacks,skillClip,transformed}=await server.ssrLoadModule('/src/hero-vfx.ts');
  const {rosterActor}=await server.ssrLoadModule('/src/roster-model.ts');
  const {atlas}=await server.ssrLoadModule('/src/pixel-atlas.ts');
  const cells=[];
  for(const [clip,[first,count]] of Object.entries(atlas)){
    for(let i=first;i<first+count;i++)cells[i]=clip;
  }

  function fixture(id,level=20){
    const b=new Battle([id,id==='Hpal'?'Hamg':'Hpal']);
    b.game.advance(35);b.step(0,0,false);
    b.game.dual.levelEvent(level);b.hero.increase(1000);
    b.castle.cd=999;
    b.guards.forEach(t=>t.cd=999);
    const foes=b.visible().filter(u=>!u.structure&&!u.ally);
    for(const [i,u] of foes.entries()){
      u.x=i*.3;u.z=-1;u.hp=u.max=100000;u.mana=1000;u.cd=999;
    }
    b.casts.length=b.effects.length=0;
    return {b,target:foes[0]};
  }

  // Inspect the real draw buffers. Browser QA covers texture decoding and shaders.
  function exercise(b,label,run,socket){
    const scene=new THREE.Scene(),muzzle=socket??new THREE.Object3D();
    const fx=campaignFx(scene);
    const mesh=scene.getObjectByName('Hero • PixelFX');
    assert(mesh?.geometry.isInstancedBufferGeometry,label);
    const geometry=mesh.geometry;
    const {originSize,frameData}=geometry.attributes;
    function frame(time){
      if(!socket)muzzle.position.set(b.player.x,1.2,b.player.z-.3);
      fx.update(b,muzzle,time);
      // Match campaign-main: event queues are consumed once, across all substeps.
      b.summonCasts.length=b.casts.length=b.effects.length=0;
      const count=geometry.instanceCount;
      assert(Number.isInteger(count)&&count>=0&&count<=Math.min(originSize.count,frameData.count),label);
      for(const child of scene.children){
        if(!child.isInstancedMesh)continue;
        assert(child.count>=0&&child.count<=child.instanceMatrix.count,label+' geometry overflow');
        for(const attr of [child.instanceMatrix,child.instanceColor]){
          assert(attr.array.subarray(0,child.count*attr.itemSize).every(Number.isFinite),label+' invalid geometry');
        }
      }
      const clips=new Set();
      for(let i=0;i<count;i++){
        for(const attr of [originSize,frameData]){
          const first=i*attr.itemSize;
          assert(attr.array.subarray(first,first+attr.itemSize).every(Number.isFinite),label);
        }
        const cell=frameData.getX(i);
        assert(cells[cell],label+' invalid cell '+cell);
        if(mesh.visible&&frameData.getY(i)>0&&originSize.getW(i)>0)clips.add(cells[cell]);
      }
      return clips;
    }
    try{run(frame,geometry);}
    finally{fx.dispose();}
    assert.equal(scene.children.length,0,label+' leaked objects');
  }

  function expectClip(b,label,clip,expires=false){
    assert(atlas[clip],label+' missing clip');
    exercise(b,label,frame=>{
      const seen=new Set();
      for(const t of [0,.06,.15,.29,.48,.75]){
        for(const c of frame(t))seen.add(c);
      }
      assert(seen.has(clip),label+' expected '+clip+', saw '+[...seen].join(', '));
      if(expires)assert.equal(frame(3).size,0,label+' stale attack');
    });
  }

  for(const id of roster){
    const {b,target}=fixture(id);
    assert(b.strike(target),id);
    const hit=b.effects.find(hit=>hit.basic);
    assert.equal(hit?.caster,id);
    assert.deepEqual(hit.basic.from,{x:b.player.x,z:b.player.z});
    expectClip(b,id,attacks[id].clip,true);
  }
  console.log('PASS',roster.length,'hero attack clips and expiry');

  for(const id of roster){
    const clip=attacks[id].release;
    if(!clip)continue;
    const {b,target}=fixture(id),actor=rosterActor(id);
    try{
      const pose={x:2,z:-3,hp:1,yaw:.91,moving:true,attack:1,hurt:0};
      actor.pose(pose,0,id);
      const expected=actor.muzzle.getWorldPosition(new THREE.Vector3());
      assert(b.strike(target),id);
      exercise(b,id,(frame,geometry)=>{
        for(const t of [0,.07]){
          if(t)actor.pose({...pose,x:-3,yaw:-1.8},t,id);
          assert(frame(t).has(clip),id+' missing release');
          const {originSize,frameData}=geometry.attributes;
          const i=Array.from({length:geometry.instanceCount},(_,i)=>i).find(i=>cells[frameData.getX(i)]===clip);
          assert(i!==undefined&&new THREE.Vector3().fromBufferAttribute(originSize,i).distanceTo(expected)<.0001,id+' detached release');
          const aim=new THREE.Vector3().fromBufferAttribute(geometry.attributes.shotDirection,i);
          if(clip==='muzzle'){
            assert(aim.add(expected).distanceTo(new THREE.Vector3(target.x,1.16,target.z))<.0001,id+' flash direction');
          }else assert.equal(aim.lengthSq(),0,id+' stale flash direction');
        }
      },actor.muzzle);
    }finally{actor.dispose()}
  }
  console.log('PASS ranged releases stay at the firing socket after a turn');

  for(const [id,slot] of [['Nbst',5],['O00B',3],['Nklj',2],['Edem',4],['Hmkg',3]]){
    const {b,target}=fixture(id);
    if(slot<5)b.hero.learn(slot);
    b.cast(slot);
    const form=b.hero.form.code;
    assert.equal(attackFx(id,form).path,['Nklj','Edem'].includes(id)?'bolt':'slash',id+' transformed trail');
    assert.equal(attackFx(id).path,'slash',id+' normal trail');
    b.casts.length=0;
    assert(b.strike(target),id);
    assert.equal(b.effects[0].basic.form,form);
    assert(b.game.swap());
    expectClip(b,id+' '+form,transformed[form].clip);
  }
  console.log('PASS transformed attacks retain their original form across a swap');

  const active=new Set(),passive=new Set();
  function checkSlot(id,slot,skill,level){
    const rankUp=skill.passive&&slot===5;
    const {b}=fixture(id,rankUp?19:level);
    const label=id+' '+skill.code;
    assert.equal(b.hero.skills[slot].code,skill.code,label);
    assert(atlas[skillClip[skill.code]],label+' missing atlas entry');
    if(skill.passive){
      passive.add(skill.code);
      if(!b.hero.rank(slot))exercise(b,label,frame=>{
        frame(0);
        assert(rankUp?b.game.dual.levelEvent(20):b.hero.learn(slot),label);
        assert(frame(.1).has(skillClip[skill.code]),label+' missing learn effect');
      });
      b.cast(slot);
      assert.equal(b.casts.length,0,label+' passive cast');
      return;
    }
    active.add(skill.code);
    if(!b.hero.rank(slot))assert(b.hero.learn(slot),label);
    b.cast(slot);
    assert.equal(b.casts[0]?.skill.code,skill.code,label);
    expectClip(b,label,skillClip[skill.code]);
  }
  for(const id of roster){
    abilities[id].forEach((s,i)=>checkSlot(id,i,s,id==='H008'&&i<5?19:20));
  }
  upgradedRifle.slice(0,5).forEach((s,i)=>checkSlot('H008',i,s,20));
  console.log('PASS',active.size,'active skill clips and',passive.size,'passive rank effects, including Rifleman upgrades');

  for(const [id,slot] of [['Obla',0],['Oshd',2]]){
    const {b,target}=fixture(id),skill=b.hero.skills[slot];
    b.hero.learn(slot);
    if(!skill.passive)b.cast(slot);
    b.casts.length=0;
    assert(b.strike(target));
    assert.equal(b.effects[0].basic.proc,skill.code);
    expectClip(b,id+' '+skill.code,skillClip[skill.code]);
  }
  console.log('PASS Wind Walk and mana burn on hit');

  const walker=fixture('Obla').b;
  walker.hero.learn(0);walker.cast(0);
  exercise(walker,'moving buffs',(frame,geometry)=>{
    frame(0);
    const {originSize,frameData}=geometry.attributes;
    const trace=()=>[...originSize.array.slice(0,geometry.instanceCount*4),...frameData.array.slice(0,geometry.instanceCount*4)];
    assert(frame(1).has('soul'));
    const snapshot=trace();
    frame(1);assert.deepEqual(trace(),snapshot);
    frame(1.12);assert.notDeepEqual(trace(),snapshot);
    walker.player.x+=11;walker.player.z-=6;
    frame(1.12);
    for(let i=0;i<geometry.instanceCount;i++){
      assert(Math.hypot(originSize.getX(i)-walker.player.x,originSize.getZ(i)-walker.player.z)<1.2);
    }
    walker.game.armor=walker.game.invulnerable=walker.game.antiMagic=100;
    const stacked=frame(2);
    assert(stacked.has('charge')&&stacked.has('shield')&&stacked.has('soul'));
    assert(geometry.instanceCount<=6);
    assert(walker.game.swap());
    const reserve=frame(2.1);
    assert(!reserve.has('soul')&&reserve.has('shield'));
    walker.hero.alive=false;assert.equal(frame(2.2).size,0);
    walker.hero.alive=true;
    walker.game.armor=walker.game.invulnerable=walker.game.antiMagic=0;
    assert.equal(frame(2.3).size,0);
  });
  console.log('PASS attached buff motion, stacked potions, swap, death and expiry');

  for(const [id,slot,continues] of [['Obla',3,false],['Hjai',2,false],['Hamg',0,true]]){
    const {b}=fixture(id),code=b.hero.skills[slot].code;
    b.hero.learn(slot);b.cast(slot);
    exercise(b,code,frame=>{
      frame(0);
      assert(b.game.swap());
      let delayedHit=false;
      for(let tick=1;tick<=45;tick++){
        b.step(0,0,false);
        const hit=b.effects.some(e=>e.caster===id&&e.skill?.code===code);
        const seen=frame(tick/30);
        if(hit){
          delayedHit=true;
          assert(seen.has(skillClip[code]),code+' delayed hit lost its clip');
        }
        if(!continues&&tick===45)assert(!seen.has(skillClip[code]),code+' attached to reserve');
      }
      assert.equal(delayedHit,continues,code);
    });
  }
  console.log('PASS channel cancellation and ground damage after swapping heroes');

  // Stress the pools with concurrent pulses and repeated hit batches, well
  // above the number of spells the two active heroes can launch at once.
  const crowded=fixture('Hamg').b;
  const areas=[];
  for(const id of roster){
    for(const [i,s] of abilities[id].entries()){
      if(s.kind!=='storm')continue;
      const {b}=fixture(id);
      if(i<5)b.hero.learn(i);
      b.cast(i);
      const p=b.areas.find(a=>a.skill?.code===s.code);
      assert(p,s.code);
      areas.push({...p,follow:false,point:{x:0,z:-5}});
    }
  }
  assert.equal(new Set(areas.map(p=>p.skill.code)).size,21);
  const sample=fixture('H008');
  assert(sample.b.strike(sample.target));
  const hit=sample.b.effects.find(e=>e.basic);
  exercise(crowded,'overlap',(frame,geometry)=>{
    crowded.areas.push(...areas);
    for(let i=0;i<areas.length;i++){
      crowded.areas.unshift(crowded.areas.pop());
      for(let j=0;j<100;j++)crowded.effects.push({...hit,x:j*.1});
      assert(frame(i/30).has(attacks.H008.clip));
      assert(geometry.instanceCount<=128);
    }
    crowded.areas.length=0;
    assert.equal(frame(4).size,0);
  });
  console.log('PASS overlapping fields from 21 storm codes with 100 strikes per frame');

  const mirror=fixture('Obla');
  mirror.b.hero.learn(2);mirror.b.cast(2);
  const spawn=mirror.b.casts[0].recipients;
  assert(spawn.length>0);
  exercise(mirror.b,'Mirror Image',(frame,geometry)=>{
    frame(0);
    const attr=geometry.getAttribute('originSize');
    for(const point of spawn){
      assert(Array.from({length:geometry.instanceCount},(_,i)=>i)
        .some(i=>Math.abs(attr.getX(i)-point.x)<.001&&Math.abs(attr.getZ(i)-point.z)<.001));
    }
    mirror.b.effects.push({...hit,basic:undefined,caster:'Obla',attacker:mirror.target});
    assert(!frame(1).has(attacks.Obla.clip),'clone used hero attack origin');
  });
  console.log('PASS exact summon positions and clone vs hero attack origin');

  const escort=fixture('Nbst').b;
  const from={x:4,z:-7},to={x:8,z:-12};
  escort.summonCasts.push({code:'A00D',from,to});
  assert(escort.game.swap());
  exercise(escort,'summon effects',(frame,geometry)=>{
    const pos=geometry.getAttribute('originSize');
    assert(frame(0).has('blink'));
    assert.deepEqual([pos.getX(0),pos.getZ(0)],[from.x,from.z]);
    assert(frame(.32).has('blink'));
    assert.deepEqual([pos.getX(0),pos.getZ(0)],[to.x,to.z]);
    assert.equal(frame(.8).size,0);
    escort.summonCasts.push({code:'Apxf',from,to});
    assert(!frame(1).has('fire'));
    assert(frame(1.2).has('fire'));
    assert.deepEqual([pos.getX(0),pos.getZ(0)],[to.x,to.z]);
    for(let i=0;i<100;i++)escort.summonCasts.push({code:'ACbh',from,to});
    assert(frame(2).has('stun'));
    assert(geometry.instanceCount<=16);
    assert.equal(frame(3).size,0);
  });
  console.log('PASS autonomous summon effects retain origin after swap, impact timing and capacity');

  const {b,target}=fixture('Hpal');
  assert(b.strike(target));
  exercise(b,'pause and travel',(frame,geometry)=>{
    const data=geometry.getAttribute('frameData');
    const snapshot=()=>data.array.slice(0,geometry.instanceCount*data.itemSize);
    frame(0);
    assert(frame(.12).has(attacks.Hpal.clip));
    const paused=snapshot();
    frame(.12);assert.deepEqual(snapshot(),paused);
    frame(.19);assert.notDeepEqual(snapshot(),paused);
    b.game.way(true);b.game.travel(1);b.step(0,0,false);
    assert.equal(frame(.23).size,0,'stale attack after travel');
  });
  console.log('PASS paused frame stability, animation progress and room cleanup');
}finally{
  await server.close();
}
