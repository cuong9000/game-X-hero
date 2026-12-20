import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.XHERO_CHROMIUM_PATH?'playwright-core':'playwright');
const dir='artifacts/summon-hp-'+Date.now();
mkdirSync(dir,{recursive:true});console.log(dir);
const browser=await chromium.launch({executablePath:process.env.XHERO_CHROMIUM_PATH,args:['--enable-unsafe-swiftshader']});
try{
  for(const [mode,width,height] of [['desktop',1366,768],['mobile',844,390]]){
    const mobile=mode==='mobile';
    const page=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.setDefaultTimeout(20000);
    await page.route(/\/src\/campaign-main\.ts(\?|$)/,async route=>{
      const response=await route.fetch(),text=await response.text();
      await route.fulfill({response,body:text
        .replace('new Battle(pair, difficulty, random)','(window.b = new Battle(pair, difficulty, random))')
        .replace('enemies.update(battle,','window.hud=enemies; enemies.update(battle,')});
    });
    const click=selector=>mobile?page.tap(selector):page.click(selector);
    const bars=n=>page.waitForFunction(n=>document.querySelectorAll('.cp-hp.summon:not([hidden])').length===n,n);
    const snap=name=>page.screenshot({path:dir+'/'+mode+'-'+name+'.png'});
    await page.goto(process.argv[2]??'http://127.0.0.1:4194/');
    if(mobile)await click('#display-continue');
    await click('[data-difficulty="normal"]');
    await page.waitForFunction(()=>document.querySelector('#draft-field button')&&document.querySelector('#loading').hidden);
    for(const id of ['Nbst','Obla'])await click('#draft-field [data-id="'+id+'"]');
    await click('#draft-action button');
    await page.waitForFunction(()=>window.hud&&window.b);
    await bars(0);
    await page.evaluate(()=>{
      b.game.dual.levelEvent(20);b.hero.increase(500);b.hero.learn(0);
    });
    await click('#cp-spells [data-skill="ANsg"]');
    await bars(1);
    const bar=page.locator('.cp-hp.summon:visible');
    const start=await bar.boundingBox();
    assert.equal(await bar.locator('i').evaluate(i=>i.style.transform),'scaleX(1)');
    await page.evaluate(()=>{
      const bear=b.squad[0];
      bear.hp=bear.max*.4;
      b.command({x:3,z:-6});
    });
    await page.waitForFunction(()=>b.squad[0].z<-5&&document.querySelector('.cp-hp.summon i').style.transform==='scaleX(0.4)');
    const end=await bar.boundingBox();
    assert(Math.hypot(start.x-end.x,start.y-end.y)>10);
    assert(await bar.evaluate(node=>{
      const r=node.getBoundingClientRect();
      return !window.hud.pick(r.x+r.width/2,r.y+3)&&!node.classList.contains('focused');
    }));
    await snap('wounded');
    await page.evaluate(()=>{b.squad[0].hp=b.squad[0].max;});
    await page.waitForFunction(()=>document.querySelector('.cp-hp.summon i').style.transform==='scaleX(1)');
    await click('#cp-swap');
    await page.waitForFunction(()=>b.hero.id==='Obla');
    await bars(1);
    await page.evaluate(()=>{
      b.hero.increase(500);b.hero.learn(2);
      b.game.summons.push({code:'ohwd',x:-3,z:-5,left:500},{code:'pet:ward',x:-1.5,z:-6,left:500,owner:b.hero.id});
    });
    await click('#cp-spells [data-skill="AOmi"]');
    await bars(6);
    await page.waitForTimeout(900);
    await snap('squad');
    await click('#world-view');await bars(0);
    await click('#world-view');await bars(6);
    await page.evaluate(()=>{b.squad.find(u=>u.code==='pet:bear').hp=0;});
    await bars(5);
    await page.evaluate(()=>{for(const s of b.game.summons)s.left=1;});
    await bars(0);
    await page.evaluate(()=>{
      b.game.advance(35);b.step(0,0,false);
      const enemy=b.visible().find(u=>!u.ally&&!u.structure);
      enemy.x=1;enemy.z=-5;enemy.stun=10;
    });
    await page.waitForFunction(()=>[...document.querySelectorAll('.cp-hp:not([hidden])')].some(node=>{
      const r=node.getBoundingClientRect(),target=window.hud.pick(r.x+r.width/2,r.y+3);
      return target&&!target.ally&&!node.classList.contains('summon');
    }));
    await bars(0);
    await page.evaluate(()=>{
      const foe=b.visible().find(u=>!u.ally&&!u.structure);
      b.units=[b.castle,foe];b.castle.cd=100;
      foe.x=3;foe.z=-9;foe.stun=0;foe.rooted=60;foe.cd=60;foe.hp=foe.max=100000;
      b.game.gear.add('wild');
    });
    await click('#field-bag button:nth-child(4)');
    await page.waitForSelector('.cp-hp.summon[data-cast="War Stomp"]:visible');
    await snap('autocast');
    assert(await page.evaluate(()=>{
      const unit=b.squad.find(x=>x.code==='nfra');
      const victim=b.visible().find(u=>!u.ally&&!u.structure);
      return unit.pet.ready.has('A00D')&&unit.pet.ready.has('Awrs')&&unit.mana<4900&&
        victim.hp<victim.max&&victim.stun>0&&document.querySelector('#cp-fire').getAttribute('aria-pressed')==='false';
    }));
    assert.deepEqual(errors,[]);
    console.log('PASS',mode,'movement, HP, swap, clones, wards, overview, death, expiry, enemy picking, item summon autocast');
    await page.close();
  }
}finally{await browser.close();}
