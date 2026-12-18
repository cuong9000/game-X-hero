// --source-only reads the literals and the supplied map tables without importing game code.
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const raw=file=>read('artifacts/source03/'+file);
function slk(table){
  let x,y;
  const rows=new Map();
  for(const line of raw(table+'.slk').split(/\r?\n/)){
    // SYLK omits unchanged axes. The records for alternate rows run backwards.
    const m=line.match(/^C;(?:X(\d+);)?(?:Y(\d+);)?K(.*)$/);
    if(!m)continue;
    if(m[1])x=+m[1];
    if(m[2])y=+m[2];
    if(!rows.has(y))rows.set(y,{});
    rows.get(y)[x]=m[3].startsWith('"')?m[3].slice(1,-1):Number(m[3]);
  }
  const headings=rows.get(1);
  rows.delete(1);
  return Object.fromEntries(Array.from(rows.values(),r=>[r[1],
    Object.fromEntries(Object.entries(r).map(([i,v])=>[headings[i],v]))]));
}

function checkSource(){
  const misc=Object.fromEntries(raw('war3mapMisc.txt').split(/\r?\n/).filter(line=>line.includes('=')).map(line=>line.split('=')));
  assert.deepEqual(['AgiDefenseBase','AgiDefenseBonus','IntManaBonus','IntRegenBonus'].map(k=>+misc[k]),[5,.1,10,.1]);
  const balance=slk('UnitBalance'),weapons=slk('UnitWeapons');
  const {units}=JSON.parse(read('src/campaign-source.ts').match(/export const source\s*=\s*(\{[\s\S]*\})\s*as const/)[1]);
  for(const id of ['Hpal','Hamg']){
    for(const key of 'HP manaN def STR INT AGI STRplus INTplus AGIplus Primary spd regenHP regenMana'.split(' '))
      assert.equal(units[id][key],balance[id][key],id+' '+key);
    assert.equal(units[id].collision,balance[id].collision);
    for(const key of ['cool1','weapTp1','rangeN1','acquire'])
      assert.equal(units[id][key],weapons[id][key],id+' '+key);
    assert.equal(balance[id].manaN,undefined);
  }
  assert.equal(balance.Hamg.def,undefined);
  const grants=JSON.parse(read('src/hero-power.ts').match(/^const bonuses[^=\n]*=\s*(\{[\s\S]*?^\});/m)[1]);
  const items=slk('ItemData'),abilities=slk('AbilityData');
  const fields={
    I004:{damage:'AItx',rate:'AIsx',agi:'AIa3',speed:'A03M'},
    I006:{hp:'AIlz',armor:'AId5',str:'AIs3.C',regen:'Arll'},
    asbl:{damage:'AItf'},I001:{armor:'AId5'},spsh:{evasion:'AIev'},modt:{leech:'AIva'},
    oli2:{damage:'AIll'},ofir:{damage:'AIfb'},odef:{damage:'AIdf'},
    I003:{damage:'AItn',rate:'AIs2',leech:'SCva'},I008:{hp:'AIl1'},
    I009:{str:'AIx5.C',agi:'AIx5',int:'AIx5.B'}
  };
  const expected={};
  for(const [item,stats] of Object.entries(fields)){
    expected[item]={};
    for(const [key,reference] of Object.entries(stats)){
      const [id,col='A']=reference.split('.');
      assert.ok(items[item].abilList.split(',').includes(id),item+' '+id);
      expected[item][key]=abilities[id]['Data'+col+'1'];
    }
  }
  assert.deepEqual(grants,expected);
  console.log('PASS source comparison for two heroes, four Misc terms and 12 item codes');
}
const sourceOnly=process.argv.includes('--source-only');
if(sourceOnly||existsSync(new URL('../artifacts/source03/UnitBalance.slk',import.meta.url)))checkSource();
else console.log('SKIP map source comparison without artifacts/source03');

if(!sourceOnly){
  const {createServer}=await import('vite');
  const server=await createServer({
    configFile:false,server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true},appType:'custom'
  });
  try{
    const {Champion,Dual}=await server.ssrLoadModule('/src/dual.ts');
    const {Gear}=await server.ssrLoadModule('/src/gear.ts');
    const {heroPower}=await server.ssrLoadModule('/src/hero-power.ts');
    function check(power,expected){
      for(const [k,v] of Object.entries(expected))
        assert.ok(Math.abs(power[k]-v)<1e-8,k+' '+power[k]+' != '+v);
    }
    function bag(...codes){
      const gear=new Gear();
      for(const code of codes)assert.ok(gear.add(code),code);
      return gear;
    }
    const knight=new Champion('Hpal'),mage=new Champion('Hamg');
    const base=heroPower(knight,bag());
    // PO: missing base mana and base armor are zero.
    check(base,{str:55,agi:43,int:47,hp:1475,mana:470,damage:55,armor:11.3,speed:400,
      regen:.25,manaRegen:9.7,cool:2.2,evasion:0,leech:0});
    check(heroPower(mage,bag()),{str:44,agi:47,int:54,hp:1200,mana:540,damage:54,armor:9.7,
      speed:315,regen:.25,manaRegen:10.4,cool:2.13,evasion:0,leech:0});
    const dual=new Dual(bag());
    assert.ok(dual.levelEvent(2));
    dual.active.increase(10);
    check(heroPower(dual.active,dual.bag),{str:72,agi:54.5,int:58.8,hp:1900,mana:588,
      armor:12.45,manaRegen:10.88,damage:72,cool:2.2});
    assert.ok(dual.swap());
    check(heroPower(dual.active,dual.bag),{str:45.8,agi:48,int:57.2,hp:1245,mana:572,
      manaRegen:10.72,damage:57.2,cool:2.13});
    assert.ok(dual.levelEvent(30));
    check(heroPower(dual.active,dual.bag),{str:96.2,agi:76,int:146.8,damage:146.8});
    console.log('PASS level-one setup, fractional growth, stat increase and dual level events');

    const full=bag('I004','I006','asbl');
    const before=JSON.stringify([knight,full]);
    check(heroPower(knight,full),{str:130,agi:118,hp:15850,armor:118.8,damage:1930,speed:420,cool:1.76,regen:20.25});
    check(heroPower(mage,full),{str:119,int:54,damage:1854,speed:335,cool:2.13/1.25});
    assert.equal(JSON.stringify([knight,full]),before);
    const pair=bag('I004','I004');
    assert.deepEqual(heroPower(knight,pair),heroPower(knight,bag('I004')));
    assert.ok(pair.drop(3)&&pair.drop(4));
    assert.deepEqual(heroPower(knight,pair),base);
    assert.ok(pair.pick(0,()=>false));
    check(heroPower(knight,pair),{damage:605});
    const scepter=bag('I001','I006','spsh');
    assert.ok(scepter.use(3,()=>true));
    check(heroPower(knight,scepter),{armor:211.3,evasion:.15});
    check(heroPower(knight,bag('oli2','ofir','odef')),{damage:355});
    check(heroPower(knight,bag('I009','I008','I003')),{str:2555,agi:2543,int:2547,hp:113975,
      mana:25470,armor:261.3,manaRegen:259.7,damage:12555,cool:.44,leech:.5});
    check(heroPower(knight,bag('modt','I003','I004')),{leech:1,cool:2.2/5.25});
    assert.deepEqual(heroPower(knight,bag('I000','clfm','nspi')),base);
    console.log('PASS equipped items, charges, duplicate codes, drops, fractions and pure snapshots');
  }finally{
    await server.close();
  }
}
