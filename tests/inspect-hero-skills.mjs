import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.XHERO_CHROMIUM_PATH?'playwright-core':'playwright');
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {manual,catalog,spells,upgrades} from '../src/hero-catalog.ts';
const url=process.argv[2]||'http://127.0.0.1:4194/';
const dev=url.includes('4194');
const runId=(dev?'skills-':'skills-prod-')+Date.now(),dir='artifacts/'+runId+'/';
console.log(dir);
mkdirSync(dir,{recursive:true});
const common=['selection','book','first','spell','after','swap'];
const states={
 desktop:[...common,'wave',...(dev?['mirror','spin0','spin1','spin2','spin3']:[])],
 mobile:[...common,'landscape',...(dev?['wolf','upgraded']:[])]
};
const captures=Object.entries(states).flatMap(([mode,list])=>list.map(state=>({mode,state,report:dir+mode+'-'+state+'.json'})));
writeFileSync(dev?'artifacts/skills-evidence.json':'artifacts/skills-prod-evidence.json',JSON.stringify({version:1,runId,captures}));
const browser=await chromium.launch({executablePath:process.env.XHERO_CHROMIUM_PATH,headless:true,args:['--enable-unsafe-swiftshader','--no-first-run']});
const errors=[];
try{
for(const mode of ['desktop','mobile']){
 const mobile=mode==='mobile',first=mobile?'Nbst':'Obla',second=mobile?'H008':'Hjai';
 const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1366,height:768},hasTouch:mobile,isMobile:mobile});
 page.setDefaultTimeout(20000);
 page.on('pageerror',e=>{console.error(e);errors.push(String(e))});
 page.on('console',m=>{if(m.type()==='error'){console.error(m.text());errors.push(m.text())}});
 page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
 if(dev)await page.route(/\/src\/campaign-main\.ts(\?|$)/,async route=>{
   const response=await route.fetch(),text=await response.text();
   assert(text.includes('new Battle(pair, difficulty, random)'));
   await route.fulfill({response,body:text.replace('new Battle(pair, difficulty, random)','(window.testBattle = new Battle(pair, difficulty, random))')});
 });
 const act=s=>mobile?page.tap(s):page.click(s);
 const pick=id=>act('#draft-field [data-id="'+id+'"]');
 async function snap(state){
   const name=dir+mode+'-'+state;
   const info=await page.evaluate(()=>({
     hero:document.querySelector('#cp')?.dataset.hero,draws:document.querySelector('#viewport').dataset.draws,
     triangles:document.querySelector('#viewport').dataset.triangles,
     spells:[...document.querySelectorAll('#cp-spells button')].map(b=>b.title),
     overflow:[...document.querySelectorAll('dialog[open] section,.draft-data strong,#cp-name,.skill-heading')].filter(el=>el.clientWidth&&el.scrollWidth-el.clientWidth>2).map(e=>e.textContent.slice(0,40))
   }));
   console.log(mode,state,info.hero,info.draws,info.overflow);
   const screenshotPath=name+'.png';
   const png=await page.screenshot({path:screenshotPath});
   const colors=await page.evaluate(async encoded=>{
     const img=new Image();
     img.src='data:image/png;base64,'+encoded;
     await img.decode();
     const ctx=document.createElement('canvas').getContext('2d');
     ctx.drawImage(img,0,0,128,96);
     return new Set(new Uint32Array(ctx.getImageData(0,0,128,96).data.buffer)).size;
   },png.toString('base64'));
   const ok=colors>100&&+info.draws>0&&+info.triangles>5000&&!info.overflow.length&&!errors.length;
   writeFileSync(name+'.json',JSON.stringify({mode,state,runId,requestedState:state,appliedState:state,viewport:page.viewportSize(),
     screenshotPath,pageErrors:errors,result:{ok,metrics:{...info,colors}}},null,2));
   assert(ok,JSON.stringify(info));
 }
 await page.goto(url);
 if(mobile)await act('#display-continue');
 await act('[data-difficulty="normal"]');
 await page.waitForSelector('#draft-field button');
 await page.waitForFunction(()=>document.querySelector('#loading').hidden);
 await page.evaluate(()=>document.fonts.ready.then(()=>true));
 for(const selector of ['body','#draft-mode','#extreme-level']){
   assert.match(await page.locator(selector).evaluate(el=>getComputedStyle(el).fontFamily),/^Roboto\b/);
 }
 const count=await page.evaluate(()=>[...document.querySelectorAll('#draft-field button')].filter(b=>{
   const r=b.getBoundingClientRect();return b===document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)
 }).length);assert.equal(count,27);
 await snap('selection');
 if(!mobile){
   await page.evaluate(({manual,catalog})=>{
     for(const id of manual){
       document.querySelector('#draft-list [data-id="'+id+'"]').dispatchEvent(new Event('pointerenter'));
       document.querySelector('#draft-details').click();
       const slots=[...document.querySelectorAll('#draft-book article')].map(b=>b.dataset.skill);
       if(slots.length!==6||slots.slice(0,5).join()!=catalog[id].slots.join()||!catalog[id].level20.includes(slots[5]))throw Error(id+slots.join());
       document.querySelector('#draft-book button').click();
     }
   },{manual,catalog});
 }
 await pick(first);await act('#draft-details');await snap('book');
 await act('#draft-book button');await pick(second);
 if(mobile){await page.setViewportSize({width:844,height:390});await page.waitForTimeout(200);await snap('landscape')}
 await act('#draft-action button');
 const verify=async id=>{
   await page.waitForSelector('#cp[data-hero="'+id+'"]');
   const labels=await page.locator('#cp-spells button').evaluateAll(buttons=>buttons.map(b=>b.title));
   assert.deepEqual(labels.slice(0,5).map(s=>s.split(' · ')[0]),catalog[id].slots.map(code=>spells[code].name));
 };
 await verify(first);
 await act(mobile?'#cp-vitals':'#cp-stats');await snap('first');
 await act('#cp-close');
 await act('#cp-learn');
 await page.waitForSelector('#cp-spells.upgrading button.cp-learn');
 const firstSlot='#cp-spells button:first-child';
 assert.equal(await page.textContent(firstSlot+' b'),'+');
 assert.match(await page.textContent(firstSlot+' i'),/^○+$/);
 assert.equal(await page.textContent('#cp-spells button:last-child b'),'C20');
 if(!mobile){
   await page.keyboard.press('d');
   assert.equal(await page.textContent('#cp-learn b'),'1');
   await page.keyboard.press('Escape');
   await page.waitForSelector('#cp-learn[aria-pressed="false"]');
   await act('#cp-learn');
 }
 await act(firstSlot);
 await page.waitForSelector('#cp-spells:not(.upgrading) button.learned');
 assert.match(await page.textContent(firstSlot+' i'),/^●○*$/);
 await act('#cp-spells button:first-child');await snap('spell');
 await page.waitForTimeout(250);await snap('after');
 if(dev&&!mobile){
   await page.evaluate(()=>{testBattle.game.dual.levelEvent(20);testBattle.hero.increase(500);});
   for(const key of ['e','r']){
     await act('#cp-learn');
     await page.waitForSelector('#cp-spells.upgrading button.cp-learn');
     assert.equal(await page.textContent('#cp-spells button:last-child b'),'MAX');
     await page.keyboard.press(key);
     await page.waitForSelector('#cp-learn[aria-pressed="false"]');
     assert.equal(await page.isVisible('#cp-panel'),false);
   }
   await page.keyboard.press('e');await page.waitForTimeout(250);await snap('mirror');
   await page.keyboard.press('r');
   for(let n=0;n<4;n++){await snap('spin'+n);await page.waitForTimeout(60);}
 }
 if(dev&&mobile){
   await page.evaluate(()=>{testBattle.game.dual.levelEvent(20);testBattle.hero.increase(500);});
   await act('#cp-spells [data-skill="A02W"]');
   await page.waitForFunction(()=>testBattle.hero.model==='pet:wolf');
   await snap('wolf');
 }
 if(mobile)await act('#cp-swap');else await page.keyboard.press('Tab');
 if(!mobile||!dev)await verify(second);
 else await page.waitForSelector('#cp[data-hero="'+second+'"]');
 await snap('swap');
 if(dev&&mobile){
   await page.waitForSelector('#cp-spells [data-skill="A03B"]');
   assert.deepEqual(await page.locator('#cp-spells button').evaluateAll(bs=>bs.slice(0,5).map(b=>b.dataset.skill)),upgrades);
   await act(mobile?'#cp-vitals':'#cp-stats');await snap('upgraded');await act('#cp-close');
 }else if(!mobile){
   await act(mobile?'#cp-vitals':'#cp-stats');await act('[data-act=learn0]');await act('#cp-close');
   await page.keyboard.press('q');await snap('wave');
 }
 await page.close();
}
assert.deepEqual(errors,[]);
}finally{await browser.close()}
