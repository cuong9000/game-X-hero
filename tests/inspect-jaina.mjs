import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
const {chromium}=createRequire(import.meta.url)('playwright');
const base=process.env.XHERO_URL||'http://127.0.0.1:4194/';
const runId='jaina-'+Date.now(),dir='artifacts/'+runId;
const json=(name,x)=>writeFileSync(name,JSON.stringify(x,null,2));
mkdirSync(dir,{recursive:true});
const captures=['desktop','mobile'].flatMap(mode=>['ready','book','summon','level','wave'].map(state=>({mode,state,report:dir+'/'+mode+'-'+state+'.json'})));
json('artifacts/jaina-evidence.json',{version:1,runId,captures});
console.log(dir);
const browser=await chromium.launch({executablePath:process.env.XHERO_CHROMIUM_PATH,args:['--enable-unsafe-swiftshader']});
try{
for(const mode of ['desktop','mobile']){
  const mobile=mode==='mobile',viewport=mobile?{width:844,height:390}:{width:1366,height:768};
  const p=await browser.newPage({viewport,hasTouch:mobile,isMobile:mobile});
  p.setDefaultTimeout(10000);
  const pageErrors=[],consoleErrors=[];
  p.on('pageerror',e=>{pageErrors.push(e.message);console.error(e);});
  p.on('console',m=>{if(m.type()==='error'){consoleErrors.push(m.text());console.error(m.text().slice(0,400));}});
  p.on('response',r=>{if(r.status()>=400)consoleErrors.push([r.url(),r.status()]);});
  const click=s=>mobile?p.tap(s):p.click(s);
  const press=key=>p.keyboard.press(key);
  const open=async()=>{if(mobile)await click('#jaina-open');else await press('k');await p.waitForSelector('#jaina-panel[open]');};
  const close=async()=>{if(mobile)await click('#jaina-close');else await press('Escape');await p.waitForSelector('#jaina-panel',{state:'hidden'});await p.waitForTimeout(110);};
  const learn=i=>click('[data-learn="'+i+'"]');
  const cast=(key,i)=>mobile?click('[data-skill="'+i+'"]'):press(key);
  const shot=async state=>{
    const screenshotPath=dir+'/'+mode+'-'+state+'.png';
    await p.screenshot({path:screenshotPath});
    const metrics=await p.evaluate(()=>{
      const canvas=document.querySelector('#viewport');
      return {phase:document.querySelector('#hud').dataset.phase,level:document.getElementById('jaina-level').textContent,
        skills:[...document.querySelectorAll('#jaina-actions button')].map(el=>el.textContent.replace(/\s+/g,' ').trim()),book:document.getElementById('jaina-panel').open,
        ...canvas.dataset};
    });
    const appliedState=metrics.book?'book':metrics.phase==='ready'?'ready':metrics.skills[0].match(/\d+s/)?'wave':
      /Cấp ([2-9]|\d\d)/.test(metrics.level)?'level':metrics.skills[1].match(/\d+s/)?'summon':'unverified';
    const ok=Number(metrics.triangles)>5000&&Number(metrics.draws)>0&&state===appliedState;
    json(dir+'/'+mode+'-'+state+'.json',{mode,state,runId,requestedState:state,appliedState,screenshotPath,viewport,consoleErrors,pageErrors,result:{ok,metrics}});
    console.log(mode,state,metrics.level,metrics.skills,metrics.draws);
    assert(ok);assert.deepEqual(pageErrors,[]);assert.deepEqual(consoleErrors,[]);
  };
  try{
    await p.goto(base,{waitUntil:'networkidle'});
    await p.waitForSelector('#loading',{state:'hidden'});
    await shot('ready');await open();
    assert.equal(await p.locator('[data-learn]').count(),5);
    assert(await p.locator('[data-learn="2"]').isDisabled());
    await shot('book');
    if(mobile){
      const cdp=await p.context().newCDPSession(p);
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:350,y:297}]});
      for(const y of [257,215,190,150,115,80])await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:350,y}]});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await p.waitForTimeout(400);
      assert(await p.locator('#jaina-panel').evaluate(d=>d.scrollTop>10),'touch scrolling');
      await p.screenshot({path:dir+'/touch-book-bottom.png'});
      await p.locator('#jaina-panel').evaluate(d=>d.scrollTop=0);
    }
    await learn(1);
    assert(await p.locator('[data-learn="0"]').isDisabled());await close();
    await cast('s',6);await cast('w',1);
    await p.waitForSelector('#hud[data-phase=fight]');
    await p.waitForTimeout(390);
    await shot('summon');
    if(!mobile){await p.mouse.move(683,384);await p.mouse.down();await p.waitForTimeout(680);await p.mouse.up();}
    else{await click('#fire');}
    await p.waitForFunction(()=>!document.querySelector('#jaina-level').textContent.startsWith('Cấp 1 '),null,{timeout:18000});
    await shot('level');await open();
    const old=await p.textContent('#jaina-level');
    await learn(0);await p.waitForTimeout(530);
    assert.equal(await p.textContent('#jaina-level'),old);
    await close();
    await p.waitForSelector('[data-skill="0"]:enabled',{timeout:10000});
    await cast('q',0);
    await p.waitForTimeout(240);
    await shot('wave');
    if(!mobile)await press('p');else await click('#pause');
    await p.waitForSelector('#cover:visible');await click('#restart');
    await p.waitForSelector('#hud[data-phase=ready]');
    assert.match(await p.textContent('#jaina-level'),/Cấp 1 · 0 /);
    assert(await p.locator('[data-skill="1"]').isDisabled());
    assert.deepEqual(pageErrors,[]);assert.deepEqual(consoleErrors,[]);
  }catch(error){
    await p.screenshot({path:dir+'/'+mode+'-error.png'});throw error;
  }finally{await p.close();}
}
}finally{await browser.close();}
