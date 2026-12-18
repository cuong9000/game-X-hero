// node tests/gear.mjs --source-only checks source literals without loading game code.
// node tests/gear.mjs exercises the isolated Gear and Dual modules once permitted.
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import ts from 'typescript';

const sourceOnly = process.argv.includes('--source-only');
const read = filename=>readFileSync(new URL(filename,import.meta.url),'utf8');
const source = filename=>read('../artifacts/source03/'+filename);
const hasSource=existsSync(new URL('../artifacts/source03/ItemData.slk',import.meta.url));

function slk(file) {
  let x,y;
  const rows=new Map();
  for(const line of source(file).split(/\r?\n/)){
    if(!line.startsWith('C;'))continue;
    for(const field of line.split(';')){
      if(field.startsWith('X'))x=Number(field.slice(1));
      if(field.startsWith('Y'))y=Number(field.slice(1));
      if(field.startsWith('K')){
        if(!rows.has(y))rows.set(y,{});
        const value=field.slice(1);
        rows.get(y)[x]=value.startsWith('"')?value.slice(1,-1):Number(value);
      }
    }
  }
  const header=rows.get(1);
  rows.delete(1);
  return Object.fromEntries(Array.from(rows.values(),row=>[row[1],
    Object.fromEntries(Object.entries(row).map(([i,v])=>[header[i],v]))]));
}

// Read only literal arguments and arrays, never eval or execute TypeScript.
function literals(){
  const file=ts.createSourceFile('gear.ts',read('../src/gear.ts'),ts.ScriptTarget.Latest);
  const variables=file.statements.filter(ts.isVariableStatement).flatMap(n=>[...n.declarationList.declarations]);
  const get=name=>variables.find(n=>n.name.getText(file)===name).initializer;
  function value(node){
    if(ts.isArrayLiteralExpression(node))return node.elements.map(value);
    if(ts.isStringLiteral(node))return node.text;
    return JSON.parse(node.getText(file));
  }
  const items=Object.fromEntries(get('items').properties.map(p=>{
    const [,name,ability,gold,uses,cool,stock,mode]=p.initializer.arguments.map(value);
    return [p.name.getText(file),{name,ability,gold,uses,cool,stock,mode}];
  }));
  const ui=ts.createSourceFile('gear-ui.ts',read('../src/gear-ui.ts'),ts.ScriptTarget.Latest);
  const icons=ui.statements.filter(ts.isVariableStatement).flatMap(n=>[...n.declarationList.declarations])
    .find(n=>n.name.getText(ui)==='icons').initializer;
  assert.deepEqual(icons.properties.map(p=>p.name.getText(ui)).sort(),Object.keys(items).sort());
  return {items,castle:value(get('castle')),goblin:value(get('goblin'))};
}

function checkSource({items,castle,goblin}){
  const data=slk('ItemData.slk'),abilities=slk('AbilityData.slk');
  const strings=source('ItemStrings.txt');
  const listings=file=>source(file).split(/\r?\n/).filter(l=>l.startsWith('Sellitems=')).map(l=>l.split('=')[1].split(','));
  assert.deepEqual(listings('HumanUnitFunc.txt'),[castle]);
  assert.deepEqual(listings('NeutralUnitFunc.txt'),[goblin,castle]);
  assert.equal(new Set([...castle,...goblin]).size,22);
  assert.equal(Object.keys(items).length,30);
  for(const [code,def] of Object.entries(items)){
    const row=data[code];
    assert.equal(def.name,strings.split('['+code+']')[1].match(/^\s*Name=([^\r\n]+)/)[1].replace(/^"|"$/g,''),code);
    assert.equal(def.ability,row.abilList,code);
    assert.equal(def.gold,row.goldcost,code);
    assert.equal(def.lumber??null,row.lumbercost??null,code);
    assert.equal(def.uses,row.uses??null,code);
    assert.equal(def.cool,abilities[row.abilList.split(',')[0]].Cool1??null,code);
    assert.deepEqual(def.stock,[row.stockMax,row.stockRegen??null,row.stockStart??null],code);
    assert.equal(def.mode,row.powerup?'pickup':row.usable?'use':code==='ankh'?'death':'wear',code);
    assert.equal(row.droppable,1,code);
  }
  console.log('PASS 30 items against SLK/TXT, 22 offers, 3 shop profiles');
}
if(hasSource)checkSource(literals());
else if(sourceOnly)throw new Error('Missing artifacts/source03 for the static source audit.');
else console.log('SKIP SLK/TXT comparison without artifacts/source03');

if(!sourceOnly){
  const {createServer}=await import('vite');
  const server=await createServer({
    configFile:false,server:{middlewareMode:true,hmr:false},optimizeDeps:{noDiscovery:true},appType:'custom'
  });
  try {
    const {Gear,items,castle,goblin}=await server.ssrLoadModule('/src/gear.ts');
    const {Dual}=await server.ssrLoadModule('/src/dual.ts');
    if(hasSource)checkSource({items,castle,goblin});
    const reject=()=>false,accept=()=>true;
    for(const code of [...castle,...goblin]){
      const g=new Gear(),item=items[code],events=[];
      const record=id=>{events.push(id);return true;};
      g.gold=item.gold-1;
      g.lumber=13;
      assert(!g.buy(code,record));
      assert.deepEqual(events,[]);
      g.gold+=1;
      assert(g.buy(code,record),code);
      assert.equal(g.gold,0);
      assert.equal(g.lumber,13);
      assert.equal(item.lumber,null);
      assert.deepEqual(events,item.mode==='pickup'?[code]:[]);
      assert.equal(g.slots[3]?.code,item.mode==='pickup'?undefined:code);
    }
    console.log('PASS buyGold only and pickup dispatch across 22 offers');

    const g=new Gear(),dual=new Dual(g);
    assert.deepEqual(g.slots.map(o=>o?.code??null),['stwp','ankh','pghe',null,null,null]);
    assert.deepEqual(g.slots.map(o=>o?.charges??null),[15,3,15,null,null,null]);
    assert(!g.use(1,accept));
    assert(!g.use(2,reject));
    assert.equal(g.slots[2].charges,15);
    assert(g.use(2,accept));
    assert.equal(g.slots[2].charges,14);
    assert.equal(g.slots[2].cooldown,null);
    assert(g.add('wild')&&g.add('whwd')&&g.add('I001'));
    const amulet=g.slots[3];
    assert(g.use(3,accept));
    assert(!g.use(3,accept));
    assert.equal(amulet.charges,2);
    assert.equal(amulet.cooldown,20);
    assert(dual.swap());
    assert.equal(dual.bag.slots[3],amulet);
    assert(g.drop(3));
    g.tick(9);
    assert(g.pick(0,accept));
    assert.equal(g.slots[3],amulet);
    assert.equal(amulet.cooldown,11);
    g.tick(11);
    assert(g.use(3,accept));
    assert.equal(amulet.charges,1);
    assert(!g.use(4,reject));
    assert.equal(g.slots[4].charges,3);
    assert(g.use(4,accept));
    assert.equal(g.slots[4].cooldown,null);
    assert(g.use(5,accept));
    assert.equal(g.slots[5].charges,null);
    assert.equal(g.slots[5].cooldown,30);
    for(let i=0;i<300;i++)g.tick(.1);
    assert.equal(g.slots[5].cooldown,0);
    console.log('PASS six slots, activation rejection, cooldown and charges across hero swap and pickup');

    g.gold=75000;
    assert(!g.buy('I004',accept));
    assert(!g.buy('tpow',reject));
    assert.equal(g.gold,75000);
    assert(g.buy('tpow',accept));
    assert.equal(g.gold,70000);
    assert(g.dropLoot('I00C'));
    assert(!g.pick(0,reject));
    assert.equal(g.loot.length,1);
    assert(g.pick(0,accept));
    assert(!g.pick(0,accept));
    assert.equal(g.slots.length,6);
    assert(!g.add('constructor'));
    assert(!g.dropLoot('bogus'));
    g.gold=100000;
    for(const id of ['I000','I003','I008','I009','nspi','I00A','rspd','flag']){
      assert(!g.buy(id,accept));
      assert(g.dropLoot(id));
    }
    assert.equal(g.gold,100000);
    assert(!g.pick(0,accept));
    assert.equal(g.loot.length,8);
    assert(g.consumeAnkh()&&g.consumeAnkh()&&g.consumeAnkh());
    assert(!g.consumeAnkh());
    assert(g.pick(0,accept));
    assert.equal(g.slots[1].code,'I000');
    assert.equal(g.loot[0].code,'I003');
    assert(g.has('I000'));
    console.log('PASS full bag, books, drops, no fabricated sales, final charge');
  } finally {
    await server.close();
  }
}
