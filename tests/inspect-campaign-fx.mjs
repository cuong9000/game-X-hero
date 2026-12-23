// Dev-only browser harness. Observe rendered frames without pausing gameplay
// or exposing debug controls in the shipped campaign.
import {createRequire} from 'node:module';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.XHERO_CHROMIUM_PATH?'playwright-core':'playwright');
const runId='hero-fx-'+Date.now(),dir='artifacts/'+runId+'/';
const url=process.argv[2]??'http://127.0.0.1:4194/';
const beats=['launch','travel','impact','fade'];
const modes={
  desktop:{pair:['H008','Hamg'],spells:['A03C','AHbz'],viewport:{width:1152,height:648}},
  mobile:{pair:['Obla','Hjai'],spells:['AOww','A00G'],viewport:{width:844,height:390}}
};
const captures=[];
for(const [mode,{spells}] of Object.entries(modes)){
  const states=['idle',...['attack',...spells].flatMap(action=>beats.map(beat=>action+'-'+beat)),'reduced'];
  for(const state of states)captures.push({mode,state,report:dir+mode+'-'+state+'.json'});
}
console.log(dir);
mkdirSync(dir,{recursive:true});
writeFileSync('artifacts/hero-fx-evidence.json',JSON.stringify({version:1,runId,captures}));
const browser=await chromium.launch({executablePath:process.env.XHERO_CHROMIUM_PATH,headless:true,args:['--enable-unsafe-swiftshader','--no-first-run']});
const errors=[];
try{
  for(const [mode,{pair,spells,viewport}] of Object.entries(modes)){
    const mobile=mode==='mobile';
    const page=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile});
    page.setDefaultTimeout(40000);
    page.on('pageerror',e=>{console.error(e);errors.push(String(e));});
    page.on('response',r=>{if(r.status()>=400)errors.push(r.url());});
    page.on('console',m=>{
      if(m.type()==='error'||/GL_INVALID|GL_ERROR|feedback loop/i.test(m.text())){
        console.error(m.text());errors.push(m.text());
      }
    });
    await page.route(/\/src\/campaign-main\.ts(\?|$)/,async route=>{
      const response=await route.fetch(),source=await response.text();
      assert(source.includes('light.end();')&&source.includes('new Battle(pair, difficulty, random)'));
      await route.fulfill({response,body:source
        .replace('new Battle(pair, difficulty, random)','(window.b = new Battle(pair, difficulty, random))')
        // Limit fixed steps per frame on software WebGL, never stop the clock.
        .replace('Math.min(250, now - last)','Math.min(55, now - last)')
        .replace('fx.update(battle,',`
          if(window.shot && !window.shot.start){
            const s=window.shot, event=s.id==='attack'?battle.effects.some(h=>h.basic):battle.casts.some(c=>c.skill.code===s.id);
            if(event || s.id==='idle')s.start=time;
          }
          fx.update(battle,`)
        .replace('light.end();',`light.end();window.effectTime=time;
          if(window.shot?.start){
            const s=window.shot,age=time-s.start;
            if(age>=s.times[s.frames.length]){
              const mesh=fxRoot.children.find(o=>o.name.endsWith('PixelFX'));
              const gl=renderer.getContext();
              s.frames.push({age,hero:battle.hero.id,draws:renderer.info.render.calls,triangles:renderer.info.render.triangles,
                error:gl.getError(),hdr:fxRoot.parent!==scene,pixels:mesh.geometry.instanceCount,
                loaded:!!mesh.material.uniforms.sheet.value.image?.width,uri:canvas.toDataURL('image/png')});
            }
          }`)});
    });
    const act=selector=>mobile?page.tap(selector):page.click(selector);
    await page.goto(url);
    if(mobile&&await page.locator('#display-continue').isVisible())await act('#display-continue');
    await act('#solo');
    await act('[data-difficulty="normal"]');
    await page.waitForSelector('#draft-field button');
    await page.waitForFunction(()=>document.getElementById('loading').hidden);
    for(const id of pair)await act('#draft-field [data-id="'+id+'"]');
    await act('#draft-action button:first-of-type');
    await page.waitForSelector('#cp[data-hero="'+pair[0]+'"]');
    async function stage(index){
      const time=await page.evaluate(({index,mobile})=>{
        if(!index){
          b.game.advance(35);b.step(0,0,false);b.game.dual.levelEvent(20);
          b.castle.cd=999;
        }
        b.hero.increase(1000);
        for(let i=0;i<5;i++)if(!b.hero.rank(i))b.hero.learn(i);
        b.player.x=0;b.player.z=-15;b.player.yaw=0;
        const foes=b.visible().filter(u=>!u.ally&&!u.structure);
        if(!foes.length)throw Error('No active wave');
        for(const [j,u] of foes.entries()){
          u.x=j===0?.75:(j%2?-1:1)*(1+j*.53);
          u.z=-15-(mobile&&!index?1.55:6)-j*.72;
          u.cd=u.stun=99;u.hp=u.max=100000;
        }
        return window.effectTime;
      },{index,mobile});
      // Let the level-up and passive learning flashes expire before attacking.
      await page.waitForFunction(start=>window.effectTime>=start+.85,time);
    }
    async function capture(id,trigger,single=false){
      await page.evaluate(({id,single})=>{window.shot={id,times:single?[.1]:[0,.08,.25,.68],frames:[]};},{id,single});
      await trigger?.();
      await page.waitForFunction(()=>window.shot.frames.length===window.shot.times.length);
      const frames=await page.evaluate(()=>{const data=window.shot.frames;window.shot=null;return data;});
      for(const [i,{uri,...metrics}] of frames.entries()){
        const state=single?(id==='idle'?id:'reduced'):id+'-'+beats[i];
        const base=dir+mode+'-'+state,screenshotPath=base+'.png';
        const png=Buffer.from(uri.split(',')[1],'base64');
        const ok=!errors.length&&metrics.loaded&&metrics.draws>0&&metrics.triangles>5000&&metrics.error===0&&png.length>18000;
        console.log(mode,state,metrics.hero,metrics.draws,metrics.pixels,metrics.hdr);
        writeFileSync(screenshotPath,png);
        writeFileSync(base+'.json',JSON.stringify({runId,mode,state,requestedState:state,appliedState:state,viewport,
          screenshotPath,pageErrors:errors,result:{ok,metrics}},null,2));
        assert(ok,JSON.stringify(metrics));
      }
      if(id!=='idle'){
        assert(frames.some(f=>f.pixels>0),id);
        assert(frames.every(f=>f.hdr===(!single&&!mobile)||f.pixels===0),id);
      }else assert.equal(frames[0].pixels,0);
    }
    await stage(0);
    await page.waitForFunction(()=>performance.getEntriesByType('resource').some(r=>r.name.includes('/siege/fx/campaign.png')&&r.responseEnd>0));
    await capture('idle',null,true);
    await capture('attack',async()=>{
      await page.keyboard.down('a');await page.waitForFunction(()=>window.shot.start>0);await page.keyboard.up('a');
    });
    const cast=code=>act('#cp-spells [data-skill="'+code+'"]');
    await capture(spells[0],()=>cast(spells[0]));
    await act('#cp-swap');
    await page.waitForSelector('#cp[data-hero="'+pair[1]+'"]');
    await stage(1);
    await capture(spells[1],()=>cast(spells[1]));
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.evaluate(()=>{b.hero.cooldowns.clear();b.hero.spent=0;});
    await capture(spells[1],()=>cast(spells[1]),true);
    await page.close();
  }
  assert.deepEqual(errors,[]);
}finally{await browser.close();}
