// node tests/campaign.mjs. Feed combat outcomes only to the isolated model.
// No browser, game bootstrap, renderer, user-facing controls or wall-clock sleeps.
import assert from 'node:assert/strict';
import {createServer} from 'vite';

const server=await createServer({
  configFile:false,server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true},appType:'custom'
});
let passed=0,failed=0;
function test(name,fn){
  try {fn();passed++;console.log('PASS',name);}
  catch(e){failed++;console.error('FAIL',name,e);}
}
function near(value,expected){
  assert(Math.abs(value-expected)<1e-8,String(value)+' != '+expected);
}
function repeat(n,fn){for(let i=0;i<n;i++)fn();}
function count(g,code){return g.troops.reduce((n,t)=>n+(t.code===code?t.count:0),0);}
function pick(g,code){
  const i=g.gear.loot.findIndex(item=>item.code===code);
  assert(i>=0,code+' did not drop');
  assert(g.gear.pick(i,g.itemEffect));
  g.gearChanged('pick',code);
}

try {
  const {Campaign}=await server.ssrLoadModule('/src/campaign.ts');
  const {damage,threshold,xpFor,xpShare}=await server.ssrLoadModule('/src/combat-rules.ts');
  const {spellbook}=await server.ssrLoadModule('/src/dual.ts');
  const {heroPower}=await server.ssrLoadModule('/src/hero-power.ts');

  test('Difficulty audit: both heroes, manual/random gold, spawn clocks and capped reinforcements',()=>{
    for(const [mode,d,bonus,seconds,heroes,bolts] of [
      ['easy',1,50,15,0,0],['normal',1,30,15,0,0],['extreme',2,20,15,75,1],
      ['crazy',3,20,14,70,2],['frenzy',4,10,13,65,3],['impossible',5,10,12,60,4],
      [5,6,10,12,60,4],[11,12,10,12,60,4],[999,1000,10,12,60,4]
    ]){
      const g=new Campaign(undefined,mode),easy=mode==='easy',units=Math.min(12,d);
      assert.equal(g.gear.gold,easy?100000:5000);
      assert.equal(new Campaign(undefined,mode,true).gear.gold,easy?125000:5000);
      assert.deepEqual(Object.values(g.dual.active.stats),[25+bonus,13+bonus,17+bonus]);
      assert.deepEqual(Object.values(g.dual.reserve.stats),[14+bonus,17+bonus,24+bonus]);
      assert.equal(g.bossStat,3000+d*250);
      const strikes=[];
      g.lightning=()=>strikes.push(g.time);
      const first=seconds+(heroes?0:20);
      g.advance(first-.1);assert.equal(g.troops.length,0);
      g.advance(.1);assert.equal(count(g,'ugho'),3);
      assert.equal(g.laneIn,10*seconds);
      if(heroes){
        g.advance(heroes-first-.1);assert.equal(g.troops.filter(t=>t.heroLevel).length,0);
        g.advance(.1);assert.equal(count(g,'Uear'),1);
        assert.equal(g.heroIn,10*heroes);
      }
      g.advance(350-g.time/10);
      assert.deepEqual(strikes,Array.from({length:bolts},(_,i)=>2400+i*20));
      assert.equal(g.troops.find(t=>t.wave===1).count,easy?6:12);
      assert.equal(g.troops.find(t=>t.arrival==='dragon')?.count??0,2*(units-1));
      assert.equal(count(g,'n00V'),heroes?5*units:0);
      assert.equal(g.troops.some(t=>t.heroLevel),!!heroes);
      g.structure('uzg1');g.structure('unpl');
      assert.equal(count(g,'nrvd'),units);assert.equal(count(g,'nmgd'),units);
      g.castle(false);assert.equal(g.rescued,!heroes);
    }
    for(const invalid of [4,5.1,1000,NaN])assert.throws(()=>new Campaign(undefined,invalid),RangeError);
  });
  test('Easy single player omits the second Survival army and four final guards',()=>{
    for(const mode of ['easy','normal','frenzy']){
      const g=new Campaign(undefined,mode);
      g.stage='survival';g.advance(15);
      assert.equal(count(g,'u000'),10);
      assert.equal(count(g,'n000'),mode==='easy'?0:10);
      g.structure('ndt2',0);g.structure('ndt2',1);
      g.advance(74);
      for(const code of ['Ubal','Nbbc','Eevi','Hapm'])assert.equal(count(g,code),mode==='easy'?0:1);
    }
  });
  test('Extreme raids stop after five groups and the four late lane power-ups are bounded',()=>{
    const g=new Campaign(undefined,'crazy');
    g.eventIn=null;
    g.advance(1800);
    assert.deepEqual(g.troops.filter(t=>t.arrival==='dragon').map(t=>t.code),['nrdr','nser','nthr','nadr','ubdd']);
    assert.deepEqual(g.troops.filter(t=>t.arrival==='ambush').map(t=>t.code),['n00V','n00T','n00U','n00R','n00S']);
    g.queued.push(1);g.advance(200);
    assert.equal(g.creepLevel,4);
    g.advance(1500);assert.equal(g.powerUps,4);
  });

  test('Normal starts with one open lane, both heroes and one transferable bag',()=>{
    const g=new Campaign(),{active:a,reserve:r}=g.dual;
    assert.equal(g.stage,'lane');
    assert.equal(g.gear.gold,5000);
    assert.equal(g.lanes.length,8);
    assert.deepEqual(g.lanes.map(l=>l.active),[true,false,false,false,false,false,false,false]);
    assert.deepEqual([a.id,r.id,a.paused,r.paused],['Hpal','Hamg',false,true]);
    assert.deepEqual(a.stats,{STR:55,AGI:43,INT:47});
    assert.deepEqual(r.stats,{STR:44,AGI:47,INT:54});
    const pal=heroPower(a,g.gear),mage=heroPower(r,g.gear);
    assert.deepEqual([pal.hp,pal.mana,pal.damage],[1475,470,55]);
    assert.deepEqual([mage.hp,mage.mana,mage.damage],[1200,540,54]);
    near(pal.armor,11.3);near(mage.armor,9.7);
    const bag=g.gear.slots;
    assert(g.swap());assert.equal(g.dual.active,r);assert.equal(g.dual.bag.slots,bag);
    g.advance(.9);assert(!g.swap());
    g.advance(.1);assert(g.swap());assert.equal(g.dual.active,a);
  });

  test('first lane army at 35 s, then every 15 s, through all four races',()=>{
    const g=new Campaign();
    for(const t of [-1,0,NaN,Infinity])g.advance(t);
    assert.equal(g.time,0);
    g.advance(34.9);assert.equal(g.troops.length,0);
    g.advance(.05);assert.equal(g.troops.length,0);
    g.advance(.05);
    assert.deepEqual(g.troops.map(t=>[t.code,t.count,t.lane]),[['ugho',3,0],['ucry',3,0]]);
    for(const pair of [['ogru','ohun'],['earc','esen'],['hfoo','hrif'],['ugho','ucry']]){
      const before=pair.map(code=>count(g,code));
      g.advance(14.9);
      assert.deepEqual(pair.map(code=>count(g,code)),before);
      g.advance(.1);
      assert.deepEqual(pair.map(code=>count(g,code)),before.map(v=>v+3));
    }
  });

  test('tower kills upgrade just their lane, stop after three, and trigger Death Revenants',()=>{
    const g=new Campaign();
    g.advance(19.9);g.structure('uzg1');assert.equal(g.here.towers,0);
    g.advance(.1);g.structure('uzg1');g.advance(15);
    assert.deepEqual(['ugho','ucry','unec'].map(c=>count(g,c)),[3,3,3]);
    g.structure('uzg1');g.advance(15);
    assert.deepEqual(['ohun','oshm','otau'].map(c=>count(g,c)),[4,4,4]);
    g.structure('uzg1');g.structure('uzg1');g.advance(15);
    assert.deepEqual(['edoc','echm','emtg'].map(c=>count(g,c)),[4,4,4]);
    assert.deepEqual([g.here.level,g.lanes[1].level,count(g,'nrvd')],[4,1,3]);
  });

  test('closed lane retains physical access, open lanes block the Survival gate',()=>{
    const g=new Campaign();
    repeat(4,()=>g.way(true));assert.equal(g.lane,4);
    g.way(false);assert(!g.here.active&&g.here.gates);
    g.advance(35);
    assert.deepEqual([...new Set(g.troops.map(t=>t.lane))],[0,1,2,3]);
    g.travel(0);g.structure('unpl');g.structure('unpl');
    g.advance(3);assert.equal(g.stage,'lane');
    assert.equal(count(g,'nmgd'),1);
    assert.equal(g.gear.loot.filter(t=>t.code==='flag').length,1);
    for(const i of [1,2,3]){g.travel(i);g.structure('unpl');}
    g.advance(2.9);assert(!g.portal);
    g.advance(.1);assert.equal(g.stage,'open');
  });

  test('map can close lanes 2–4 after lanes 5–8 while lane 1 stays open',()=>{
    const g=new Campaign();
    repeat(7,()=>g.way(true));
    assert(g.lanes.every(l=>l.active));
    repeat(7,()=>g.way(false));
    assert.deepEqual(g.lanes.map(l=>l.active),[true,false,false,false,false,false,false,false]);
    g.way(false);
    assert(g.lanes[0].active);
    g.way(true);
    assert(g.lanes[1].active);
  });

  test('600 + 1.5 s to Level 2, then 500 unpaused seconds, Level 4 waits for Special 1',()=>{
    const g=new Campaign();
    g.advance(601.4);assert.equal(g.creepLevel,1);
    g.advance(.1);assert.deepEqual([g.creepLevel,g.creepIn,count(g,'nrdr')],[2,5000,1]);
    g.advance(149.5);assert.equal(g.side.id,8);
    const remaining=g.creepIn;
    assert.equal(remaining,3505);
    g.advance(9+120+10);assert.equal(g.creepIn,remaining);
    g.advance(350.4);assert.equal(g.creepLevel,2);
    g.advance(.1);assert.deepEqual([g.creepLevel,g.creepIn,count(g,'nser')],[3,4000,1]);
    g.advance(400);assert.equal(g.creepLevel,3);
    assert.equal(g.side.id,1);assert.equal(count(g,'nthr'),0);
    g.advance((g.side.intro+g.side.left)/10);
    g.advance(g.side.returnIn/10);
    assert.deepEqual([g.creepLevel,count(g,'nthr')],[4,1]);
  });

  test('12 Normal waves every 242 field seconds, 5 s warning, no clear prerequisite',()=>{
    const g=new Campaign();
    const types='uktn nnsw nwat hcth nmyr nchr ensh zcso uswb odkt nssn nbel'.split(' ');
    let field=0;
    for(const [i,code] of types.entries()){
      const n=i+1;
      if(g.eventIn!==null&&g.eventIn<g.waveIn){
        field+=g.eventIn;
        g.advance(g.eventIn/10);
        assert([8,1].includes(g.side.id));
        g.advance((g.side.intro+g.side.left)/10);
        g.advance(g.side.returnIn/10);
      }
      assert.equal(field+g.waveIn,2420*n);
      field+=g.waveIn+50;
      g.advance((g.waveIn-1)/10);assert.equal(g.wave,n-1);
      g.advance(.1);assert.equal(g.wave,n);
      assert(g.log[0].endsWith(['Tây','Bắc','Đông','Nam'][i%4]));
      g.advance(4.9);assert(!g.troops.some(t=>t.wave===n));
      g.advance(.1);
      assert.deepEqual(g.troops.filter(t=>t.wave===n).map(t=>[t.code,t.count]),[[code,2*(5+n)]]);
    }
    g.advance(243);
    assert.equal(g.wave,12);assert.equal(g.troops.filter(t=>t.wave).length,12);
  });

  test('TFT damage table, armor signs, ethereal and spells',()=>{
    const armor=['Light','Medium','Heavy','Fortified','Hero','Unarmored','Divine'];
    const rows={
      Normal:[100,150,100,70,100,100,5],Piercing:[200,75,100,35,50,150,5],
      Siege:[100,50,100,150,50,150,5],Magic:[125,75,200,35,50,100,5],
      Hero:[100,100,100,50,100,100,5],Chaos:[100,100,100,100,100,100,100],
      Spells:[100,100,100,100,70,100,50]
    };
    for(const [type,row] of Object.entries(rows))armor.forEach((a,i)=>near(damage(100,type,a,0),row[i]));
    near(damage(100,'Normal','Heavy',10),62.5);
    near(damage(100,'Normal','Heavy',-5),100*(2-.94**5));
    near(damage(100,'Spells','Hero',250),70);
    near(damage(100,'Hero','Light',-10,true),0);
    near(damage(100,'Magic','Heavy',10,true),207.5);
  });

  test('XP thresholds, creep, summon, hero and recipient eligibility',()=>{
    assert.deepEqual([1,2,3,20,30].map(threshold),[0,200,500,20900,46400]);
    assert.deepEqual([1,2,3,4,5,6].map(l=>xpFor(l)),[25,40,60,85,115,150]);
    near(xpFor(1,false,true),12.5);
    assert.deepEqual([1,2,3,4,5,6].map(l=>xpFor(l,true)),[100,120,160,220,300,400]);
    const a={alive:true,inRange:true,hexed:false};
    assert.deepEqual(xpShare(100,[a,{...a,hexed:true},{...a,alive:false},{...a,inRange:false}]),[50,0,0,0]);
    assert.deepEqual(xpShare(100,[{...a,alive:false}]),[0]);
    near(xpShare(100,[a],2)[0],115);near(xpShare(100,[a],3)[0],130);
  });

  test('100% active XP, reserve level sync, both ultimates at 20, cap 30',()=>{
    const g=new Campaign(),a=g.dual.active,r=g.dual.reserve;
    repeat(7,()=>g.gainXp(1));
    assert.deepEqual([a.level,a.xp,r.level,r.xp],[1,175,1,0]);
    g.gainXp(1);assert.deepEqual([a.level,r.level],[2,2]);
    assert(g.swap());g.gainXp(1,true);assert.equal(r.xp,300);
    repeat((20900-300)/25-1,()=>g.gainXp(1));
    assert.deepEqual([a.level,r.level,a.ultimate,r.ultimate],[19,19,false,false]);
    g.gainXp(1);
    assert.deepEqual([a.level,r.level,a.ultimate,r.ultimate],[20,20,true,true]);
    assert.deepEqual([spellbook.Hpal.at(-1),spellbook.Hamg.at(-1)],['A010','A02Y']);
    repeat((46400-20900)/25,()=>g.gainXp(1));
    g.gainXp(30,true);
    assert.deepEqual([a.level,r.level,r.xp],[30,30,46400]);
    assert(!g.itemEffect('tkno'));
  });

  test('three Ankh charges revive in place, then exactly 15 s free respawn at Castle',()=>{
    const g=new Campaign(),h=g.dual.active,pos=g.positionVersion;
    for(const charges of [2,1,0]){
      h.wounds=100;g.death();
      assert.deepEqual([h.alive,h.wounds,g.positionVersion,g.dual.revive],[true,0,pos,0]);
      assert.equal(g.gear.slots[1]?.charges??0,charges);
    }
    h.wounds=100;h.spent=10;g.death();g.gainXp(1);
    assert(!h.alive&&g.locked&&!g.swap());assert.equal(h.xp,0);
    g.advance(14.9);assert(!h.alive);assert.equal(g.dual.revive,1);
    g.advance(.1);assert(h.alive);
    assert.deepEqual([g.positionVersion,h.wounds,h.spent,g.gear.gold],[pos+1,0,0,g.startingGold]);
  });

  test('Special 8 survives 120 s, pauses field, then Special 1 starts after a fresh 750 s',()=>{
    const g=new Campaign();
    g.advance(750.9);assert.equal(g.side,null);
    g.advance(.1);assert.equal(g.side.id,8);assert.deepEqual(g.side.foes,['Hmbr']);
    const timers=[g.laneIn,g.waveIn,g.creepIn];
    g.advance(9);assert.equal(g.side.left,1200);
    g.defeatSide(0);assert.equal(g.side.foes.length,1);
    g.advance(119.9);assert.equal(g.gear.gold,g.startingGold);
    g.advance(.1);assert.equal(g.gear.gold,g.startingGold+50000);
    g.advance(10);
    assert.deepEqual([g.laneIn,g.waveIn,g.creepIn],timers);
    assert.deepEqual([g.side,g.eventIn],[null,7500]);
    g.advance(749.9);assert.equal(g.side,null);
    g.advance(.1);assert.equal(g.side.id,1);
    g.advance(9);assert.equal(g.side.left,1800);
    const farm=['nmmu','nowb','ngst','nfpu','ncnk','nrzg','nrvi','ntkc','nsth'];
    for(const code of farm){
      assert.deepEqual(g.side.foes,Array(10).fill(code));
      repeat(10,()=>g.defeatSide(0));
    }
    assert.deepEqual(g.side.foes,Array(10).fill('nmmu'));
    assert.equal(g.gear.lumber,90);
    g.countKill(true);assert.equal(g.kills,0);assert.equal(g.waveKills,0);
    g.advance(179.9);assert.equal(g.side.left,1);
    g.advance(.1);assert(g.locked);g.advance(10);
    assert.equal(g.side,null);assert.equal(g.eventIn,null);assert.equal(g.creepLevel,4);
  });

  test('Special 2 at exactly 2000 kills, threshold rewards once, pickup returns home',()=>{
    const g=new Campaign();
    for(const [target,gold] of [[100,1000],[500,5000],[1000,25000],[2000,50000]]){
      const before=g.gear.gold;
      repeat(target-1-g.kills,()=>g.countKill(false));
      assert.equal(g.gear.gold,before);assert.equal(g.side,null);
      g.countKill(false);assert.equal(g.gear.gold,before+gold);
    }
    assert.equal(g.side.id,2);
    g.advance(12);assert.equal(g.side.left,1800);
    g.defeatSide(0);assert.equal(g.side.id,2);
    pick(g,'I000');assert.equal(g.side,null);
    g.countKill(false);assert.equal(g.side,null);assert.equal(g.gear.gold,g.startingGold+81000);
  });

  test('Special 3: separate H003 book and H001 sword, sword can leave H003 alive',()=>{
    for(const bookFirst of [true,false]){
      const g=new Campaign();
      for(const [target,gold] of [[20,1000],[40,5000],[60,25000],[80,50000]]){
        const before=g.gear.gold;
        repeat(target-1-g.waveKills,()=>g.countKill(true));
        assert.equal(g.gear.gold,before);assert.equal(g.side,null);
        g.countKill(true);assert.equal(g.gear.gold,before+gold);
      }
      assert.deepEqual([g.kills,g.waveKills,g.side.id],[80,80,3]);
      g.advance(12);assert.deepEqual(g.side.foes,['H001','H003']);
      if(bookFirst){
        g.defeatSide(1);pick(g,'I00C');
        assert.equal(g.side.id,3);assert.equal(g.dual.active.stats.STR,155);
        assert.equal(g.dual.reserve.stats.INT,154);
      }
      g.defeatSide(0);
      assert.equal(g.side.foes.length,bookFirst?0:1);
      pick(g,'I003');assert.equal(g.side,null);
    }
  });

  test('simultaneous kill milestones queue both arenas, timeout never retries',()=>{
    const g=new Campaign();
    repeat(1920,()=>g.countKill(false));repeat(80,()=>g.countKill(true));
    assert.equal(g.side.id,2);assert.deepEqual(g.queued,[3]);
    g.advance(12+180);assert.equal(g.side.id,3);
    g.advance(12+180);assert.equal(g.side,null);
    g.countKill(true);assert.equal(g.side,null);
    assert.equal(g.gear.loot.length,0);
  });

  test('queued arena waits for a dead hero to respawn',()=>{
    const g=new Campaign();
    g.gear.drop(1);
    repeat(1920,()=>g.countKill(false));repeat(80,()=>g.countKill(true));
    g.advance(12);g.death();assert(!g.dual.active.alive);
    assert.equal(g.side?.id,undefined);
    g.advance(14.9);assert.equal(g.side?.id,undefined);
    g.advance(.1);assert(g.dual.active.alive);assert.equal(g.side?.id,3);
    assert.equal(g.side.intro,120);
  });

  test('Specials 4 and 5 reserve their entry immediately, rewards require victory',()=>{
    const g=new Campaign();
    g.challenge(4);assert(g.used.has(4));assert.equal(g.side.foes[0],'Hpal');
    g.defeatSide(0);assert(!g.side.won);
    g.advance(6);g.defeatSide(0);
    assert.deepEqual(g.dual.active.stats,{STR:155,AGI:143,INT:147});
    assert.deepEqual(g.dual.reserve.stats,{STR:144,AGI:147,INT:154});
    g.leave();g.challenge(4);assert.equal(g.side,null);
    g.challenge(5);assert(g.used.has(5));assert.equal(g.side.foes.length,8);
    g.advance(6);repeat(7,()=>g.defeatSide(0));assert.equal(g.gear.loot.length,0);
    g.defeatSide(0);assert.deepEqual(g.gear.loot.map(i=>i.code),['nspi']);
    assert(!g.gear.has('nspi'));g.leave();
    const retreat=new Campaign();
    for(const id of [4,5]){
      retreat.challenge(id);retreat.advance(6);retreat.leave();retreat.challenge(id);
      assert.equal(retreat.side,null);
    }
  });

  test('Specials 6 and 7 drop distinct loot; death without Ankh still costs 15 seconds',()=>{
    const g=new Campaign();
    for(const [id,enemy,loot] of [[6,'E000','I008'],[7,'E001','I009']]){
      g.challenge(id);assert.deepEqual(g.side.foes,[enemy]);
      g.advance(6);g.defeatSide(0);assert(g.side.won);
      pick(g,loot);assert(g.gear.has(loot));g.leave();
    }
    const dead=new Campaign();
    dead.gear.drop(1);dead.challenge(6);dead.advance(6);dead.death();
    assert.equal(dead.side,null);assert(!dead.dual.active.alive);
    dead.advance(15);assert(dead.dual.active.alive);
  });

  test('rune on the 300 s timer, 45 s armor, five spawns maximum',()=>{
    const g=new Campaign();
    g.advance(299.9);assert(!g.rune);
    g.advance(.1);assert(g.rune);g.takeRune();assert(!g.rune);
    g.advance(44.9);assert.equal(g.armor,1);
    g.advance(.1);assert.equal(g.armor,0);
    g.advance(1455);assert.equal(g.runes,5);
  });

  function survival(){
    const g=new Campaign();
    g.advance(20);g.structure('unpl');g.advance(3);g.cross();
    assert.equal(g.stage,'survival');
    return g;
  }
  test('Special 2 pauses both Survival formations',()=>{
    const g=survival();
    repeat(2000,()=>g.countKill(false));g.advance(15);
    assert.equal(g.side.id,2);
    assert.deepEqual([count(g,'u000'),count(g,'n000')],[0,0]);
  });

  test('two towers end waves early, 62 s to Final Wave, portal at 84 s, control at 90 s',()=>{
    const g=survival();
    g.advance(15);assert.deepEqual([count(g,'u000'),count(g,'n000')],[10,10]);
    g.structure('ndt2',0);g.structure('ndt2',0);
    assert.equal(g.stage,'survival');g.advance(15);
    assert.deepEqual([count(g,'u000'),count(g,'n000')],[10,20]);
    g.structure('ndt2',1);assert.equal(g.stage,'wait');assert.equal(g.waveIn,0);
    g.advance(61.9);assert.equal(g.stage,'wait');
    g.advance(.1);assert.equal(g.stage,'final');
    g.advance(11.9);assert.equal(count(g,'ubdd'),0);
    g.advance(.1);assert.equal(count(g,'ubdd'),2);assert.equal(count(g,'u003'),9);
    g.advance(71.9);assert(!g.portal);
    g.advance(.1);assert(g.portal&&g.locked);g.cross();assert.equal(g.stage,'final');
    g.advance(6);assert(!g.locked);g.cross();assert.equal(g.stage,'boss');
    assert.equal(g.wave,0);
    const gold=g.gear.gold;
    g.bossEvent('death');assert(!g.bossDead);
    g.advance(14);g.bossEvent('clear');assert(!g.bossClear);
    g.bossEvent('death');assert.equal(g.stage,'boss');assert.equal(g.score,0);
    g.advance(1);assert.equal(count(g,'ubdd'),0);
    g.bossEvent('clear');g.bossEvent('clear');
    assert.deepEqual([g.stage,g.score,g.gear.gold,g.ended],['survival2',750,gold,true]);
    const ended=g.time;g.advance(600);assert.equal(g.time,ended);
  });

  test('second tower cancels an already announced wave, no late spawn',()=>{
    const g=survival();
    g.advance(219);assert.equal(g.wave,1);
    g.structure('ndt2',1);g.structure('ndt2',0);
    g.advance(6);assert.equal(g.stage,'wait');assert.equal(count(g,'uktn'),0);
  });

  test('Castle rescue fires once and destruction ends the run',()=>{
    const g=new Campaign();
    g.castle(false);assert(g.rescued);
    const messages=g.log.length;
    g.castle(false);assert.equal(g.log.length,messages);
    g.castle(true);assert.equal(g.stage,'lost');assert(g.ended);
    const ticks=g.time;g.advance(500);assert.equal(g.time,ticks);
  });

  test('loss supersedes a voluntary challenge and its objective',()=>{
    const g=new Campaign();
    g.challenge(4);assert.equal(g.room,'special');
    g.castle(true);
    assert.equal(g.stage,'lost');assert.notEqual(g.room,'special');
    assert.match(g.goal,/thất thủ/i);
  });

  test('late kill and XP events cannot alter a completed run',()=>{
    const g=new Campaign();
    g.castle(true);g.countKill(true);g.gainXp(1);
    assert.deepEqual([g.kills,g.waveKills,g.dual.active.xp],[0,0,0]);
  });
} finally {
  await server.close();
}
console.log(passed+' passed, '+failed+' failed');
if(failed)process.exitCode=1;
