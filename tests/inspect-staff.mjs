// Fixtures and telemetry are injected in Playwright's local Vite page only.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdirSync,writeFileSync} from 'node:fs';
const {chromium}=createRequire(import.meta.url)('playwright');
const runId='staff-'+Date.now(),dir='artifacts/'+runId;
const json=(name,value)=>writeFileSync(name,JSON.stringify(value,null,2));
const views=[['desktop',1366,768],['mobile',844,390]];
const states=['auto','effects','expired','stacked'];
const captures=views.flatMap(([mode])=>states.map(state=>({mode,state,report:dir+'/'+mode+'-'+state+'.json'})));
const artifacts=views.flatMap(([mode])=>['wheel','status'].map(part=>dir+'/'+mode+'-'+part+'.png'));
mkdirSync(dir,{recursive:true});
json('artifacts/staff-evidence.json',{version:1,runId,captures,artifacts});
console.log(dir);

async function setup(page){
  await page.route(/\/src\/main\.ts(\?|$)/,async route=>{
    const response=await route.fetch({maxRetries:2}),source=await response.text();
    assert(source.includes('new Defense()'),'Requires the Vite dev server');
    await route.fulfill({response,body:source.replace('new Defense()','(window.fixtureCamera=camera,window.fixtureGame=new Defense())')});
  });
  await page.goto(process.env.XHERO_URL||'http://127.0.0.1:4194/',{waitUntil:'networkidle'});
  await page.waitForSelector('#loading',{state:'hidden'});
  const staff=page.locator('#fire:not(.equipped)[aria-label^="Đánh thường"] b');
  await staff.waitFor();
  assert.match(await staff.evaluate(b=>getComputedStyle(b).backgroundImage),/defense-tools\.png/);
  assert.equal(await page.locator('#jaina-actions button').count(),6);
  return page.evaluate(()=>{
    const g=window.fixtureGame;
    while(g.jaina.level<20)g.jaina.gain(g.jaina.nextXp);
    for(let i=0;i<5;i++)while(g.jaina.learn(i)){}
    g.hero.hp=g.jaina.maxHp;g.hero.mp=g.jaina.maxMp;
    // A stationary formation separates the reticle, the closest orc and its successor.
    const formation=[[0,-10.8],[-3.3,-6.5],[3.1,-8.2],[-2.8,-14],[2.8,-14]];
    g.remaining=0;g.enemies.length=formation.length;
    formation.forEach(([x,z],i)=>Object.assign(g.enemies[i],{x,z,lane:x,speed:0,hp:4000,max:4000}));
    const shoot=g.shoot.bind(g);
    window.shots=[];
    g.shoot=(target,point)=>{
      const normal=g.slot===0,hp=target?.hp;
      shoot(target,point);
      if(normal)window.shots.push({id:target?.id,damage:target?hp-target.hp:0,tick:g.clock.tick});
    };
    const [center,near,next]=g.enemies;
    return {center:center.id,near:near.id,next:next.id,camera:window.fixtureCamera.rotation.toArray()};
  });
}

function inspect(){
  const g=window.fixtureGame;
  const effects=owner=>Object.fromEntries([...document.querySelectorAll('#'+owner+'-effects [data-effect]')]
    .filter(node=>node.getClientRects().length).map(node=>[node.dataset.effect,node.dataset.seconds]));
  const target=Number(document.getElementById('enemy').dataset.targetId);
  return {tick:g.clock.tick,phase:g.phase,target,auto:document.getElementById('fire').dataset.auto==='true',
    shots:window.shots,camera:window.fixtureCamera.rotation.toArray(),hero:effects('hero'),enemy:effects('target'),
    life:Math.min(...g.magic.summons.map(s=>s.life)),frozen:g.enemies.find(e=>e.id===target)?.frozen,
    ...document.getElementById('viewport').dataset};
}

async function exercise(page,mode,viewport,consoleErrors,pageErrors){
  const mobile=mode==='mobile',use=s=>mobile?page.tap(s):page.click(s);
  const {center,near,next,camera}=await setup(page);
  const target=id=>page.waitForSelector('#enemy[data-target-id="'+id+'"]');
  async function capture(state){
    const m=await page.evaluate(inspect);
    const screenshotPath=dir+'/'+mode+'-'+state+'.png';
    await page.screenshot({path:screenshotPath});
    if(state==='auto'){
      const r=await page.locator('#combat-wheel').boundingBox();
      const x=Math.floor(r.x)-8,y=Math.floor(r.y)-8;
      await page.screenshot({path:dir+'/'+mode+'-wheel.png',clip:{x,y,width:viewport.width-x,height:viewport.height-y}});
    }else if(state==='effects'){
      const clip={x:0,y:0,width:Math.round(viewport.width*.7),height:Math.round(viewport.height*.44)};
      await page.screenshot({path:dir+'/'+mode+'-status.png',clip});
    }
    const full=Object.keys(m.hero).length===6&&Object.keys(m.enemy).length===3;
    const appliedState=full?'stacked':m.auto&&m.target===near?'auto':!m.auto&&m.target===center?
      (m.frozen>0&&m.enemy.frozen?'effects':!m.frozen&&!m.enemy.frozen?'expired':null):null;
    const ok=state===appliedState&&m.phase==='fight'&&+m.triangles>5000&&+m.draws>0;
    json(screenshotPath.replace('.png','.json'),{mode,viewport:page.viewportSize(),runId,state,requestedState:state,appliedState,
      fixture:'Level 20, full ranks, stationary orcs, first target weakened while holding attack. MP refilled for stacked effects.',
      screenshotPath,consoleErrors,pageErrors,result:{ok,metrics:m}});
    console.log(mode,state,'target',m.target,'shots',m.shots.length,m.hero,m.enemy);
    assert(ok);assert.deepEqual(m.camera,camera);
    assert.equal(m.hero.shield,'∞');assert.equal(m.hero.aura,'∞');
    assert.equal(m.hero.summons,String(Math.ceil(m.life-1e-8)));
    assert.equal(m.enemy.slowed,'∞');
    if(state==='effects')assert.equal(m.enemy.frozen,String(Math.ceil(m.frozen-1e-8)));
    return m;
  }

  await use('[data-skill="6"]');await use('[data-skill="1"]');
  await page.waitForSelector('#hero-effects [data-effect="summons"]');
  await target(center);
  const r=await page.locator('#fire').boundingBox();
  const button={x:r.x+r.width/2,y:r.y+r.height/2};
  const outside={x:viewport.width/2,y:viewport.height/2};
  const cdp=mobile?await page.context().newCDPSession(page):null;
  const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
  if(mobile)await touch('touchStart',button);
  else await page.keyboard.down('a');
  await page.waitForSelector('#fire[data-auto="true"]');
  await page.waitForFunction(()=>window.shots.length>=2);
  await target(near);
  const held=await capture('auto');
  assert(held.shots.every(s=>s.id===near&&s.damage>0),'staff did not hit the nearest off-centre orc');

  if(mobile)await touch('touchMove',outside);
  else await page.mouse.move(outside.x,outside.y);
  await page.evaluate(id=>{window.fixtureGame.enemies.find(e=>e.id===id).hp=1;},near);
  await target(next);
  await page.waitForFunction(id=>window.shots.some(s=>s.id===id&&s.damage>0),next);
  if(mobile)await touch('touchEnd');
  else await page.keyboard.up('a');
  await target(center);
  const released=await page.evaluate(inspect);
  assert(!released.auto);assert.deepEqual(released.camera,camera);
  assert(await page.evaluate(id=>!window.fixtureGame.enemies.some(e=>e.id===id&&e.hp>0),near));
  await page.waitForFunction(tick=>window.fixtureGame.clock.tick>=tick+18,released.tick);
  assert.equal(await page.evaluate(()=>window.shots.length),released.shots.length,'staff kept firing after release');

  await use('#tools button:nth-child(2)');
  await page.waitForSelector('#fire.equipped');await use('#fire');
  await page.waitForSelector('#target-effects [data-effect="frozen"]');
  await capture('effects');
  await use('#pause');await page.waitForSelector('#cover:visible');
  const paused=await page.evaluate(inspect);
  assert(paused.frozen>0&&paused.enemy.frozen);
  await page.waitForTimeout(1100);
  assert.deepEqual(await page.evaluate(inspect),paused,'effect countdown advanced while paused');
  await use('#resume');
  await page.waitForSelector('#target-effects [data-effect="frozen"]',{state:'hidden'});
  await page.waitForFunction(id=>window.fixtureGame.enemies.find(e=>e.id===id)?.frozen===0,center);
  await page.waitForFunction(life=>window.fixtureGame.magic.summons[0].life<life-1,paused.life);
  const expired=await capture('expired');
  assert(+expired.hero.summons<+paused.hero.summons,'summon countdown did not resume');
  if(mobile)await page.setViewportSize({width:568,height:320});
  await page.evaluate(id=>{
    const g=window.fixtureGame,e=g.enemies.find(o=>o.id===id);
    for(const index of [2,3,5]){
      g.hero.mp=g.jaina.maxMp;
      if(!g.magic.cast(index,e,e))throw Error('Failed to cast '+index);
    }
  },center);
  await page.waitForSelector('#target-effects [data-effect="frozen"]');
  const stacked=await capture('stacked');
  assert.equal(stacked.hero.drain,stacked.enemy.drained);
  const layout=await page.evaluate(()=>{
    const rect=s=>({selector:s,...document.querySelector(s).getBoundingClientRect().toJSON()});
    return {w:innerWidth,h:innerHeight,rows:['#hero-effects','#target-effects'].map(rect),
      controls:['#map','#stick','#combat-wheel','#jaina-open','#tools','[data-skill="5"]'].map(rect)};
  });
  for(const a of layout.rows){
    assert(a.left>=0&&a.right<=layout.w&&a.top>=0&&a.bottom<=layout.h,a.selector+' is clipped');
    for(const b of layout.controls){
      assert(!b.width||a.left>=b.right||b.left>=a.right||a.top>=b.bottom||b.top>=a.bottom,a.selector+' overlaps '+b.selector);
    }
  }
  await use('[data-skill="6"]');
  await page.waitForSelector('#hero-effects [data-effect="shield"]',{state:'hidden'});
  // Hold across an empty lane. Only the intermission is shortened, by the fixture.
  await page.evaluate(()=>{
    const g=window.fixtureGame;
    g.remaining=0;g.enemies.length=0;
  });
  await page.waitForSelector('#hud[data-phase="break"]');
  const rect=await page.locator('#fire').boundingBox();
  const press={x:rect.x+rect.width/2,y:rect.y+rect.height/2};
  if(mobile)await touch('touchStart',press);
  else{await page.mouse.move(press.x,press.y);await page.mouse.down();}
  await page.waitForSelector('#fire[data-auto="true"]');
  const last=await page.evaluate(()=>{
    window.fixtureGame.rest=.3;
    return window.shots.length;
  });
  await page.waitForFunction(()=>window.fixtureGame.enemies.length>0);
  await page.evaluate(n=>{
    const g=window.fixtureGame;
    if(g.nearestEnemy()||window.shots.length!==n)throw Error('Shot beyond attack range');
    g.hero.z=-25;
  },last);
  await page.waitForFunction(n=>window.shots.length>n,last);
  const first=await page.evaluate(n=>window.shots[n],last);
  assert(first.id&&first.damage>0,'staff fired while there was no target');
  if(mobile)await touch('touchCancel');
  else{
    await page.keyboard.press('p');
    await page.waitForSelector('#cover:visible');
    await page.mouse.up();await use('#resume');
  }
  await page.waitForSelector('#fire[data-auto="false"]');
  const stop=await page.evaluate(inspect);
  await page.waitForFunction(t=>window.fixtureGame.clock.tick>=t+18,stop.tick);
  assert.equal(await page.evaluate(()=>window.shots.length),stop.shots.length,'auto fire stuck after cancellation');
  console.log(mode,'next wave and',mobile?'touchCancel':'pause and resume','passed');
  assert.deepEqual(pageErrors,[]);assert.deepEqual(consoleErrors,[]);
}

const browser=await chromium.launch({executablePath:process.env.XHERO_CHROMIUM_PATH,args:['--enable-unsafe-swiftshader']});
try{
  for(const [mode,width,height] of views){
    const mobile=mode==='mobile',viewport={width,height};
    const page=await browser.newPage({viewport,hasTouch:mobile,isMobile:mobile});
    const pageErrors=[],consoleErrors=[];
    page.setDefaultTimeout(15000);
    page.on('pageerror',e=>pageErrors.push(e.message));
    page.on('console',m=>{if(m.type()==='error')consoleErrors.push(m.text());});
    page.on('response',r=>{if(r.status()>=400)consoleErrors.push([r.url(),r.status()]);});
    try{await exercise(page,mode,viewport,consoleErrors,pageErrors);}
    catch(error){
      console.error(mode,consoleErrors,pageErrors,await page.evaluate(inspect).catch(()=>null));
      await page.screenshot({path:dir+'/'+mode+'-error.png'});
      throw error;
    }finally{await page.close();}
  }
}finally{await browser.close();}
