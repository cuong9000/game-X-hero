// The level fixture and shot counter exist only in this intercepted Vite page.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdirSync,writeFileSync} from 'node:fs';
const {chromium}=createRequire(import.meta.url)('playwright');
const runId='wheel-'+Date.now(),dir='artifacts/'+runId;
const json=(name,x)=>writeFileSync(name,JSON.stringify(x,null,2));
const views=[
  ['desktop',1366,768,['ready','cooldown']],
  ['mobile',844,390,['ready','cooldown']],
  ['mobile',667,375,['ready-667']],
  ['mobile',568,320,['ready-568']],
];
const captures=views.flatMap(([mode,,,states])=>states.map(state=>({mode,state,report:dir+'/'+mode+'-'+state+'.json'})));
mkdirSync(dir,{recursive:true});
json('artifacts/wheel-evidence.json',{version:1,runId,captures,artifacts:captures.map(c=>c.report.replace('.json','-wheel.png'))});
console.log(dir);

async function measure(page,mobile){
  const layout=await page.evaluate(()=>{
    const buttons=[...document.querySelectorAll('#combat-wheel button')].map(button=>{
      const {left,top,width,height}=button.getBoundingClientRect(),x=left+width/2,y=top+height/2;
      return {key:button.id||button.querySelector('kbd')?.textContent,id:button.dataset.skill,
        x,y,r:width/2,height,hit:document.elementFromPoint(x,y)?.closest('button')===button};
    });
    const obstacles=['#map','#stick','#tools','#wallet','#jaina-progress'].map(selector=>({
      selector,...document.querySelector(selector).getBoundingClientRect().toJSON()
    })).filter(o=>o.width>0);
    return {buttons,obstacles,width:innerWidth,height:innerHeight};
  });
  const {buttons,obstacles,width,height}=layout;
  assert.equal(buttons.length,7);
  const fire=buttons.find(b=>b.key==='fire');
  assert(fire);
  const skills=buttons.filter(b=>b!==fire);
  assert.deepEqual(skills.map(b=>b.id+b.key).sort(),['0Q','1W','2E','3R','5D','6S']);
  let minGap=Infinity;
  for(const [i,a] of buttons.entries()){
    const {key,x,y,r}=a;
    assert(a.hit,key+' center is covered');
    assert(Math.abs(a.height-r*2)<1,key+' must be round');
    assert(!mobile||r>=22,key+' touch target is '+2*r+'px');
    assert(x>=r&&y>=r&&x+r<=width&&y+r<=height,key+' extends outside viewport');
    for(const b of buttons.slice(i+1)){
      const gap=Math.hypot(x-b.x,y-b.y)-r-b.r;
      assert(gap>=0,key+' overlaps '+b.key);
      minGap=Math.min(minGap,gap);
    }
    for(const o of obstacles){
      const dx=Math.max(0,o.left-x,x-o.right),dy=Math.max(0,o.top-y,y-o.bottom);
      assert(Math.hypot(dx,dy)>=r,key+' overlaps '+o.selector);
    }
  }
  assert(skills.every(b=>b.r<fire.r),'attack should be the largest control');
  assert(skills.some(b=>b.y<fire.y)&&skills.some(b=>b.y>fire.y),'skills should surround attack vertically');
  return {buttons,fire,minGap};
}

async function holdAttack(page,mobile,{x,y}){
  const cdp=mobile?await page.context().newCDPSession(page):null;
  const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
  const v=page.viewportSize(),outside={x:v.width/2,y:v.height/2};
  let stick;
  if(mobile){
    const r=await page.locator('#stick').boundingBox();
    stick={id:1,x:r.x+r.width*.75,y:r.y+r.height/2};
    await touch('touchStart',stick);
    await touch('touchStart',stick,{id:2,x,y});
  }else{await page.mouse.move(x,y);await page.mouse.down();}
  await page.waitForFunction(()=>window.shots>=1);
  if(mobile)await touch('touchMove',stick,{id:2,...outside});
  else await page.mouse.move(outside.x,outside.y);
  await page.waitForFunction(()=>window.shots>=2);
  if(mobile){
    assert(await page.evaluate(()=>window.fixtureGame.hero.moving),'cannot move while attacking');
    await touch('touchEnd');
  }
  else await page.mouse.up();
  const {shots,seconds}=await page.evaluate(()=>({shots:window.shots,seconds:window.fixtureGame.clock.seconds}));
  // Wait for two full attack periods in simulation time, even on a slow GPU.
  await page.waitForFunction(t=>window.fixtureGame.clock.seconds>=t+.55,seconds);
  assert.equal(await page.evaluate(()=>window.shots),shots,'attack continued after release');
  return shots;
}

async function useTools(page,mobile){
  const use=selector=>mobile?page.tap(selector):page.click(selector);
  const normal='#fire:not(.equipped)[aria-label^="Đánh thường"]';
  const before=await page.evaluate(()=>window.fixtureGame.traps.length);
  await use('#tools button:nth-child(3)');
  await page.waitForSelector('#fire.equipped[aria-label^="Đặt"]');
  await use('#fire');
  await page.waitForSelector(normal);
  assert.equal(await page.evaluate(()=>window.fixtureGame.traps.length),before+1);
  await use('#tools button:nth-child(2)');
  await page.waitForSelector('#fire.equipped[aria-label="Băng phong"]');
  await use('#fire');
  await page.waitForSelector(normal);
  assert(await page.evaluate(()=>window.fixtureGame.ice>0),'ice tool did not fire');
  console.log(mobile?'mobile':'desktop','trap and ice returned to normal attack');
}

const browser=await chromium.launch({executablePath:process.env.XHERO_CHROMIUM_PATH,args:['--enable-unsafe-swiftshader']});
try{
for(const [mode,width,height,states] of views){
  const mobile=mode==='mobile',viewport={width,height};
  const p=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile});
  p.setDefaultTimeout(12000);
  const consoleErrors=[],pageErrors=[];
  p.on('pageerror',e=>pageErrors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')consoleErrors.push(m.text());});
  p.on('response',r=>{if(r.status()>=400)consoleErrors.push([r.url(),r.status()]);});
  try{
    await p.route(/\/src\/main\.ts(\?|$)/,async route=>{
      const response=await route.fetch({maxRetries:2}),source=await response.text();
      assert(source.includes('new Defense()'));
      await route.fulfill({response,body:source.replace('new Defense()','(window.fixtureGame=new Defense())')});
    });
    await p.goto(process.env.XHERO_URL||'http://127.0.0.1:4194/',{waitUntil:'networkidle'});
    await p.waitForSelector('#loading',{state:'hidden'});
    assert.equal(await p.locator('#combat-wheel #fire').count(),1);
    assert.equal(await p.locator('#combat-wheel #jaina-actions button').count(),6);
    assert(await p.locator('[data-skill="5"]').isHidden());
    await p.evaluate(()=>{
      const g=window.fixtureGame;
      while(g.jaina.level<20)g.jaina.gain(g.jaina.nextXp);
      for(let i=0;i<5;i++)while(g.jaina.learn(i)){}
      g.hero.hp=g.jaina.maxHp;g.hero.mp=g.jaina.maxMp;
      for(const enemy of g.enemies)enemy.hp=enemy.max=2000;
      const shoot=g.shoot.bind(g);
      window.shots=0;
      g.shoot=(...args)=>{if(g.slot===0)window.shots++;return shoot(...args);};
    });
    await p.waitForSelector('#jaina-actions [data-skill="5"]:enabled');
    assert.equal(await p.locator('#jaina-actions button:enabled').count(),6);
    const layout=await measure(p,mobile);
    const left=Math.max(0,Math.floor(Math.min(...layout.buttons.map(b=>b.x-b.r)))-14);
    const top=Math.max(0,Math.floor(Math.min(...layout.buttons.map(b=>b.y-b.r)))-14);
    const clip={x:left,y:top,width:width-left,height:height-top};
    for(const state of states){
      const cooling=state==='cooldown';
      let shots=0;
      if(cooling){
        shots=await holdAttack(p,mobile,layout.fire);
        const cast=id=>mobile?p.tap('[data-skill="'+id+'"]'):p.click('[data-skill="'+id+'"]');
        await cast(6);
        await p.waitForFunction(()=>window.fixtureGame.magic.shield);
        assert.equal(await p.getAttribute('[data-skill="6"]','aria-pressed'),'true');
        await cast(6);
        await p.waitForFunction(()=>!window.fixtureGame.magic.shield);
        assert.equal(await p.getAttribute('[data-skill="6"]','aria-pressed'),'false');
        await cast(0);
        await p.waitForSelector('[data-skill="0"].cooling:disabled');
        await p.waitForFunction(()=>parseFloat(document.querySelector('[data-skill="0"]').style.getPropertyValue('--recovered'))>0);
        assert.match(await p.textContent('[data-skill="0"] span'),/^[1-8]s$/);
      }
      const stem=dir+'/'+mode+'-'+state,screenshotPath=stem+'.png';
      await p.screenshot({path:screenshotPath});
      await p.screenshot({path:stem+'-wheel.png',clip});
      const metrics=await p.evaluate(()=>{
        const g=window.fixtureGame;
        return {level:g.jaina.level,phase:g.phase,q:g.jaina.cooldowns[0],n:g.magic.shieldCooldown,
          shield:g.magic.shield,...document.getElementById('viewport').dataset};
      });
      const matched=cooling?metrics.phase==='fight'&&metrics.q>0&&metrics.n>0&&!metrics.shield&&shots>=2:
        metrics.phase==='ready'&&metrics.q===0&&metrics.n===0;
      const ok=matched&&metrics.level===20&&+metrics.triangles>5000&&+metrics.draws>0;
      json(stem+'.json',{runId,mode,state,viewport,requestedState:state,appliedState:matched?state:null,
        fixture:'Level 20, all ranks, full HP and MP, tough orcs',screenshotPath,consoleErrors,pageErrors,
        result:{ok,metrics:{...metrics,shots,...layout}}});
      console.log(mode,state,width,height,'gap',layout.minGap.toFixed(1),'shots',shots);
      assert(ok);assert.deepEqual(consoleErrors,[]);assert.deepEqual(pageErrors,[]);
    }
    if(states.includes('cooldown'))await useTools(p,mobile);
    assert.deepEqual(consoleErrors,[]);assert.deepEqual(pageErrors,[]);
  }catch(error){
    console.error(viewport,consoleErrors,pageErrors);
    await p.screenshot({path:dir+'/'+mode+'-'+width+'-error.png'});
    throw error;
  }finally{await p.close();}
}
}finally{await browser.close();}
