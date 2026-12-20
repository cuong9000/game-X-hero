import assert from 'node:assert/strict';
import {mkdirSync} from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.XHERO_CHROMIUM_PATH?'playwright-core':'playwright');
const dir='artifacts/hero-hud-'+Date.now();
mkdirSync(dir,{recursive:true});console.log(dir);
const browser=await chromium.launch({executablePath:process.env.XHERO_CHROMIUM_PATH,args:['--enable-unsafe-swiftshader']});
try{
  const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route(/\/src\/campaign-main\.ts(\?|$)/,async route=>{
    const response=await route.fetch();
    await route.fulfill({response,body:(await response.text()).replace('new Battle(pair, difficulty, random)','(window.b = new Battle(pair, difficulty, random))')});
  });
  await page.goto(process.argv[2]??'http://127.0.0.1:4194/');
  await page.waitForSelector('#mobile-display:modal');
  const fonts=await page.evaluate(async()=>{
    const faces=await document.fonts.load('700 18px Roboto','Tiếp tục · Đổi tướng · Kỹ năng · Sẵn sàng vào trận');
    return faces.map(face=>face.status);
  });
  assert.deepEqual(fonts,['loaded','loaded'],'Roboto Latin and Vietnamese must both load');
  assert.match(await page.innerText('#display-continue'),/Tiếp tục/);
  for(const selector of ['#display-title','#display-description','#display-continue']){
    assert.match(await page.locator(selector).evaluate(el=>getComputedStyle(el).fontFamily),/^Roboto\b/);
  }
  assert.equal(await page.isVisible('#draft-difficulty'),false);
  for(const [width,height] of [[320,568],[390,844],[568,320],[844,390]]){
    await page.setViewportSize({width,height});
    await page.screenshot({path:dir+'/display-'+width+'.png'});
    assert(await page.locator('#mobile-display').evaluate(n=>n.scrollHeight<=n.clientHeight+1&&n.scrollWidth<=n.clientWidth+1));
  }
  await page.evaluate(()=>{
    window.displayRequests=[];
    const root=document.documentElement;
    let element=null;
    Object.defineProperty(document,'fullscreenElement',{get:()=>element});
    root.requestFullscreen=async()=>{
      displayRequests.push('fullscreen');
      await Promise.resolve();
      element=root;
    };
    screen.orientation.lock=async mode=>displayRequests.push(element===root?mode:'early');
    screen.orientation.unlock=()=>displayRequests.push('unlock');
    window.leaveDisplay=()=>{element=null;document.dispatchEvent(new Event('fullscreenchange'));};
  });
  await page.tap('#display-continue');
  await page.waitForSelector('#draft-difficulty:modal');
  assert.deepEqual(await page.evaluate(()=>window.displayRequests),['fullscreen','landscape']);
  await page.evaluate(()=>window.leaveDisplay());
  assert.deepEqual(await page.evaluate(()=>window.displayRequests),['fullscreen','landscape','unlock']);
  assert.equal(await page.locator('[data-difficulty]').count(),6);
  assert.match(await page.innerText('[data-difficulty="normal"]'),/5\.000 vàng/);
  for(const [width,height] of [[1366,768],[360,720],[320,568],[568,320],[844,390]]){
    await page.setViewportSize({width,height});
    await page.screenshot({path:dir+'/difficulty-'+width+'.png'});
    assert(await page.locator('#draft-difficulty').evaluate(n=>n.scrollHeight<=n.clientHeight+1&&n.scrollWidth<=n.clientWidth+1));
  }
  await page.tap('[data-difficulty="easy"]');
  assert.match(await page.innerText('#draft-mode'),/Easy/);
  await page.tap('#draft-random');
  assert.equal(await page.textContent('#draft-action span'),'125.000 vàng');
  assert.equal(await page.locator('#draft-field [aria-pressed=true]').count(),2);
  await page.tap('#draft-mode');
  for(const invalid of ['4','5.5','1000']){
    await page.fill('#extreme-level',invalid);
    assert.equal(await page.locator('#extreme-level').evaluate(input=>input.validity.valid),false);
  }
  await page.fill('#extreme-level','999');
  await page.tap('#draft-custom button');
  assert.match(await page.innerText('#draft-mode'),/Extreme 999/);
  assert.equal(await page.textContent('#draft-action span'),'5.000 vàng');
  await page.tap('#draft-action button');
  await page.waitForSelector('#cp-reserve .hero-icon');
  assert.deepEqual(await page.evaluate(()=>[b.difficulty,b.game.gear.gold,b.game.rules.units,b.game.bossStat]),[999,5000,12,253000]);
  await page.reload();
  await page.waitForSelector('#mobile-display:modal');
  await page.setViewportSize({width:390,height:844});
  await page.evaluate(()=>{
    document.documentElement.requestFullscreen=async()=>{throw new DOMException('Denied','NotAllowedError');};
    screen.orientation.lock=async()=>{throw new DOMException('Unavailable','NotSupportedError');};
  });
  await page.tap('#display-continue');
  await page.waitForSelector('#display-tip span:first-child:visible');
  assert(await page.isVisible('#display-tip span:last-child'));
  await page.setViewportSize({width:844,height:390});
  assert.equal(await page.isVisible('#display-tip span:first-child'),false);
  await page.tap('[data-difficulty="normal"]');
  await page.tap('#draft-mode');
  await page.tap('[data-difficulty="extreme"]');
  await page.tap('#draft-details');
  assert.doesNotMatch(await page.innerText('#draft-book'),/\b[QWERSD] · /);
  await page.tap('#draft-book button');
  await page.waitForFunction(()=>document.querySelector('#draft-field button')&&document.querySelector('#loading').hidden);
  for(const id of ['Obla','Hamg'])await page.tap('#draft-field [data-id="'+id+'"]');
  assert.equal(await page.textContent('#draft-action span'),'5.000 vàng');
  await page.tap('#draft-action button');
  await page.waitForSelector('#cp-reserve .hero-icon');
  assert.equal(await page.textContent('#field-stage'),'Necropolis');
  assert.equal(await page.locator('#cp-top,#cp-summary').count(),0);
  assert.match(await page.textContent('#cp-lane'),/^Lính · \d+:\d\d$/);
  assert.match(await page.textContent('#cp-wave'),/^Đợt 1 · Tây · \d+:\d\d$/);
  await page.tap('#cp-goal');
  await page.waitForSelector('.cp-route');
  await page.tap('#cp-close');
  assert.deepEqual(await page.locator('#cp-tabs button').evaluateAll(nodes=>nodes.map(n=>n.dataset.tab)),['2','5']);
  assert.equal(await page.locator('#cp kbd').count(),0);
  assert.equal(await page.evaluate(()=>b.difficulty),'extreme');
  assert.equal(await page.evaluate(()=>b.game.startingGold),5000);
  await page.tap('#cp-tabs [data-tab="5"]');
  assert.doesNotMatch(await page.innerText('#cp-body'),/\b(Tab|Home|Esc|Q W E|Giữ A)\b/);
  await page.fill('#cp-player-name','');
  await page.locator('#cp-player-name').pressSequentially('Jacky');
  await page.tap('#cp-close');
  assert.equal(await page.textContent('#cp-player'),'Jacky');
  assert.equal(await page.evaluate(()=>localStorage.getItem('xhero.campaign.playerName')),'Jacky');
  await page.tap('#cp-tabs [data-tab="2"]');
  await page.waitForSelector('.gr-panel');
  assert((await page.locator('.gr-slots>div').allTextContents()).every(v=>!v));
  await page.tap('#cp-close');
  assert.equal(await page.textContent('#cp-learn b'),'1');
  assert.equal(await page.textContent('#cp-swap b'),'1');
  await page.tap('#cp-learn');
  await page.waitForSelector('#cp-spells.upgrading button.cp-learn');
  await page.screenshot({path:dir+'/upgrade.png'});
  assert.equal(await page.isVisible('#cp-panel'),false);
  assert(await page.isDisabled('#cp-spells button:last-child'));
  await page.tap('#cp-spells button:first-child');
  await page.waitForSelector('#cp-spells:not(.upgrading) button.learned');
  await page.waitForSelector('#cp-learn b',{state:'hidden'});
  await page.evaluate(()=>{
    const btn=document.querySelector('#cp-spells [data-skill=AOwk]');
    window.flashes=[];
    btn.animate=(frames,options)=>{
      window.flashes.push(options.duration);
      return Element.prototype.animate.call(btn,frames,options);
    };
  });
  await page.tap('#cp-spells [data-skill=AOwk]');
  await page.waitForSelector('[data-buff=AOwk]');
  await page.waitForTimeout(750);
  await page.screenshot({path:dir+'/wind.png'});
  await page.evaluate(()=>b.hero.cooldowns.set('AOwk',.15));
  await page.waitForFunction(()=>window.flashes.length>=2,null,{timeout:5000});
  assert.deepEqual(await page.evaluate(()=>window.flashes),[480,800]);
  await page.evaluate(()=>{
    const g=b.game,h=g.dual.reserve;
    g.dual.levelEvent(20);b.hero.increase(500);
    g.armor=360;g.antiMagic=220;g.invulnerable=140;
    const p=b.powerFor(h);
    h.wounds=p.hp*.5;h.spent=p.mana*.75;
    g.summons.push({code:'hwat',left:600});
  });
  await page.waitForSelector('#cp-orders:visible');
  await page.waitForSelector('.cp-hp.summon[data-remaining$="s"]:visible');
  assert.equal(await page.locator('#cp-orders button').count(),1);
  for(const mode of ['follow','hold','auto','follow','hold']){
    await page.tap('#cp-orders button');
    await page.waitForSelector('#cp-orders [data-mode='+mode+']',{timeout:3000});
    assert.equal(await page.evaluate(()=>b.order),mode);
  }
  await page.waitForSelector('[data-buff=pams]');
  const ratio=key=>page.locator('.reserve-'+key).evaluate(n=>parseFloat(n.style.getPropertyValue('--progress')));
  assert(Math.abs(await ratio('life')-50)<5);
  assert(Math.abs(await ratio('mana')-25)<5);
  const issues=[];
  for(const [width,height] of [[844,390],[667,375],[568,320],[390,844],[360,720],[1366,768]]){
    await page.setViewportSize({width,height});
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
    await page.screenshot({path:dir+'/'+width+'.png'});
    const problems=await page.evaluate(()=>{
      const box=s=>document.querySelector(s).getBoundingClientRect();
      const controls=['#field-radar','#cp-orders','#cp-swap','#cp-kills','#cp-goal','#cp-castle',
        '#cp-vitals','#cp-tabs','#cp-stick','#cp-wallet','#field-bag','#cp-buffs','#cp-learn','#cp-fire',
        ...Array.from({length:6},(_,i)=>'#cp-spells button:nth-child('+(i+1)+')')];
      const problems=[];
      if(box('#cp-goal').left<innerWidth/2||box('#cp-goal').top<box('#cp-tabs').bottom)problems.push('countdown placement');
      for(const [i,s] of controls.entries()){
        const a=box(s);
        if(a.left<0||a.top<0||a.right>innerWidth||a.bottom>innerHeight)problems.push('outside '+s);
        for(const t of controls.slice(i+1)){
          const c=box(t);
          if(a.left<c.right&&a.right>c.left&&a.top<c.bottom&&a.bottom>c.top)problems.push(s+' overlaps '+t);
        }
      }
      if(box('#field-radar').left>innerWidth*.04||box('#field-switch').top>innerHeight*.04||
        box('#cp-swap').top<box('#field-radar').bottom||box('#cp-buffs').bottom>box('#field-bag').top)problems.push('placement');
      for(const el of document.querySelectorAll('#cp-hero .cp-meter span,.cp-values,#cp-kills,#cp-goal,#field-stage,#cp-castle .wall span')){
        if(el.scrollWidth>el.clientWidth+1)problems.push('overflow '+el.textContent.trim()+' by '+(el.scrollWidth-el.clientWidth));
      }
      return problems;
    });
    await page.tap('[aria-controls="field-info"]');
    assert(await page.isVisible('#field-info')&&!await page.isVisible('#field-radar'));
    await page.screenshot({path:dir+'/info-'+width+'.png'});
    const slots=await page.locator('#field-bag button').evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().top));
    assert.equal(slots.length,6);
    assert.equal(new Set(slots).size,1);
    await page.tap('[aria-controls="field-radar"]');
    assert(await page.isVisible('#field-radar')&&!await page.isVisible('#field-info'));
    console.log(width,problems);issues.push(...problems);
  }
  await page.evaluate(()=>{
    b.player.x=b.castle.x;b.player.z=b.castle.z+16;b.player.yaw=0;
    b.castle.hp=b.castle.max*.25;
  });
  await page.waitForSelector('.cp-castle-hp.critical:visible',{timeout:6000});
  await page.waitForSelector('#cp-castle .critical');
  await page.screenshot({path:dir+'/castle.png'});
  await page.evaluate(()=>{b.player.x=b.player.z=0;b.player.yaw=0;});
  await page.tap('#cp-swap');
  await page.waitForSelector('#cp[data-hero=Hamg]');
  assert.equal(await page.locator('[data-buff=AOwk]').count(),0);
  await page.evaluate(()=>{
    const g=b.game;
    g.antiMagic=g.armor=g.invulnerable=0;
    g.summons.length=0;
    g.advance(35);b.step(0,0,false);b.castle.cd=999;
    b.hero.increase(500);b.hero.spent=0;b.hero.learn(2);
    const [near,far]=b.visible().filter(u=>!u.ally&&!u.structure);
    b.units=b.units.filter(u=>u===b.castle||u===near||u===far);
    Object.assign(near,{x:-3,z:-4,stun:12});
    Object.assign(far,{x:5,z:-14,stun:12,hp:1});
    window.far=far;
  });
  await page.waitForFunction(()=>document.querySelectorAll('.cp-hp:not([hidden])').length===2);
  const mark=await page.locator('.cp-hp:not([hidden])').evaluateAll(bars=>
    bars.map(n=>n.getBoundingClientRect()).sort((a,b)=>b.x-a.x)[0].toJSON());
  await page.touchscreen.tap(mark.x+mark.width/2,mark.y+3);
  await page.waitForSelector('#cp-unselect:not([hidden])',{state:'attached'});
  assert.equal(await page.isVisible('#cp-target'),false);
  assert(await page.evaluate(()=>b.displayTarget()===far&&b.target()!==far&&far.max===450));
  await page.screenshot({path:dir+'/selected.png'});
  await page.tap('#cp-spells [data-skill=A003]');
  await page.waitForFunction(()=>document.querySelector('#cp-total-kills').textContent==='1');
  assert(await page.evaluate(()=>far.hp<=0&&!b.selectedTarget&&b.target().hp===b.target().max));
  assert.equal(await page.locator('#cp-skill-kills').count(),0);
  assert.equal(await page.locator('#cp-buffs .cp-buff').count(),0);
  assert.equal(await page.locator('#cp-target-effects [data-effect=stun]').count(),1);
  await page.click('#cp-kills');
  assert.match(await page.textContent('#cp-body'),/Jacky · 1 quái đã hạ/);
  await page.click('#cp-close');
  await page.click('#cp-vitals');
  assert.equal(await page.locator('.cp-kill-credit').count(),0);
  await page.click('#cp-close');
  await page.evaluate(()=>{
    const g=b.game;
    g.structure('unpl');g.advance(3);g.cross();
  });
  await page.waitForFunction(()=>document.querySelector('#field-stage').textContent==='Survival 1');
  await page.evaluate(()=>{
    const g=b.game;
    g.structure('ndt2',0);g.structure('ndt2',1);
  });
  await page.waitForFunction(()=>document.querySelector('#field-stage').textContent==='Đợt cuối');
  assert.match(await page.textContent('#cp-phase'),/^Đợt cuối · \d+:\d\d$/);
  await page.evaluate(()=>{
    const g=b.game;
    g.advance(152);g.cross();g.advance(8);
  });
  await page.waitForFunction(()=>document.querySelector('.enemy-hp span').textContent.includes('Ankh'),null,{timeout:6000});
  assert.equal(await page.textContent('#field-stage'),'Boss 1');
  for(const [width,height] of [[1366,768],[844,390],[568,320],[360,720],[320,720]]){
    await page.setViewportSize({width,height});
    await page.screenshot({path:dir+'/boss-'+width+'.png'});
    assert.equal(await page.isVisible('#cp-target'),false);
  }
  assert.deepEqual(errors,[]);
  assert.deepEqual(issues,[]);
}finally{await browser.close();}
