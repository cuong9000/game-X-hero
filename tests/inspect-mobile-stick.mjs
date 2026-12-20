import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.XHERO_CHROMIUM_PATH?'playwright-core':'playwright');
const dir='artifacts/mobile-stick-'+Date.now();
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
  await page.tap('#display-continue');
  await page.tap('[data-difficulty="normal"]');
  for(const id of ['Obla','Hamg'])await page.tap('#draft-field [data-id="'+id+'"]');
  await page.tap('#draft-action button');
  await page.waitForSelector('#cp-stick');
  await page.evaluate(()=>{
    const step=b.step.bind(b);
    b.step=(x,z,attack)=>{window.move={x,z,attack};step(x,z,attack);};
  });
  const cdp=await page.context().newCDPSession(page);
  const send=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
  const finger=(x,y,id=1)=>({x,y,id});
  const pad=page.locator('#cp-stick');
  const wait=(predicate)=>page.waitForFunction(predicate,null,{timeout:5000});
  async function press(x,y){
    await send('touchStart',finger(x,y));
    await page.waitForSelector('#cp-stick.floating',{timeout:3000});
    const r=await pad.boundingBox();
    assert(Math.abs(r.x+r.width/2-x)<1&&Math.abs(r.y+r.height/2-y)<1&&Math.abs(r.width-r.height)<1,JSON.stringify(r));
  }
  async function release(type='touchEnd'){
    await send(type);
    await wait(()=>!move.x&&!move.z&&!move.attack&&!document.querySelector('#cp-stick.floating'));
  }
  const initial=await pad.boundingBox();
  await press(222,100);
  await send('touchMove',finger(225,102));
  await wait(()=>!move.x&&!move.z);
  const startZ=await page.evaluate(()=>b.player.z);
  await send('touchMove',finger(222,55));
  await wait(()=>move.z<-.99&&!move.x);
  assert(await page.evaluate(z=>b.player.z<z,startZ));
  await send('touchMove',finger(222,125));
  await wait(()=>move.z>.99&&!move.x);
  await release();
  assert.deepEqual(await pad.boundingBox(),initial);
  await press(385,201);
  await send('touchMove',finger(525,201));
  await wait(()=>move.x>.99&&!move.z);
  await send('touchMove',finger(462,201));
  await wait(()=>move.x<-.99&&!move.z);
  assert.equal(await page.evaluate(()=>b.player.yaw),0);
  await release('touchCancel');
  await press(182,282);
  const diagonal=finger(222,242);
  await send('touchMove',diagonal);
  await wait(()=>move.x>.70&&move.z<-.70&&Math.hypot(move.x,move.z)<=1.001);
  await page.screenshot({path:dir+'/landscape.png'});
  await send('touchStart',diagonal,finger(560,150,2));
  await send('touchMove',diagonal,finger(625,150,2));
  await wait(()=>b.player.yaw<-.2&&move.x>.70&&move.z<-.70);
  await release();
  await press(236,195);
  const right=finger(275,195),fire=await page.locator('#cp-fire').boundingBox();
  await send('touchMove',right);
  await send('touchStart',right,finger(fire.x+fire.width/2,fire.y+fire.height/2,2));
  await wait(()=>move.x>.99&&move.attack);
  await release();
  await page.tap('#field-switch button:last-child');
  assert(await page.isVisible('#field-info'));
  await page.setViewportSize({width:390,height:844});
  await press(148,403);
  await send('touchMove',finger(148,377));
  await wait(()=>move.z<-.5);
  await page.screenshot({path:dir+'/portrait.png'});
  await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
  await wait(()=>!move.z&&!document.querySelector('#cp-stick.floating'));
  await release();
  assert.deepEqual(errors,[]);
  console.log('PASS floating stick, reversal, cancellation, camera, attack, HUD and portrait');
}finally{await browser.close();}
