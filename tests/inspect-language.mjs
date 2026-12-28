import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.XHERO_CHROMIUM_PATH?'playwright-core':'playwright');
const url=process.env.XHERO_URL||'http://127.0.0.1:4194/';
const dir='artifacts/language';
mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.XHERO_CHROMIUM_PATH,args:['--enable-unsafe-swiftshader']});
const errors=[];
async function open(width,height,touch=false){
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch});
  page.setDefaultTimeout(20000);
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  await page.goto(url,{waitUntil:'networkidle'});
  await page.waitForSelector('#solo');
  return page;
}
async function check(page,name,selector='body'){
  const metrics=await page.locator(selector).evaluate(root=>{
    const vi=/[À-ÖØ-öø-ỹ]/;
    const leftover=[];
    const overflow=[];
    for(const el of [root,...root.querySelectorAll('*')]){
      if(el.matches('script,style'))continue;
      for(const t of [...el.childNodes].filter(n=>n.nodeType===Node.TEXT_NODE).map(n=>n.textContent)
        .concat(['aria-label','title','placeholder','data-hold','data-detail','data-time'].map(k=>el.getAttribute(k)))){
        if(t&&vi.test(t))leftover.push(t);
      }
      // Check the text boxes themselves; badges and decorative rings extend outside their containers.
      if(el.childElementCount===0&&el.clientWidth&&el.scrollWidth>el.clientWidth+3&&getComputedStyle(el).overflowX!=='auto'&&el.textContent.trim())
        overflow.push([el.id||el.className,el.scrollWidth-el.clientWidth,el.textContent.trim().slice(0,30)]);
    }
    return {leftover,overflow:overflow.slice(0,6),width:document.body.scrollWidth};
  });
  console.log(name,JSON.stringify(metrics));
  await page.screenshot({path:dir+'/'+name+'.png'});
  assert.equal(metrics.width,page.viewportSize().width);
  assert.deepEqual(metrics.leftover,[]);
  assert.deepEqual(metrics.overflow,[]);
}
async function toggle(page,scope,lang,touch=false){
  const btn=page.locator(scope+' .language-switch');
  const box=await btn.boundingBox();
  assert(box&&box.width>=44&&box.height>=44);
  await (touch?btn.tap():btn.click());
  assert.equal(await page.locator('html').getAttribute('lang'),lang);
  assert.equal(await btn.getAttribute('aria-pressed'),String(lang==='en'));
}
async function solo(width,height,touch){
  const page=await open(width,height,touch);
  const click=sel=>touch?page.tap(sel):page.click(sel);
  assert.match(await page.innerText('#solo'),/Chơi 1 người/);
  await toggle(page,'.mode-tools','en',touch);
  await check(page,width+'-menu');
  if(!touch)await page.route(/\/src\/campaign-main\.ts(\?|$)/,async route=>{
    const response=await route.fetch();
    const src=await response.text();
    const create='new Battle(pair, difficulty, random)';
    assert(src.includes(create));
    await route.fulfill({response,body:src.replace(create,'(window.testBattle = '+create+')')});
  });
  await page.reload({waitUntil:'networkidle'});
  assert.match(await page.innerText('#solo'),/Single Player/);
  await click('#solo');
  await page.waitForSelector('#draft-difficulty:modal');
  await check(page,width+'-difficulty','#draft');
  await click('[data-difficulty=normal]');
  await click('#draft-view');
  await check(page,width+'-roster','#draft');
  await click('#draft-list [data-id=Hpal]');
  await click('#draft-details');
  await check(page,width+'-skills','#draft');
  await click('#draft-book button');
  await click('#draft-list [data-id=Hamg]');
  await click('#draft-action button:first-of-type');
  await page.waitForSelector('#cp[data-hero]');
  await check(page,width+'-battle','#cp');
  if(touch)await click('#cp-tabs [data-tab="5"]');
  else await page.keyboard.press('Escape');
  await check(page,width+'-pause','#cp');
  await page.fill('#cp-player-name','QA Tester');
  await toggle(page,'.rest-settings','vi',touch);
  assert.equal(await page.innerText('#cp-panel h1'),'Tạm dừng');
  assert.equal(await page.innerText('#sound'),'Âm thanh tắt');
  assert.match(await page.getAttribute('#field-bag button','title'),/Cuộn về thành/);
  assert.match(await page.innerText('#cp-wallet'),/5\.000/);
  await toggle(page,'.rest-settings','en',touch);
  assert.equal(await page.innerText('#sound'),'Sound off');
  assert.match(await page.getAttribute('#field-bag button','title'),/Scroll of Town Portal/);
  assert.equal(await page.inputValue('#cp-player-name'),'QA Tester');
  assert.match(await page.innerText('#cp-wallet'),/5,000/);
  assert.deepEqual(await page.locator('#cp-panel nav button').allTextContents(),['Map','Missions','Gear','Challenges','Hero','Pause']);
  for(const tab of [0,1,2,3,4]){
    await click('#cp-panel nav [data-tab="'+tab+'"]');
    await check(page,width+'-tab'+tab,'#cp');
    if(tab===4)assert.equal(await page.innerText('.hs-head b'),'1 point available');
    if(tab===1){
      await click('[data-view="1"]');
      await check(page,width+'-milestones','#cp');
      await click('[data-view="2"]');
      await check(page,width+'-log','#cp');
    }else if(tab===2){
      await click('[data-gr=entry-0]');
      await check(page,width+'-gear','#cp');
      await click('[data-gr=tab-goblin]');
      await click('[data-gr=buy]');
      await check(page,width+'-buy','#cp');
    }
  }
  await click('#cp-close');
  await page.waitForFunction(()=>!document.querySelector('#cp-panel').open);
  await check(page,width+'-resume','#cp');
  if(!touch){
    await page.evaluate(()=>window.testBattle.game.castle(true));
    await page.waitForSelector('.cp-end:modal');
    assert.match(await page.innerText('#cp-panel'),/The castle has fallen/i);
    await check(page,width+'-defeat','#cp');
  }
  await page.close();
}
try{
  const mode=process.argv[2];
  if(!mode||mode==='portrait'){
    const mobile=await open(390,844,true);
    await toggle(mobile,'#mobile-display','en',true);
    await check(mobile,'portrait','#mobile-display');
    await mobile.tap('#display-continue');
    await check(mobile,'portrait-menu','#net');
    await mobile.close();
  }
  if(!mode||mode==='desktop')await solo(1366,768,false);
  if(!mode||mode==='mobile')await solo(844,390,true);
  if(!mode||mode==='online'){
    const host=await open(1366,768);
    await host.click('#online');
    await host.fill('#guest input','Nam');
    await toggle(host,'.net-entry','en');
    assert.equal(await host.inputValue('#guest input'),'Nam');
    await check(host,'online-entry','#net');
    await host.click('#enter-hall');
    await host.waitForSelector('#create-room');
    await check(host,'lobby','#net');
    await host.click('#create-room');
    await host.waitForSelector('#copy');
    assert.equal(await host.innerText('.hall-heading h1'),'Team Nam');
    await check(host,'room','#net');
    const code=await host.innerText('#copy b');
    const guest=await open(844,390,true);
    await guest.goto(url+'?room='+code);
    await guest.fill('#guest input','Player Two');
    await guest.tap('#enter-hall');
    await guest.waitForSelector('#ready');
    assert.match(await guest.innerText('.hall-heading'),/Đội Nam/);
    await guest.tap('#ready');
    await host.click('#ready');
    await host.click('#begin');
    await host.waitForSelector('#court');
    await check(host,'online-draft','#net');
    for(const [page,picks] of [[host,['Hpal','Hamg']],[guest,['H008','Oshd']]]){
      for(const hero of picks){
        const button='#court [data-hero="'+hero+'"]';
        await page.click(button);
        await page.click('#pick');
        await page.waitForSelector(button+':disabled');
      }
    }
    await host.waitForSelector('#cp[data-hero]');
    await guest.waitForSelector('#cp[data-hero]');
    await host.click('#net-call');
    await check(host,'online-pings','#net-party');
    await check(host,'online-hud','#cp');
    await host.click('#cp-tabs [data-tab="5"]');
    await toggle(host,'.rest-settings','vi');
    await toggle(host,'.rest-settings','en');
    await check(host,'online-pause','#cp');
    assert.equal(await host.inputValue('#cp-player-name'),'Nam');
    assert.equal(await guest.locator('html').getAttribute('lang'),'vi');
    await host.close();await guest.close();
  }
  assert.deepEqual(errors,[]);
  console.log('PASS EN/VI');
}finally{await browser.close()}
