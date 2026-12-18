// Run from the standalone game with node tests/jaina.mjs.
import assert from 'node:assert/strict';
import {createServer} from 'vite';

const server = await createServer({
  configFile:false, server:{middlewareMode:true, hmr:false},
  optimizeDeps:{noDiscovery:true}, appType:'custom'
});

try {
  const {Defense} = await server.ssrLoadModule('/src/defense.ts');
  const {SIMULATION_HZ:hz} = await server.ssrLoadModule('/src/core/clock.ts');
  const {isMelee,edgeDistance,inReach} = await server.ssrLoadModule('/src/range.ts');
  const {skills} = await server.ssrLoadModule('/src/jaina.ts');
  const {activeEffects} = await server.ssrLoadModule('/src/status-effects.ts');
  let count=0;
  function test(name,fn){
    fn();
    console.log('PASS',name);
    count++;
  }
  function advance(game,ticks){
    for(let i=0;i<ticks;i++)game.step(0,0);
  }
  function near(actual,expected){
    assert.ok(Math.abs(actual-expected)<1e-6,actual+' != '+expected);
  }
  // One stationary opponent, no surprise hits from traps or the ally.
  // Level shortcuts are confined to isolated cases. The final battle starts at level 1.
  function duel(level=1){
    const g=new Defense(),p=g.jaina,e=g.enemies[0];
    g.traps=[];g.ally.hp=0;g.remaining=0;
    Object.assign(e,{x:g.hero.x,lane:g.hero.x,z:-8,speed:0,hp:5000,max:5000});
    g.enemies=[e];
    for(let i=1;i<level;i++)p.gain(p.nextXp);
    g.hero.hp=p.maxHp;g.hero.mp=p.maxMp;
    return {g,p,e,m:g.magic,h:g.hero};
  }
  function learn(p,i,rank=1){
    for(let r=0;r<rank;r++)assert.ok(p.learn(i),skills[i].name+' rank '+(r+1));
  }

  test('edge range accepts contact and exact boundaries, blocks shots beyond range',()=>{
    const {g,e,h,p}=duel();
    near(edgeDistance(h,h,32,31),0);
    for(const reach of [90,100,128,225,250,300,400,450,500,600]){
      g.weapon.attack=reach;
      e.z=h.z-(reach+32+31)/50;
      near(g.attackDistance(e),reach);
      assert.equal(g.nearestEnemy(),e);
      e.z-=.001;
      assert.equal(g.nearestEnemy(),undefined);
      g.shoot(e,e);
      assert.equal(g.fire,0);assert.equal(e.hp,5000);
    }
    e.z=-(600+63)/50;
    g.shoot(e,e);
    assert.equal(e.hp,5000-p.attack);
  });

  test('acquisition restricts automatic fire only and does not extend weapon range',()=>{
    const {g,e,p}=duel();
    g.weapon.acquire=300;
    near(g.attackDistance(e),337);
    assert.equal(g.nearestEnemy(),undefined);
    g.shoot(e,e);
    assert.equal(e.hp,5000-p.attack);
    g.weapon.acquire=500;g.weapon.attack=300;
    assert(!inReach(g.attackDistance(e),g.weapon,true));
    assert.equal(g.nearestEnemy(),undefined);
  });

  test('weapon type controls melee classification even at the same 250 range',()=>{
    const {g}=duel();
    for(const type of ['normal','missile','instant','artillery'])
      assert.equal(isMelee({...g.weapon,attack:250,type}),type==='normal');
  });

  test('staff tracks the closest living enemy from the hero, including behind the camera',()=>{
    const {g,e,h}=duel();
    const side={...e,id:2,x:3,z:-2},back={...e,id:3,x:h.x,z:3};
    g.enemies.push(side,back);
    assert.equal(g.nearestEnemy(),back);
    h.x=3;h.z=-1;
    assert.equal(g.nearestEnemy(),side);
    side.hp=0;
    assert.equal(g.nearestEnemy(),back);
    e.hp=back.hp=0;
    assert.equal(g.nearestEnemy(),undefined);
    g.enemies.length=0;
    assert.equal(g.nearestEnemy(),undefined);
  });

  test('shield and aura are conditional, and control duration is independent of its cooldown',()=>{
    const {g,p,m,e}=duel(5);
    learn(p,4);
    const read=()=>Object.fromEntries(activeEffects(g,e).map(a=>[a.key,a.seconds]));
    assert.ok(m.cast(6,undefined,e));
    assert.deepEqual(read(),{shield:null,aura:null,slowed:null});
    g.slot=1;g.shoot(e,e);advance(g,hz);
    near(read().frozen,1.8);near(g.ice,3);
    assert.ok(m.cast(6,undefined,e));
    e.z=-22;
    advance(g,hz*2);
    assert.deepEqual(read(),{aura:null});
    assert.ok(m.shieldCooldown>0&&g.ice>0);
  });

  test('stacked summons display the first actual expiry and remove dead companions immediately',()=>{
    const {g,e,m,p}=duel(7);
    learn(p,1,4);assert.ok(m.cast(1,e,e));
    const read=()=>activeEffects(g,e).find(a=>a.key==='summons');
    advance(g,2*hz);
    assert.equal(read().count,2);near(read().seconds,58);
    m.summons[0].life=1;
    near(read().seconds,1);
    advance(g,hz);
    assert.equal(read().count,1);near(read().seconds,57);
    m.summons[0].hp=0;
    assert.equal(read(),undefined);
  });

  test('drain is only shown on its recipient and disappears on interruption',()=>{
    const {g,e,m,p}=duel(8);
    learn(p,2);assert.ok(m.cast(2,e,e));
    advance(g,hz*2);
    assert.deepEqual(activeEffects(g,e).map(a=>[a.key,a.seconds]),[['drain',4],['drained',4]]);
    assert.deepEqual(activeEffects(g,undefined).map(a=>a.key),['drain']);
    e.z=-28;
    advance(g,1);
    assert.deepEqual(activeEffects(g,e),[]);
  });

  test('rain and surge count down to their last pulse instead of the next cast',()=>{
    for(const [index,key,seconds] of [[3,'surge',27],[5,'rain',2.85]]){
      const {g,e,m,p}=duel(20);
      if(index===3)learn(p,index);
      assert.ok(m.cast(index,e,e));
      const read=()=>activeEffects(g,e).find(a=>a.key===key);
      near(read().seconds,seconds);
      advance(g,hz);
      near(read().seconds,seconds-1);
      advance(g,Math.ceil(hz*(seconds-1)));
      assert.equal(read(),undefined);
    }
  });

  test('single reward for a kill, wave bonus, excess XP, and no progress while ready',()=>{
    const {g,p,e,h}=duel();
    e.hp=20;
    advance(g,120);
    assert.equal(g.clock.tick,0);
    assert.deepEqual([p.level,p.xp,p.points],[1,0,1]);
    g.shoot(e,e);
    assert.deepEqual([p.xp,g.kills],[25,1]);
    g.step(0,0);
    assert.equal(g.phase,'break');
    assert.deepEqual([p.level,p.xp,p.points,h.hp,h.mp],[2,5,2,118,317]);
    advance(g,30);
    assert.deepEqual([g.kills,p.xp,p.attack],[1,5,50]);
  });

  test('a heavy kill grants 70 XP but leakage and respawning grant none',()=>{
    const {g,p,h,e}=duel();
    learn(p,0);
    g.remaining=1;
    e.hp=1;e.heavy=true;
    const runner={...e,id:2,z:4.64,speed:2};
    g.enemies.push(runner);
    g.shoot(e,e);g.step(0,0);
    assert.deepEqual([p.level,p.xp,g.gate,g.kills],[2,0,22,1]);
    h.hp=0;g.step(0,0);
    assert.deepEqual([h.hp,p.level,p.xp,p.ranks[0],g.gate],[p.maxHp,2,0,1,19]);
  });

  test('skill gates, 18 rank points and level cap',()=>{
    assert.deepEqual(skills.map(s=>s.id),['A00G','A01B','AHdr','A04R','A02O']);
    const thresholds=[[1,3,5,7],[1,3,5,7],[8,10,12,14],[10,15],[5,7,9,11]];
    for(const [i,levels] of thresholds.entries()){
      const {p}=duel();
      for(const level of levels){
        while(p.level<level){
          const before=p.points;
          assert.equal(p.learn(i),false);assert.equal(p.points,before);
          p.gain(p.nextXp);
        }
        learn(p,i);
      }
      assert.equal(p.learn(i),false);
    }
    const {p}=duel();
    learn(p,0);assert.equal(p.learn(1),false);
    assert.equal(p.gain(1_000_000),29);
    assert.deepEqual([p.level,p.xp,p.points,p.nextXp],[30,0,17,0]);
    assert.equal(p.gain(100),0);
    for(const [i,amount] of [3,4,4,2,4].entries())learn(p,i,amount);
    assert.deepEqual(p.ranks,[4,4,4,2,4]);assert.equal(p.points,0);
  });

  test('Crushing Wave pierces once per target, respects lane and cooldown',()=>{
    const {g,e,h,p,m}=duel();
    assert.equal(m.cast(0,e,e),false);
    assert.equal(g.phase,'ready');
    learn(p,0);
    const rear={...e,id:2,z:-11},side={...e,id:3,x:4,lane:4};
    g.enemies.push(rear,side);
    h.mp=109;
    assert.equal(m.cast(0,e,e),false);
    assert.deepEqual([h.mp,p.cooldowns[0]],[109,0]);
    h.mp=250;
    assert.ok(m.cast(0,e,e));
    assert.equal(m.cast(0,e,e),false);
    assert.deepEqual([h.mp,p.cooldowns[0]],[140,8]);
    advance(g,hz);
    assert.deepEqual([e.hp,rear.hp,side.hp],[4950,4950,5000]);
    advance(g,7*hz-1);
    assert.equal(m.cast(0,e,e),false);
    g.step(0,0);assert.ok(m.cast(0,e,e));
  });

  test('Sea Elemental attacks, expires at 60 seconds and doubles at rank 4',()=>{
    for(const rank of [1,4]){
      const {g,m,h,e,p}=duel(7);
      learn(p,1,rank);
      assert.ok(m.cast(1,undefined,e));
      assert.equal(m.summons.length,rank===4?2:1);
      assert.equal(p.maxMp-h.mp,rank===4?250:125);
      assert.equal(p.cooldowns[1],20);
      advance(g,hz);
      assert.ok(e.hp<5000);
      advance(g,hz*59-1);
      assert.ok(m.summons.length);
      g.step(0,0);assert.equal(m.summons.length,0);
    }
  });

  test('drain validates target and range before spending MP, heals only from available resources',()=>{
    const {g,m,h,e,p}=duel(8);
    learn(p,2);
    h.hp=1;h.mp=100;e.mp=15;
    assert.equal(m.cast(2,undefined,e),false);
    e.z=-25;assert.equal(m.cast(2,e,e),false);
    assert.deepEqual([h.mp,p.cooldowns[2]],[100,0]);
    e.z=-8;assert.ok(m.cast(2,e,e));assert.equal(h.mp,90);
    advance(g,hz);
    assert.deepEqual([e.hp,e.mp,h.hp],[4975,0,26]);
    near(h.mp,90+15+5+.1*p.int);
    advance(g,hz*5);
    assert.deepEqual([e.hp,h.hp,m.link],[4850,151,null]);
  });

  test('transferring to the ally cannot kill Jaina or overflow the ally',()=>{
    const {g,m,h,p,e}=duel(8);
    learn(p,2);h.hp=5;g.ally.hp=80;g.ally.mp=50;
    assert.ok(m.cast(2,undefined,e,true));
    advance(g,hz);
    assert.deepEqual([h.hp,g.ally.hp],[1,84]);
    near(h.mp,p.maxMp-10+5+.1*p.int-25);
    advance(g,hz*5);
    assert.ok(g.ally.mp<=100&&g.ally.hp<=100&&h.hp>=1);
  });

  test('Elemental Wave spends 500 MP and damages the area on impact',()=>{
    for(const rank of [1,2]){
      const {g,m,h,e,p}=duel(rank===1?10:15);
      learn(p,3,rank);
      const nearby={...e,id:2,x:1.3,lane:1.3};
      g.enemies.push(nearby);
      assert.ok(m.cast(3,e,e));
      assert.equal(h.mp,p.maxMp-500);assert.equal(p.cooldowns[3],120);
      advance(g,hz);
      assert.equal(e.hp,5000-30*rank);assert.equal(nearby.hp,e.hp);
      assert.ok(m.novas.length>0);
    }
  });

  test('Frost Paralysis slows movement and attack countdown within the aura',()=>{
    const {g,m,p,e,h}=duel(11);
    learn(p,4,4);
    assert.equal(m.cast(4,e,e),false);assert.equal(h.mp,p.maxMp);
    e.speed=1;e.wait=2;
    const far={...e,id:2,z:-20};
    g.enemies.push(far);g.start();advance(g,hz);
    near(e.z,-7.4);near(e.wait,1.4);
    near(far.z,-19);near(far.wait,1);
  });

  test('Mana Shield absorbs two damage per MP and drops when empty',()=>{
    const {g,m,h,e,p}=duel();
    assert.ok(m.cast(6,undefined,e));
    assert.equal(h.mp,p.maxMp-25);
    e.z=-.6;e.wait=0;
    g.start();g.step(0,0);
    assert.equal(h.hp,p.maxHp);
    near(h.mp,p.maxMp-25+(5+.1*p.int)/hz-4);
    h.mp=2;
    assert.equal(m.absorb(8),4);
    assert.equal(m.shield,false);assert.equal(h.mp,0);
    h.mp=100;
    assert.equal(m.cast(6,undefined,e),false);
    assert.equal(h.mp,100);
  });

  test('Rain of Eis unlocks at level 20 independently of unspent skill points',()=>{
    const {g,m,h,e,p}=duel(19);
    const mp=h.mp;
    assert.equal(m.cast(5,e,e),false);assert.equal(h.mp,mp);
    p.gain(p.nextXp);
    assert.ok(m.cast(5,e,e));
    assert.deepEqual([h.mp,p.points,m.rainCooldown],[mp-500,18,120]);
    g.step(0,0);
    assert.equal(e.hp,4875);assert.ok(e.frozen>0);
    advance(g,hz*4);
    assert.ok(e.hp<4875);assert.equal(m.novas.length,0);
  });

  test('full battle reaches level 30 and all skill ranks without granting extra XP or resources',()=>{
    const g=new Defense(),p=g.jaina,cast=new Set();
    g.start();
    for(let frame=0;frame<600*hz&&!g.ended;frame++){
      if(g.phase==='break'){
        for(let z=-7;z>=-11;z-=2){
          g.slot=3;
          const cell=g.cell({x:0,z});
          if(!g.invalid(cell)){g.place(cell);break;}
        }
        g.slot=0;g.start();
      }
      for(const i of [0,1,4,2,3])if(p.points&&p.level>=p.requirement(i))p.learn(i);
      const victim=g.enemies.reduce((best,e)=>!best||e.z>best.z?e:best,undefined);
      // Defend the player end of the hall so targets reach spell range.
      if(victim&&victim.z>=-13){
        if(frame%6===0){
          for(const i of [5,3,2,0,1]){
            if(cast.has(i)||!g.magic.cast(i,victim,victim))continue;
            cast.add(i);break;
          }
        }
        if(g.fire===0)g.shoot(victim,victim);
      }
      g.step(0,0);
      assert.ok(g.hero.mp>=0&&g.hero.mp<=p.maxMp&&g.hero.hp<=p.maxHp);
      g.fx.length=0;
    }
    console.log({phase:g.phase,wave:g.wave,kills:g.kills,gate:g.gate,level:p.level,ranks:p.ranks,seconds:g.clock.seconds,casts:[...cast]});
    assert.deepEqual([g.phase,g.wave,p.level,p.points],['won',12,30,0]);
    assert.deepEqual(p.ranks,[4,4,4,2,4]);
    assert.deepEqual(cast,new Set([0,1,2,3,5]));
    const tick=g.clock.tick;
    advance(g,hz);assert.equal(g.clock.tick,tick);
    assert.equal(g.magic.cast(6,undefined,g.hero),false);
  });
  console.log(count+' Jaina simulation tests passed');
}finally{
  await server.close();
}
