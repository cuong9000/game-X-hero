import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {createServer} from 'vite';

const server=await createServer({server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true},appType:'custom'});
try{
  const {frameBudget}=await server.ssrLoadModule('/src/frame-budget.ts');
  const budget=frameBudget();
  const frames=(n,ms)=>{for(let i=0;i<n;i++)budget.sample(ms)};
  frames(1,900);frames(90,16);
  assert.equal(budget.scale,1,'single stall');
  budget.reset();frames(20,50);budget.reset();frames(5,50);
  assert.equal(budget.simple,false,'ignore pause');
  frames(19,50);
  assert.equal(budget.scale,.88);
  assert.equal(budget.dynamicShadows,true);
  frames(24,50);
  assert.equal(budget.scale,.72);
  assert.equal(budget.dynamicShadows,false);
  frames(120,30);
  assert.equal(budget.scale,.72,'no oscillation at intermediate frame times');
  frames(375,16);
  assert.equal(budget.scale,.88);
  assert.equal(budget.dynamicShadows,true,'restore shadows before bloom');
  frames(375,16);
  assert.equal(budget.simple,false);assert.equal(budget.scale,1);
  frames(2,160);frames(1,16);frames(2,160);
  assert.equal(budget.scale,1,'isolated stalls');
  budget.reset();
  frames(3,160);
  assert.equal(budget.scale,.72,'three consecutive stalls');
  frames(750,16);
  assert.equal(budget.scale,1,'recover after severe stalls');
  console.log('PASS adaptive resolution, sustained load, pause and recovery');

  const {Battle}=await server.ssrLoadModule('/src/battle.ts');
  const {source}=await server.ssrLoadModule('/src/campaign-source.ts');
  const {names,spellbook}=await server.ssrLoadModule('/src/dual.ts');
  const {abilities,roster:ids,heroRows,upgradedRifle}=await server.ssrLoadModule('/src/hero-skills.ts');
  const {catalog,spells,upgrades}=await server.ssrLoadModule('/src/hero-catalog.ts');
  const {damage}=await server.ssrLoadModule('/src/combat-rules.ts');
  assert.deepEqual(ids,[...source.images,'H008']);
  const {rosterModel,rosterActor,legacyPaladin}=await server.ssrLoadModule('/src/roster-model.ts');
  const {heroIcon,heroFigure}=await server.ssrLoadModule('/src/hero-icon.ts');
  const {skillIcon,skillSummary}=await server.ssrLoadModule('/src/campaign-skill-icon.ts');
  for(const [id,skills] of Object.entries({...abilities,upgradedRifle})){
    const shapes=new Set();
    for(const [slot,skill] of skills.entries()){
      const icon=skillIcon(skill),summary=skillSummary(skill,slot);
      assert.doesNotMatch(icon+summary,/<(?:image|img)\b|\/siege\/|undefined|NaN/,skill.code);
      const shape=icon.match(/<path d="([^"]+)" fill-rule="evenodd"/)?.[1];
      assert(shape&&!shapes.has(shape),id+' '+skill.code);
      shapes.add(shape);
    }
  }
  console.log('PASS distinct inline vector icons per hero, including upgraded Rifleman');
  const portraits=new Set();
  const figures=new Set();
  const silhouettes=new Set();
  for(const id of ids){
    const portrait=heroIcon(id),figure=heroFigure(id);
    const path='/siege/champions/'+id;
    for(const [html,file,hashes] of [[portrait,path+'.webp',portraits],[figure,path+'-full.webp',figures]]){
      assert(html.includes("url('"+file+"')"),id);
      const bytes=readFileSync('public'+file);
      assert.equal(bytes.toString('ascii',8,12),'WEBP',file);
      hashes.add(createHash('sha256').update(bytes).digest('hex'));
    }
    assert(!/NaN|Infinity|undefined/.test(portrait+figure),id);
    const model=rosterModel(id);
    const coords=model.geometry.getAttribute('position');
    assert(coords.array.every(Number.isFinite));
    for(const name of ['normal','finish']){
      const attr=model.geometry.getAttribute(name);
      assert.equal(attr.count,coords.count,id+' '+name);
      assert(attr.array.every(Number.isFinite),id+' '+name);
    }
    if(id==='Hpal'){
      const old=legacyPaladin();
      assert.notEqual(old.geometry.getAttribute('position').count,coords.count);
      old.geometry.dispose();old.material.dispose();
    }
    const rgb=model.geometry.getAttribute('color');
    silhouettes.add(createHash('sha256').update(coords.array).update(rgb.array).digest('hex'));
    model.geometry.dispose();model.material.dispose();
    const actor=rosterActor(id);
    const rig=actor.node.children.find(n=>n.isSkinnedMesh).skeleton;
    if(id!=='Hpal'){
      const skin=actor.node.children.find(n=>n.isSkinnedMesh);
      const weights=skin.geometry.getAttribute('skinWeight'),joints=skin.geometry.getAttribute('skinIndex');
      const light=rosterModel(id,true);
      assert(light.geometry.getAttribute('position').count<weights.count,id+' compact');
      light.geometry.dispose();light.material.dispose();
      let blended=0;
      for(let i=0;i<weights.count;i++){
        const w=weights.getY(i);
        assert(Math.abs(weights.getX(i)+w-1)<1e-6&&w>=0&&w<=1,id+' weight');
        assert(joints.getX(i)<rig.bones.length&&joints.getY(i)<rig.bones.length,id+' joint');
        if(w>0&&w<1)blended++;
      }
      if(rig.getBoneByName('hem'))assert(blended>0,id+' flexible hem');
      const tip={Harf:[-.263*.82,1.26*.94,-.072*.88],Ucrl:[.335,.015,.434],
        H002:[-.337*.82,.445*.94,.812*.88],H008:[-.294*.82,.617*.94,1.068*.88]}[id];
      if(tip)assert(actor.muzzle.position.toArray().every((v,i)=>Math.abs(v-tip[i])<1e-6),id+' socket');
    }
    const quadruped=['Hamg','Emoo','H000','H007'].includes(id);
    assert.equal(rig.bones.filter(b=>b.name.startsWith('mount')).length,quadruped?4:0,id);
    const pose={x:1,z:-1,hp:1,yaw:0,attack:0,hurt:0,moving:false};
    actor.pose(pose,0,id);
    const before=actor.muzzle.getWorldPosition(actor.node.position.clone());
    actor.pose({...pose,attack:.5,moving:true},.16,id);
    const after=actor.muzzle.getWorldPosition(before.clone());
    assert(before.distanceTo(after)>.001,id);
    if(quadruped){
      assert.equal(rig.bones.filter(b=>b.name.startsWith('hock')).length,4);
      const leg=rig.getBoneByName('mount11');
      assert(Math.abs(leg.rotation.x)>.1,id);
      assert.equal(leg.rotation.x,-rig.getBoneByName('mount-11').rotation.x,id);
    }
    actor.pose({...pose,windup:.9},.26,id);
    const wind=actor.muzzle.getWorldPosition(before.clone());
    actor.pose({...pose,cast:.95},.36,id);
    const cast=actor.muzzle.getWorldPosition(before.clone());
    assert(wind.distanceTo(before)>.001&&wind.distanceTo(cast)>.001,id+' casting');
    actor.pose({...pose,veiled:true,empowered:true},.4,id);
    assert(actor.node.children.find(n=>n.isSkinnedMesh).material.transparent,id+' veil');
    actor.pose({...pose,hp:0},.5,id);
    assert.equal(actor.node.visible,false);
    actor.pose(pose,1.1,id);
    assert(actor.node.visible&&actor.node.children.find(n=>n.isSkinnedMesh).material.depthWrite,id+' respawn');
    actor.dispose();
  }
  assert.equal(silhouettes.size,27);
  assert.equal(portraits.size,27);
  assert.equal(figures.size,27);
  console.log('PASS 27 unique local portraits, full figures and four quadruped rigs');
  console.log('PASS 27 distinct selection meshes, surface attributes, strikes, casts, stealth and defeated poses');
  assert.equal(new Set(ids).size,27);
  assert.equal(new Set(ids.map(id=>names[id])).size,27);
  for(const pair of [[],['Hpal'],['Hpal','Hamg','Hjai'],['hfoo','Hpal'],['Hpal','missing']]){
    assert.throws(()=>new Battle(pair),RangeError);
  }
  for(const first of ids){
    assert.throws(()=>new Battle([first,first]),RangeError);
    for(const second of ids){
      if(first===second)continue;
      const b=new Battle([first,second]);
      assert.equal(b.hero.id,first);
      assert.equal(b.game.dual.reserve.id,second);
      assert.equal(b.game.time,0);
      assert(b.game.swap());
      assert.equal(b.hero.id,second);
      assert(!b.game.swap());
      assert.equal(b.game.dual.reserve.id,first);
    }
  }
  console.log('PASS 702 ordered pairs, duplicate and invalid input rejection, initial state and swap lock');

  for(const id of ids){
    const b=new Battle([id,id==='Hpal'?'Hamg':'Hpal']);
    const row=heroRows[id];
    assert(names[id].startsWith(catalog[id].name));
    assert.deepEqual(spellbook[id].slice(0,5),catalog[id].slots);
    assert(catalog[id].level20.includes(spellbook[id][5]));
    assert.deepEqual(b.weapon,{type:row.weapTp1,attack:row.rangeN1,acquire:row.acquire,radius:row.collision});
    assert(b.game.level());
    const p=b.power;
    assert(Object.values(p).every(Number.isFinite));
    for(const stat of ['STR','AGI','INT']){
      assert.equal(p[stat.toLowerCase()],row[stat]+30+row[stat+'plus']);
    }
    assert.equal(p.damage,p[row.Primary.toLowerCase()]);
    assert.equal(p.cool,row.cool1);
    assert.equal(p.speed,row.spd);
    // A fortified target distinguishes the two chaos attackers from Hero damage.
    b.game.advance(21);
    const tower=b.visible().find(u=>u.code==='uzg1');
    b.player.x=tower.x;b.player.z=tower.z;
    const state=b.rng.exportState();
    const rolled=b.rng.damageDice(row.dmgplus1??0,row.dice1,row.sides1);
    b.rng.restoreState(state);
    const expected=damage(rolled+p.damage,row.atkType1==='chaos'?'Chaos':'Hero','Fortified',tower.armor);
    assert(b.strike(tower));
    assert.equal(tower.hp,tower.max-expected);
    assert(b.hero.learn(abilities[id].findIndex(s=>s.reqLevel===1)));
  }
  console.log('PASS 27 heroes with weapon stats, growth, primary damage, attacks and catalog spell order');

  for(const pair of [['Otch','Nplh'],['Oshd','Hjai']]){
    const b=new Battle(pair);
    const first=b.hero;
    first.learn(0);
    b.cast(0);
    const spent=first.spent;
    assert(spent>0);
    assert(b.game.swap());
    assert.equal(b.hero.rank(0),0);
    assert.equal(b.hero.spent,0);
    assert.equal(b.hero.cooldowns.size,0);
    assert(b.hero.learn(0));
    b.cast(0);
    assert(b.hero.spent>0);
    b.game.advance(1);
    assert(b.game.swap());
    assert.equal(b.hero,first);
    assert.equal(first.spent,spent);
    b.weapon.acquire=1;
    const again=new Battle(pair);
    assert.equal(again.weapon.acquire,heroRows[pair[0]].acquire);
    assert.equal(again.hero.rank(0),0);
  }
  console.log('PASS distinct spell sets keep separate hero progression, cooldowns, mana and fresh restart state');
  function fixture(id,level=20){
    const b=new Battle([id,id==='Hpal'?'Hamg':'Hpal']);
    b.game.advance(35);b.step(0,0,false);
    b.game.dual.levelEvent(level);b.hero.increase(1000);
    b.castle.cd=999;
    b.guards.forEach(t=>t.hp=0);
    for(const [i,u] of b.visible().filter(u=>!u.structure).entries()){
      u.x=i*.3;u.z=-2;u.hp=u.max=100000;u.mana=1000;u.cd=999;
    }
    return b;
  }
  let checked=0;
  for(const id of ids)for(const slot of [0,1,2,3,4,5]){
    const b=fixture(id,id==='H008'&&slot!==5?19:20);
    const skill=b.hero.skills[slot];
    assert.equal(skill.name,spells[skill.code].name);
    if(slot!==5)assert(b.hero.learn(slot),skill.code);
    b.cast(slot);
    if(skill.passive){
      assert.equal(b.hero.spent,0);assert.equal(b.casts.length,0);
    }else{
      assert.equal(b.casts[0]?.skill,skill,skill.name);
      assert.equal(b.casts[0].caster,id);
      assert.equal(b.hero.spent,skill.ranks[0].Cost);
      assert.equal(b.hero.cooldowns.get(skill.code),skill.ranks[0].Cool);
      if(skill.ranks[0].Cool){b.cast(slot);assert.equal(b.casts.length,1);}
    }
    for(let i=0;i<60;i++)b.step(0,0,true);
    assert(b.units.every(u=>[u.x,u.z,u.hp].every(Number.isFinite)),skill.name);
    assert(Object.values(b.power).every(Number.isFinite),skill.name);
    assert(b.game.summons.every(s=>!s.code.includes('undefined')),skill.name);
    checked++;
  }
  const rifle=fixture('H008');
  assert.deepEqual(rifle.hero.skills.slice(0,5).map(s=>s.code),upgrades);
  assert.deepEqual(rifle.hero.ranks,[1,1,4,1,4]);
  for(const i of [0,1,3]){rifle.cast(i);assert.equal(rifle.casts.at(-1).skill.code,upgrades[i]);}
  console.log('PASS',checked,'hero slots and Rifleman level-20 upgrade');
  for(const id of ids){
    const b=fixture(id,30);
    for(const [i,skill] of b.hero.skills.entries()){
      if(i<5)while(b.hero.learn(i)){}
      assert.equal(b.hero.rank(i),skill.levels,id+' '+skill.name);
      const count=b.casts.length;
      b.cast(i);
      assert.equal(b.casts.length,count+Number(!skill.passive),id+' '+skill.name);
    }
    for(let i=0;i<90;i++)b.step(0,0,false);
    assert(b.units.every(u=>[u.hp,u.x,u.z,u.stun].every(Number.isFinite)),id);
    assert(Object.values(b.power).every(Number.isFinite),id);
  }
  console.log('PASS all 27 heroes at maximum skill ranks');
  const warden=fixture('Ewar');
  assert(warden.hero.veiled);warden.cast(5);
  assert(!warden.hero.veiled);
  assert(warden.visible().some(u=>u.morph===8&&u.stun===8));
  const blade=fixture('Obla');
  blade.hero.learn(0);blade.hero.learn(2);blade.hero.learn(3);
  blade.cast(0);assert.equal(blade.hero.wind,20);
  blade.cast(2);assert.equal(blade.game.summons.filter(s=>s.code==='Obla').length,3);
  blade.cast(3);assert(blade.areas.some(p=>p.skill?.code==='AOww'));
  blade.game.swap();blade.step(0,0,false);assert(!blade.areas.some(p=>p.skill?.code==='AOww'));
  const snow=fixture('Hamg');
  const [first,second]=snow.visible().filter(u=>!u.structure&&!u.ally);
  first.hp=second.hp=1;
  assert(snow.strike(first));
  assert.equal(snow.game.kills,1);
  assert.equal(snow.skillKills,0);
  snow.hero.learn(0);snow.cast(0);snow.game.swap();
  for(let i=0;i<35;i++)snow.step(0,0,false);
  assert(snow.effects.some(hit=>hit.caster==='Hamg'&&hit.skill?.code==='AHbz'&&hit.amount>0));
  assert.equal(snow.game.kills,2);
  assert.equal(snow.monstersKilled,2);
  assert.equal(snow.skillKills,1);
  assert.equal(snow.killsBySkill.get(snow.game.dual.reserve.skills[0]),1);
  assert(!snow.killsBySkill.has(snow.hero.skills[0]));
  const druid=fixture('O00B');
  druid.hero.wounds=500;druid.hero.learn(1);druid.cast(1);
  for(let i=0;i<30;i++)druid.step(0,0,false);
  assert(druid.hero.wounds<380&&druid.hero.wounds>300);
  const before=druid.power;
  druid.hero.learn(3);druid.cast(3);
  assert.equal(druid.hero.model,'pet:bear');assert.equal(druid.power.speed,286);
  assert.equal(druid.power.armor,before.armor+149);
  druid.cast(3);assert.equal(druid.hero.model,'O00B');assert.deepEqual(druid.power,before);
  const beast=fixture('Nbst');beast.cast(5);
  assert.equal(beast.hero.model,'pet:wolf');assert.equal(beast.hero.form.left,45);
  assert.equal(beast.game.summons.length,0);
  beast.game.swap();assert.equal(beast.hero.model,'Hpal');
  const escort=fixture('Nbst');
  escort.hero.learn(0);escort.cast(0);escort.step(0,0,false);
  const bear=escort.squad[0];
  escort.command({x:2,z:-14});
  const start=bear.z;
  escort.step(0,0,false);assert(bear.z<start);
  escort.command('hold');
  const foe=escort.visible().find(u=>!u.ally&&!u.structure);
  foe.x=bear.x;foe.z=bear.z;foe.cd=0;
  escort.player.z=4;
  escort.step(0,0,false);
  assert(bear.hp<bear.max);assert.equal(escort.hero.wounds,0);
  escort.command({x:foe.x,z:foe.z});assert.equal(escort.order,'attack');
  bear.hp=0;escort.step(0,0,false);
  assert.equal(escort.squad.length,0);assert.equal(escort.game.summons.length,0);
  console.log('PASS summoned unit orders, enemy interception and death cleanup');
  for(const [id,slot,time] of [['Nklj',2,30],['Edem',4,60],['Hmkg',3,60]]){
    const b=fixture(id),base=b.power;
    b.hero.learn(slot);b.cast(slot);assert.equal(b.hero.form.left,time);
    if(id!=='Hmkg')assert.equal(b.weapon.attack,600);
    if(id==='Edem')assert.equal(b.power.hp,base.hp+5000);
    if(id==='Hmkg')assert.equal(b.power.hp,base.hp+15000);
    b.hero.form.left=.01;b.step(0,0,false);assert.equal(b.hero.form,undefined);
    assert.equal(b.weapon.attack,heroRows[id].rangeN1);assert.deepEqual(b.power,base);
  }
  const knight=fixture('Harf');knight.hero.wounds=3800;knight.hero.learn(0);knight.cast(0);
  assert.equal(knight.hero.wounds,1300);assert(knight.effects.some(e=>e.skill?.code==='A01S'&&e.amount>0));
  const dread=fixture('Udre');dread.hero.learn(3);dread.cast(3);
  assert.equal(dread.game.summons[0].left,1200);
  assert.equal(dread.visible().find(u=>!u.ally&&!u.structure).stun,1);
  blade.game.advance(1);blade.game.swap();blade.cast(5);
  assert.deepEqual(blade.game.summons.slice(-3).map(s=>s.code),['pet:storm','pet:earth','pet:fire']);
  console.log('PASS alternate forms, weapon and stat expiry, Holy Light, Inferno and Partition');
  const noTarget=new Battle(['Hmkg','Hjai']);
  noTarget.hero.learn(0);noTarget.cast(0);
  assert.equal(noTarget.hero.spent,0);assert.equal(noTarget.hero.cooldowns.size,0);
  console.log('PASS clones, channel cancellation, delayed caster identity, W3A healing and target validation');
}finally{
  await server.close();
}
