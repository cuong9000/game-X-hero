// Run against the Vite dev server. Only the intercepted page exposes a
// simulation handle and a sample of live bones to the test.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdirSync,writeFileSync} from 'node:fs';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.XHERO_CHROMIUM_PATH?'playwright-core':'playwright');
const runId='hero-art-'+Date.now(),dir='artifacts/'+runId+'/';
const views=[
  ['desktop',1440,900,'Hamg','Emoo'],
  ['laptop',1366,768,'H000','Hvwd'],
  ['mobile',390,844,'Emoo','Hjai']
];
const states=['court','list','book','mounted','motion','swap','ranger'];
function captureName(view,state){
  return {mode:view==='mobile'?'mobile':'desktop',state:view==='laptop'?state+'-1366':state};
}
const captures=views.flatMap(([view])=>states.map(state=>({...captureName(view,state),report:dir+view+'-'+state+'.json'})));
const save=(name,data)=>writeFileSync(name,JSON.stringify(data,null,2));
mkdirSync(dir,{recursive:true});
console.log(dir);
const artifacts=[dir+'stride.json',dir+'attack.json'];
save('artifacts/hero-art-evidence.json',{version:1,runId,captures,artifacts});
const browser=await chromium.launch({executablePath:process.env.XHERO_CHROMIUM_PATH,args:['--enable-unsafe-swiftshader']});
try{
 for(const [mode,width,height,first,second] of views){
  const touch=mode==='mobile',errors=[];
  const p=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch});
  const act=selector=>touch?p.tap(selector):p.click(selector);
  p.on('pageerror',e=>errors.push(String(e)));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url());});
  await p.route(/\/src\/campaign-main\.ts/,async route=>{
    const response=await route.fetch(),src=await response.text();
    const body=src.replace('new Battle(pair, difficulty, random)','(window.b=new Battle(pair, difficulty, random))')
      .replace('renderer.render(scene, camera);',`renderer.render(scene, camera);
        const figure=scene.getObjectByName(b.hero.id);
        const skeleton=figure?.children.find(n=>n.isSkinnedMesh)?.skeleton;
        window.lastArt={time,x:h.x,z:h.z,attack:h.attack,moving:h.moving,visible:!!figure?.visible,
          leg:skeleton?.getBoneByName('mount11')?.rotation.x,hand:skeleton?.getBoneByName('hand-1')?.rotation.x,
          targetHp:b.target()?.hp};
        if(window.motion)window.motion.push(window.lastArt);`);
    await route.fulfill({response,body});
  });
  async function snap(state){
    const key=dir+mode+'-'+state,screenshotPath=key+'.png';
    await p.screenshot({path:screenshotPath});
    const metrics=await p.evaluate(()=>({
      hero:document.querySelector('#cp')?.dataset.hero,
      ...document.querySelector('#viewport').dataset, ...window.lastArt,
      overflow:[...document.querySelectorAll('#draft-book[open],#draft-book section,#draft-book .draft-profile,#draft-list')]
        .filter(el=>el.clientWidth&&el.scrollWidth-el.clientWidth>2).map(el=>el.tagName)
    }));
    const ok=!errors.length&&!metrics.overflow.length&&+metrics.triangles>5000;
    console.log(mode,state,metrics.hero,metrics.triangles,metrics.leg,metrics.overflow,errors);
    const entry=captureName(mode,state);
    save(key+'.json',{runId,...entry,requestedState:entry.state,appliedState:entry.state,screenshotPath,
      viewport:p.viewportSize(),pageErrors:errors,result:{ok,metrics}});
    assert(ok);
  }
  await p.goto(process.env.XHERO_URL||'http://127.0.0.1:4194/');
  if(touch)await act('#display-continue');
  await act('#solo');
  await p.waitForSelector('#draft-field button');
  await act('[data-difficulty="normal"]');
  await snap('court');
  await act('#draft-view');
  const urls=await p.evaluate(async()=>{
    const list=[...document.querySelectorAll('#draft-list button')];
    const urls={};
    for(const btn of list){
      const item=btn.querySelector('.hero-icon');
      const url=getComputedStyle(item).backgroundImage.split('"')[1];
      urls[btn.dataset.id]=url;
    }
    await Promise.all([...new Set(Object.values(urls))].map(src=>{
      const img=new Image();img.src=src;return img.decode();
    }));
    return urls;
  });
  assert.equal(Object.keys(urls).length,27);
  assert.equal(new Set(Object.values(urls)).size,27);
  for(const [id,url] of Object.entries(urls))assert(url.endsWith('/siege/champions/'+id+'.webp'),id);
  await snap('list');
  await act('#draft-list [data-id="Hvwd"]');
  await act('#draft-details');
  await p.waitForSelector('#draft-book[open] .hero-figure');
  assert((await p.locator('.hero-figure span').evaluate(n=>n.style.backgroundImage)).includes('Hvwd-full.webp'));
  await snap('ranger');
  await act('#draft-book button');
  await act('#draft-list [data-id="Hvwd"]');
  await act('#draft-list [data-id="'+first+'"]');
  await act('#draft-details');
  await p.waitForSelector('#draft-book[open] .hero-figure');
  assert((await p.locator('.hero-figure span').evaluate(n=>n.style.backgroundImage)).includes(first+'-full.webp'));
  await snap('book');
  await act('#draft-book button');
  await act('#draft-view');
  await act('#draft-field [data-id="'+second+'"]');
  if(touch)await p.setViewportSize({width:844,height:390});
  await act('#draft-action button:not(#draft-random)');
  const verify=async id=>{
    await p.waitForFunction(id=>document.querySelector('#cp')?.dataset.hero===id&&window.lastArt?.visible,id);
    const icon=await p.locator('#cp-face .hero-icon').evaluate(el=>getComputedStyle(el).backgroundImage);
    assert(icon.includes(urls[id]));
    assert.equal(await p.evaluate(()=>Number.isFinite(lastArt.leg)),['Hamg','Emoo','H000','H007'].includes(id));
  };
  await verify(first);await snap('mounted');
  await p.evaluate(()=>window.motion=[]);
  await p.keyboard.down('ArrowUp');
  // Frame rate varies across devices. Sample both halves of a stride before stopping.
  await p.waitForFunction(()=>motion.filter(f=>f.moving).length>=9&&
    motion.some(f=>f.leg>.1)&&motion.some(f=>f.leg<-.1));
  await snap('motion');
  await p.keyboard.up('ArrowUp');
  await p.waitForFunction(()=>motion.slice(-3).every(f=>!f.moving));
  const stride=await p.evaluate(()=>window.motion);
  assert(stride.some(f=>f.leg>.1)&&stride.some(f=>f.leg<-.1));
  if(mode==='desktop'){
    save(artifacts[0],stride);
    await p.evaluate(()=>{
      while(b.game.time<350)b.step(0,0,false);
      for(let i=0;i<350&&b.gap(b.target())>450;i++)b.step(-1,.23,false);
      b.player.yaw=Math.atan2(b.player.x-b.target().x,b.player.z-b.target().z);
      window.motion=[];
    });
    await p.keyboard.down('a');
    await p.waitForFunction(()=>motion.some(f=>f.attack>0));
    await p.keyboard.up('a');
    await p.waitForFunction(()=>motion.some(f=>f.attack>0)&&motion.slice(-4).every(f=>!f.attack));
    const attack=await p.evaluate(()=>motion);
    save(artifacts[1],attack);
    assert(attack.some(f=>Math.abs(f.hand)>.1));
  }
  if(touch)await act('#cp-swap');else await p.keyboard.press('Tab');
  await verify(second);await snap('swap');
  await p.close();
 }
}finally{await browser.close()}
