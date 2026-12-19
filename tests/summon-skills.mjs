import assert from 'node:assert/strict';
import {createServer} from 'vite';

const server=await createServer({server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true},appType:'custom'});
try{
  const {Battle}=await server.ssrLoadModule('/src/battle.ts');
  const {summonedUnit}=await server.ssrLoadModule('/src/summon-skills.ts');
  const run=(b,ticks=1)=>{for(let i=0;i<ticks;i++)b.step(0,0,false);};
  const casts=(b,code)=>b.summonCasts.filter(c=>c.code===code);
  function fixture(id='Hpal',count=1){
    const b=new Battle([id,id==='Hpal'?'Hamg':'Hpal']);
    b.game.advance(35);run(b);
    b.game.dual.levelEvent(20);b.hero.increase(500);
    const foes=b.visible().filter(u=>!u.ally&&!u.structure).slice(0,count);
    b.units=[b.castle,...foes];b.castle.cd=999;
    for(const [i,v] of foes.entries()){
      v.x=i;v.z=-2;v.hp=v.max=100000;v.mana=0;v.cd=999;v.rooted=999;
    }
    return {b,foes,first:foes[0]};
  }
  function call(b,code,rank=1){
    const slot=b.hero.skills.findIndex(s=>s.code===code);
    assert(slot>=0,code);
    while(b.hero.rank(slot)<rank)assert(b.hero.learn(slot),code);
    b.cast(slot);
    assert(b.game.summons.length,code);
  }
  {
    const {b,first}=fixture('Nbst');
    first.z=-10;call(b,'ANsg',2);run(b);
    assert.equal(b.squad[0].pet,undefined);
    assert.equal(casts(b,'A00D').length,0);
    b.hero.learn(0);run(b);
    assert.equal(casts(b,'A00D').length,0,'a living summon keeps its original rank');
    const {b:high,first:enemy}=fixture('Nbst');
    enemy.z=-10;call(high,'ANsg',3);run(high);
    const bear=high.squad[0];
    assert.equal(bear.pet.source.unitId,'n002');
    assert.equal(bear.mana,4950);
    assert.equal(casts(high,'A00D').length,1);assert(bear.z<-7);
    assert.equal(high.casts.length,1);
    assert.equal(high.hero.cooldowns.size,1);
    assert.equal(summonedUnit('AHwe',3),'hwt3');
    assert.equal(summonedUnit('A01B',3),'n00C');
    assert.equal(summonedUnit('AOmi',1),undefined);
    console.log('PASS rank-specific skills and no recursive clone magic');
  }
  {
    const {b,first,foes}=fixture('Hpal',2);
    b.game.summons.push({code:'nfra',left:1800,x:0,z:0});
    first.z=foes[1].z=-45;run(b);
    const ally=b.squad[0];
    assert.equal(ally.mana,5000);
    first.z=foes[1].z=-9;
    b.command('hold');run(b,15);
    assert.equal(ally.z,0);assert.equal(b.summonCasts.length,0);
    b.command('auto');run(b);
    assert.equal(casts(b,'A00D').length,1);
    assert(ally.z<-7);
    run(b,11);
    assert.equal(casts(b,'Awrs').length,1);
    assert(foes.every(u=>u.stun>2&&u.hp<u.max));
    assert.equal(b.hero.spent,0);
    assert.equal(b.casts.length,0);
    assert(b.effects.every(e=>e.attacker===ally&&e.spell));
    run(b,165);assert.equal(casts(b,'Awrs').length,1);
    run(b,16);assert.equal(casts(b,'Awrs').length,2);
    assert(ally.mana>5000-50-180&&ally.mana<5000-50-165);
    console.log('PASS item summon Blink and War Stomp, hold, radius, mana regeneration and cooldown');
  }
  {
    const {b,foes}=fixture('Nklj',2);
    call(b,'ACs8',3);
    run(b);assert.equal(casts(b,'Ambd').length,0);
    const [a,c]=b.squad;
    a.silence=1;c.mana=0;foes[1].mana=330;
    run(b,5);assert.equal(casts(b,'Ambd').length,0);
    a.silence=0;a.stun=.1;run(b);
    assert.equal(casts(b,'Ambd').length,0);
    a.stun=0;
    assert(b.game.swap());run(b);
    assert.equal(casts(b,'Ambd').length,1);
    assert.equal(foes[1].mana,230);
    assert.equal(a.mana,100);
    assert.equal(b.hero.spent,0);
    assert(b.effects.some(e=>e.attacker===a&&e.spell&&e.caster==='Nklj'));
    c.mana=50;run(b);assert.equal(casts(b,'Ambd').length,2);
    assert.equal(foes[1].mana,130);
    assert(a.mana>100&&c.mana<1);
    console.log('PASS separate timers and mana, silence, stun, valid target and caster after Tab');
  }
  {
    const {b,first}=fixture('O00B');
    const before=b.power.armor;
    call(b,'A04Y');run(b);
    assert.equal(casts(b,'ACif').length,1);
    assert.equal(b.power.armor,before+100);
    run(b,11);
    assert(first.faerieFire>29);
    assert.equal(casts(b,'ACff').length,1);
    const owl=b.squad[0];owl.chill=4;run(b,10);
    assert.equal(owl.chill,0);
    assert.equal(casts(b,'ACd2').length,1);
    assert(b.game.swap());assert.equal(b.hero.innerFire,0);
    console.log('PASS Owl Scout buffs, debuffs, dispel and ownership');
  }
  {
    const {b,first}=fixture('Ewar');
    call(b,'AEsv');run(b);
    assert.equal(casts(b,'Avng').length,0);
    const avatar=b.squad[0];
    first.hp=1;assert(b.strike(first));run(b,2);
    assert.equal(casts(b,'Avng').length,1);
    assert.equal(b.squad.length,2);
    assert(b.squad[1].pet.invulnerable);
    run(b,70);assert.equal(casts(b,'Avng').length,1,'a corpse is consumed once');
    avatar.hp=0;run(b);assert.equal(b.squad.length,0);
    console.log('PASS Spirit of Vengeance needs a corpse and expires with its summoner');
  }
  {
    const {b,first}=fixture('Hblm');
    call(b,'AHpx');run(b);
    const phoenix=b.squad[0];
    assert.equal(casts(b,'Apxf').length,1);
    run(b,31);
    assert.equal(casts(b,'Apxf').length,1);
    assert.equal(b.effects.filter(e=>e.spell&&e.attacker===phoenix&&e.unit===first).length,2);
    const {b:scarab,first:foe}=fixture('Ucrl');
    call(scarab,'AUcb',4);run(scarab,2);
    assert.equal(casts(scarab,'Auco').length,1);
    assert.equal(scarab.squad.length,0);assert(foe.hp<foe.max);
    console.log('PASS Phoenix Fire and burn without stacking, single scarab explosion');
  }
  {
    const {b,first}=fixture('Ucrl');
    call(b,'AUcb',2);run(b);
    const beetle=b.squad[0];beetle.hp=beetle.max*.2;
    run(b);
    assert(beetle.pet.hidden);assert.equal(casts(b,'Abu2').length,1);
    b.command({x:4,z:-12});run(b);
    assert(!beetle.pet.hidden&&beetle.moving);
    b.command('hold');run(b,4);
    assert(!beetle.pet.hidden&&first.hp>0);
    const {b:wind,first:foe}=fixture('Npbm');
    call(wind,'ANto');run(wind,24);
    assert.equal(casts(wind,'A031').length,1);
    assert.equal(casts(wind,'Atsp').length,1);assert(foe.stun>0&&foe.tornadoSlow>0);
    const {b:ice,first:victim}=fixture('Ulic');
    call(ice,'A035');run(ice,2);
    assert(victim.chill>0&&casts(ice,'Afr2').length===1);
    console.log('PASS movement interrupts Burrow, Tornado slow and spin, Frost Attack');
  }
}finally{await server.close();}
