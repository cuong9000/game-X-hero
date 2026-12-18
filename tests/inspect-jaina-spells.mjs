// Accelerated access to late-game states is scoped to this Playwright test page.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdirSync,writeFileSync} from 'node:fs';
const {chromium}=createRequire(import.meta.url)('playwright');
const runId='jaina-spells-'+Date.now(),dir='artifacts/'+runId;
const json=(name,x)=>writeFileSync(name,JSON.stringify(x,null,2));
mkdirSync(dir,{recursive:true});
const states=['drain','surge','rain'];
const captures=['desktop','mobile'].flatMap(mode=>states.map(state=>({mode,state,report:dir+'/'+mode+'-'+state+'.json'})));
json('artifacts/jaina-spells.json',{version:1,runId,captures,artifacts:[dir+'/spells.webm']});
console.log(dir);
const browser=await chromium.launch({executablePath:process.env.XHERO_CHROMIUM_PATH,args:['--enable-unsafe-swiftshader']});
try{
for(const mode of ['desktop','mobile']){
  const mobile=mode==='mobile',viewport=mobile?{width:844,height:390}:{width:1366,height:768};
  const p=await browser.newPage({viewport,hasTouch:mobile,isMobile:mobile});
  const pageErrors=[],consoleErrors=[];
  p.on('pageerror',e=>{console.error(e);pageErrors.push(e.message);});
  p.on('console',m=>{if(m.type()==='error')consoleErrors.push(m.text());});
  await p.route(/\/src\/main\.ts(\?|$)/,async route=>{
    const response=await route.fetch();
    const source=await response.text();
    assert(source.includes('new Defense()'));
    await route.fulfill({response,body:source.replace('new Defense()','(window.fixtureGame=new Defense())')});
  });
  await p.goto('http://127.0.0.1:4194/',{waitUntil:'networkidle'});
  await p.evaluate(()=>{
    const g=window.fixtureGame;
    while(g.jaina.level<20)g.jaina.gain(g.jaina.nextXp);
    for(const i of [0,1,2,3,4])while(g.jaina.learn(i)){}
    g.hero.hp=g.jaina.maxHp-60;g.hero.mp=g.jaina.maxMp;
    for(const e of g.enemies){e.hp=e.max=1000;}
  });
  await p.waitForSelector('[data-skill="5"]:enabled');
  const boxes=await p.evaluate(()=>{
    const selectors=['#fire','#stick','#map','#tools','#wallet','#jaina-progress',
      ...Array.from(document.querySelectorAll('#jaina-actions button'),button=>'[data-skill="'+button.dataset.skill+'"]')];
    return selectors.map(s=>[s,document.querySelector(s).getBoundingClientRect().toJSON()]).filter(([,b])=>b.width>0);
  });
  for(const [i,[name,a]] of boxes.entries())for(const [other,b] of boxes.slice(i+1)){
    if([name,other].every(s=>s==='#fire'||s.startsWith('[data-skill'))){
      const distance=Math.hypot(a.x+a.width/2-b.x-b.width/2,a.y+a.height/2-b.y-b.height/2);
      assert(distance>=(a.width+b.width)/2,name+' overlaps '+other);
      continue;
    }
    assert(a.right<=b.left||a.bottom<=b.top||a.left>=b.right||a.top>=b.bottom,name+' overlaps '+other);
  }
  const cast=async(key,id)=>mobile?p.tap('[data-skill="'+id+'"]'):p.keyboard.press(key);
  if(!mobile)await p.evaluate(()=>{
    const stream=document.getElementById('viewport').captureStream(24);
    const recorder=window.recorder=new MediaRecorder(stream,{mimeType:'video/webm'});const parts=[];
    recorder.ondataavailable=e=>parts.push(e.data);
    window.video=new Promise(resolve=>recorder.onstop=()=>{
      const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);
      reader.readAsDataURL(new Blob(parts));
    });
    recorder.start();
  });
  for(const [state,key,id,ms] of [['drain','f',2,260],['surge','t',3,320],['rain','g',5,670]]){
    if(state==='rain')await p.evaluate(()=>{const g=window.fixtureGame;g.hero.mp=g.jaina.maxMp;});
    await cast(key,id);await p.waitForTimeout(ms);
    const metrics=await p.evaluate(()=>{
      const g=window.fixtureGame,m=g.magic;
      return {level:g.jaina.level,ranks:g.jaina.ranks,drain:!!m.link,surge:m.waves.some(w=>w.ultimate),rain:m.novas.length>0&&m.rainCooldown>0,
        frozen:g.enemies.filter(e=>e.frozen>0).length,mp:g.hero.mp,...document.querySelector('#viewport').dataset};
    });
    const screenshotPath=dir+'/'+mode+'-'+state+'.png';
    await p.screenshot({path:screenshotPath});
    const ok=metrics[state]&&+metrics.triangles>5000;
    json(dir+'/'+mode+'-'+state+'.json',{runId,mode,state,viewport,requestedState:state,appliedState:metrics[state]?state:null,
      fixture:'Level 20, all ranks, tough orcs, MP refilled before Rain',result:{ok,metrics},screenshotPath,consoleErrors,pageErrors});
    console.log(mode,state,metrics.mp,metrics.draws,metrics.frozen);
    assert(ok);assert.deepEqual(consoleErrors,[]);assert.deepEqual(pageErrors,[]);
    if(state==='drain')await p.waitForTimeout(850);
  }
  if(!mobile){
    await p.waitForTimeout(3000);
    const video=await p.evaluate(()=>{window.recorder.stop();return window.video;});
    writeFileSync(dir+'/spells.webm',Buffer.from(video,'base64'));
  }
  await p.close();
}
}finally{await browser.close();}
