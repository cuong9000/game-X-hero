import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdirSync, writeFileSync} from 'node:fs';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.XHERO_CHROMIUM_PATH?'playwright-core':'playwright');
const url=process.env.XHERO_URL||'http://127.0.0.1:4194/';
const runId='campaign-'+Date.now(),dir='artifacts/'+runId;
const json=(name,value)=>writeFileSync(name,JSON.stringify(value,null,2));
const views=[['desktop',1366,768],['mobile',844,390]];
const states=['paladin','stats','map','bag','archmage','attack','spell','arena','lost','boss','gate','approach','manual','direct','holding','auto','stopped'];
const captures=views.flatMap(([mode])=>states.map(state=>({mode,state,report:dir+'/'+mode+'-'+state+'.json'})));
mkdirSync(dir,{recursive:true});
json('artifacts/campaign-evidence.json',{version:1,runId,captures,artifacts:[dir+'/entry.png']});
console.log(dir);
const browser=await chromium.launch({executablePath:process.env.XHERO_CHROMIUM_PATH,args:['--enable-unsafe-swiftshader']});
try {
  for(const [mode,width,height] of views){
    const touch=mode==='mobile';
    const page=await browser.newPage({viewport:{width,height},hasTouch:touch});
    const errors=[],consoleErrors=[];
    page.on('pageerror',e=>{errors.push(e.message);console.error(e);});
    page.on('console',m=>{if(m.type()==='error'){consoleErrors.push(m.text());console.error(m.text());}});
    page.setDefaultTimeout(10000);
    await page.route(/\/src\/campaign-main\.ts(\?|$)/,async route=>{
      const response=await route.fetch(),text=await response.text();
      assert(text.includes('new Battle(pair, difficulty, random)'));
      await route.fulfill({response,body:text.replace('new Battle(pair, difficulty, random)','(window.testBattle = new Battle(pair, difficulty, random))')});
    });
    const click=selector=>touch?page.tap(selector):page.click(selector);
    const choosePair=async()=>{
      if(touch)await click('#display-continue');
      await click('[data-difficulty="normal"]');
      for(const id of ['Hpal','Hamg'])await click('#draft-field [data-id="'+id+'"]');
      await click('#draft-action button');
      await page.waitForFunction(()=>window.testBattle&&document.querySelector('#cp[data-hero]'));
    };
    const capture=async (state,condition)=>{
      await page.waitForFunction(condition);
      const screenshotPath=dir+'/'+mode+'-'+state+'.png';
      const metrics=await page.evaluate(()=>({
        ...document.querySelector('canvas').dataset,phase:testBattle.game.stage,hero:testBattle.hero.id,
        time:testBattle.game.time,units:testBattle.units.length,
        width:document.body.scrollWidth,uiOverflow:document.querySelector('#cp-body').scrollWidth-document.querySelector('#cp-body').clientWidth
      }));
      await page.screenshot({path:screenshotPath});
      const ok=+metrics.triangles>5000&&+metrics.draws>0&&metrics.width<=width&&metrics.uiOverflow<3;
      json(screenshotPath.replace('.png','.json'),{mode,viewport:page.viewportSize(),runId,state,requestedState:state,
        appliedState:state,screenshotPath,consoleErrors,pageErrors:errors,result:{ok,metrics}});
      console.log(mode,state,metrics.phase,metrics.time,metrics.draws,metrics.triangles,metrics.uiOverflow);
      assert(ok);assert.deepEqual(errors,[]);assert.deepEqual(consoleErrors,[]);
    };
    try{
      await page.goto(url,{waitUntil:'networkidle'});
      await page.waitForSelector(touch?'#mobile-display:modal':'#draft-difficulty:modal');
      if(!touch)assert.equal(await page.locator('#mobile-display').count(),0);
      if(!touch)await page.screenshot({path:dir+'/entry.png'});
      await choosePair();
      await capture('paladin',()=>window.testBattle?.hero.id==='Hpal'&&testBattle.game.time>3);
      assert.equal(await page.locator('#cp-controls kbd').count(),touch?0:7);
      assert.equal(await page.locator('#field-bag kbd').count(),touch?0:3);
      assert.match(await page.locator('#cp-wallet').innerText(),/5\.000/);
      await click(touch?'#cp-vitals':'#cp-stats');
      await capture('stats',()=>document.querySelector('.cp-weapon-stats')?.textContent.includes('Cận chiến (Normal)'));
      assert.match(await page.locator('.cp-weapon-stats').innerText(),/Tầm đánh 100 · Tự nhận mục tiêu 500/);
      await click('#cp-close');
      await click('#cp-castle');
      await capture('map',()=>document.querySelector('.cp-map button.here'));
      const time=await page.evaluate(()=>testBattle.game.time);
      await page.waitForTimeout(220);
      assert.equal(await page.evaluate(()=>testBattle.game.time),time);
      await click('#cp-panel [data-tab="2"]');
      await capture('bag',()=>document.querySelector('.gr-panel'));
      await click('[data-gr="tab-goblin"]');
      await click('[data-gr="buy"]');
      assert.deepEqual(await page.evaluate(()=>[testBattle.game.gear.gold,testBattle.game.gear.slots[3].code]),[4800,'pghe']);
      await click('#cp-close');
      if(touch)await click('#cp-swap');else await page.keyboard.press('Tab');
      await capture('archmage',()=>document.querySelector('#cp').dataset.hero==='Hamg');
      // Advance only the simulated clock in this intercepted dev page. No test controls in the build.
      await page.evaluate(()=>{
        const b=testBattle;
        while(b.game.time<350)b.step(0,0,false);
        for(let i=0;i<350&&b.gap(b.target())>450;i++)b.step(-1,.23,false);
        // Face the incoming western column in the shoulder view.
        b.player.yaw=Math.atan2(b.player.x-b.target().x,b.player.z-b.target().z);
      });
      const attacked=()=>{
        const target=testBattle.target();
        const bar=document.querySelector('.cp-hp.focused:not([hidden]) i');
        const meter=document.querySelector('#cp-target:not([hidden]) .enemy-hp');
        if(!target||!bar||!meter||!testBattle.player.attack||target.hp>=target.max)return false;
        const fraction=target.hp/target.max;
        return Math.abs(new DOMMatrix(getComputedStyle(bar).transform).a-fraction)<.00001&&
          Math.abs(parseFloat(meter.style.getPropertyValue('--progress'))/100-fraction)<.00001&&
          [...document.querySelectorAll('.cp-pop:not(.magic)')].some(node=>Number(node.textContent.replace(',','.'))>0);
      };
      if(touch){
        const box=await page.locator('#cp-fire').boundingBox();
        const cdp=await page.context().newCDPSession(page);
        await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:Math.round(box.x+box.width/2),y:Math.round(box.y+box.height/2)}]});
        await capture('attack',attacked);
        await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      }else{
        await page.keyboard.down('a');
        await capture('attack',attacked);
        await page.keyboard.up('a');
      }
      await click('#cp-spells button:first-child');
      assert.match(await page.locator('.cp-weapon-stats').innerText(),/Đánh xa \(Missile\) · Tầm đánh 600 · Tự nhận mục tiêu 600/);
      await click('[data-act="learn0"]');
      await click('#cp-close');
      await click('#cp-spells button:first-child');
      await capture('spell',()=>testBattle.areas.length===1&&testBattle.hero.spent>0&&document.querySelector('.cp-pop.magic'));
      await click('#cp-tabs [data-tab="5"]');
      await click('#cp-panel [data-tab="3"]');
      await click('[data-act="side4"]');
      await capture('arena',()=>testBattle.game.side?.id===4&&testBattle.units.some(u=>u.zone==='special'));
      assert.equal(await page.textContent('#field-stage'),'Ảnh của ta');
      await page.evaluate(()=>testBattle.game.castle(true));
      await capture('lost',()=>document.querySelector('#cp-panel.cp-end[open]'));
      // Visual test of the actual rendering after the gate. These are explicitly
      // isolated fixtures, independent of the end-to-end combat logic tests.
      await page.reload({waitUntil:'networkidle'});
      await choosePair();
      await page.evaluate(()=>{
        const g=testBattle.game;
        g.advance(20);g.structure('unpl');g.advance(3);g.cross();
        g.structure('ndt2',0);g.structure('ndt2',1);
        g.advance(152);g.cross();g.advance(8);
      });
      await capture('boss',()=>testBattle.game.stage==='boss'&&testBattle.target()?.code==='Nmag');
      assert.match(await page.locator('.enemy-hp').innerText(),/Ankh ×3/);
      assert(await page.locator('#cp-target strong').evaluate(n=>n.scrollWidth<=n.clientWidth));
      await page.evaluate(()=>{
        const b=testBattle,g=b.game;
        g.advance(7);
        b.target().charges=0;b.target().hp=1;
        for(let i=0;i<100&&!g.ended;i++)b.step(0,i<24?-1:0,true);
      });
      await capture('gate',()=>testBattle.game.stage==='survival2'&&document.querySelector('#cp-panel.cp-end[open]'));
      // Isolated dev-page fixture. The map's actual Archmage has equal ranges.
      await page.reload({waitUntil:'networkidle'});
      await choosePair();
      await page.evaluate(()=>{
        const b=testBattle;
        b.game.advance(35);b.step(0,0,false);
        const u=b.visible().find(u=>u.code==='ugho');
        b.units=b.units.filter(v=>v.structure||v===u);
        b.castle.cd=120;
        b.guards.forEach(t=>t.cd=120);
        u.row={...u.row,spd:0};
        u.x=0;u.z=-(400+u.row.collision+b.weapon.radius)/50;
      });
      await capture('approach',()=>document.querySelector('#cp-target:not([hidden]) strong')?.textContent==='Ghoul'&&
        testBattle.gap(testBattle.displayTarget())>testBattle.weapon.attack);
      assert.equal(await page.locator('#cp-range').count(),0);
      assert.equal(await page.locator('#cp-target-effects button').count(),0);
      await page.evaluate(()=>Object.assign(testBattle.displayTarget(),{stun:7,chill:9,faerieFire:10}));
      const effect=page.locator('#cp-target-effects [data-effect=stun]');
      if(touch)assert(await page.locator('#cp-target').isHidden());
      else{
        await effect.hover();
        await page.waitForSelector('#cp-effect-tip:visible');
        assert.match(await page.innerText('#cp-effect-tip'),/Choáng[\s\S]*Không thể di chuyển[\s\S]*Còn \d+ giây/);
        await page.screenshot({path:dir+'/'+mode+'-target-effects.png'});
        await page.mouse.move(8,height-10);
        await page.waitForSelector('#cp-effect-tip',{state:'hidden'});
      }
      await page.evaluate(()=>Object.assign(testBattle.displayTarget(),{stun:0,chill:0,faerieFire:0}));
      await page.waitForSelector('#cp-target-effects button',{state:'detached'});
      assert(await page.locator('#cp-effect-tip').isHidden());
      await click('#cp-swap');
      await page.evaluate(()=>{testBattle.weapon.acquire=300;});
      await page.keyboard.down('a');
      await capture('manual',()=>{
        const b=testBattle,u=b.displayTarget();
        return u&&b.hero.id==='Hamg'&&b.gap(u)>b.weapon.acquire&&b.gap(u)<=b.weapon.attack;
      });
      await page.keyboard.up('a');
      assert(await page.evaluate(()=>testBattle.target().hp===testBattle.target().max&&testBattle.player.z===0));
      const bar=await page.locator('.cp-hp.focused:visible').boundingBox();
      const x=bar.x+bar.width/2,y=bar.y+bar.height/2;
      if(touch)await page.touchscreen.tap(x,y);
      else await page.mouse.click(x,y+20);
      await capture('direct',()=>testBattle.target().hp<testBattle.target().max&&document.querySelector('.cp-pop'));
      await page.waitForSelector('.cp-hp.selected:visible');
      if(touch)await page.touchscreen.tap(width*.32,height*.22);
      else await click('#cp-unselect');
      await page.waitForFunction(()=>!testBattle.selectedTarget);
      // Hold while no target is in range, then let a fresh wave arrive after release.
      await page.reload({waitUntil:'networkidle'});
      await choosePair();
      const fire=page.locator('#cp-fire');
      await fire.waitFor();
      assert.match(await fire.getAttribute('aria-label'),/giữ 2 giây/);
      const box=await fire.boundingBox();
      const cdp=touch?await page.context().newCDPSession(page):null;
      const press=()=>touch?cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[
        {x:Math.round(box.x+box.width/2),y:Math.round(box.y+box.height/2)}
      ]}):page.keyboard.down('a');
      const release=()=>touch?cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]}):page.keyboard.up('a');
      const off=()=>document.querySelector('#cp-fire[aria-pressed="false"]:not(.held)');
      await press();
      await page.waitForSelector('#cp-fire.held');
      await release();
      await page.waitForFunction(off);
      await press();
      await page.waitForSelector('#cp-fire[data-hold="2s"]');
      await capture('holding',()=>document.querySelector('#cp-fire[data-hold="1s"]'));
      await page.waitForSelector('#cp-fire[aria-pressed="true"]');
      await release();
      await click(touch?'#cp-vitals':'#cp-stats');
      await click('#cp-close');
      assert.equal(await fire.getAttribute('aria-pressed'),'true');
      await page.evaluate(()=>{
        const b=testBattle;
        while(b.game.time<350)b.step(0,0,false);
        const enemy=b.visible().find(u=>u.code==='ugho');
        b.units=b.units.filter(u=>u.structure||u===enemy);
        b.castle.cd=120;
        b.guards.forEach(t=>t.cd=120);
        enemy.row={...enemy.row,spd:0};
        enemy.x=0;enemy.z=-(400+enemy.row.collision+b.weapon.radius)/50;
      });
      await capture('auto',()=>document.querySelector('#cp-fire[data-hold="TỰ ĐÁNH"]')&&
        testBattle.player.z<0&&testBattle.target().hp<testBattle.target().max&&testBattle.player.attack>0);
      await press();
      await release();
      await page.waitForFunction(off);
      const stopped=await page.evaluate(()=>[testBattle.target().hp,testBattle.game.time,testBattle.power.cool]);
      await page.waitForFunction(([,time,cool])=>testBattle.game.time>time+10*cool,stopped);
      assert.equal(await page.evaluate(()=>testBattle.target().hp),stopped[0]);
      await capture('stopped',off);
      assert.match(await fire.getAttribute('aria-label'),/giữ 2 giây/);
    }catch(error){await page.screenshot({path:dir+'/'+mode+'-error.png'});throw error;}
    finally{await page.close();}
  }
}finally{await browser.close();}
