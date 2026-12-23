// Local production preview only. Never joins a remote room.
import {preview} from 'vite';
import {devicePreview} from './device-preview.mjs';
import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const four=process.argv[2]==='four';
const meter=process.argv[2]==='device';
const dir=process.env.XHERO_PLAY_RESULTS||'artifacts/hero-review/'+(four?'four':meter?'device':'play');
await mkdir(dir,{recursive:true});
const server=meter?await devicePreview(4276):await preview({preview:{host:'127.0.0.1',port:4276,strictPort:true}});
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding']});
const errors=[],events=[];
async function open(touch=false){
  const p=await browser.newPage(touch?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{viewport:{width:1152,height:648}});
  p.setDefaultTimeout(four?45000:22000);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
  await p.goto('http://127.0.0.1:4276/'+(meter?'measure':''));
  return p;
}
async function snap(p,name){
  await p.waitForTimeout(550);
  await p.screenshot({path:dir+'/'+name+'.png'});
  events.push(name);console.log(name);
}
async function swap(p){
  const selector='#cp-swap';
  await p.waitForSelector(selector);
  const title=await p.innerHTML('#cp-reserve');
  await p.click(selector);
  await p.waitForFunction(old=>document.querySelector('#cp-reserve').innerHTML!==old,title,{timeout:5000});
}
try{
  if(process.argv[2]!=='online'&&!four){
    for(const touch of [false,true]){
      const p=await open(touch),name=touch?'mobile':'desktop';
      const tap=s=>touch?p.tap(s):p.click(s);
      if(touch){
        await p.waitForSelector('#mobile-display[open]');await snap(p,'portrait');
        await tap('#display-continue');
        await p.setViewportSize({width:844,height:390});
        events.push({fullscreen:await p.evaluate(()=>!!document.fullscreenElement)});
      }
      await tap('#solo');await tap('[data-difficulty=normal]');
      await snap(p,name+'-draft');
      for(const id of ['Harf','Udre'])await tap('#draft-field [data-id='+id+']');
      await tap('#draft-action button:first-of-type');
      await p.waitForSelector('#cp-swap');
      await snap(p,name+'-battle');
      if(meter){
        const idle=await p.textContent('#measure-fps');
        await tap('#measure-fps');
        assert.notEqual(await p.textContent('#measure-fps'),idle);
        await p.evaluate(()=>window.dispatchEvent(new Event('resize')));
        assert.equal(await p.textContent('#measure-fps'),idle,'discard a resized sample');
        await tap('#measure-fps');
        await p.waitForSelector('#measure-fps[data-result]');
        const result=JSON.parse(await p.getAttribute('#measure-fps','data-result'));
        assert(result.elapsedMs>=10000&&result.frames>0&&result.p95ms>0&&result.resolutions.length);
        events.push({name,...result});
        await snap(p,name+'-meter');
      }
      if(!touch){
        await p.keyboard.down('ArrowUp');await p.waitForTimeout(720);await snap(p,'run');
        await p.keyboard.up('ArrowUp');await p.keyboard.down('a');await p.waitForTimeout(600);await p.keyboard.up('a');
      }
      await swap(p);await snap(p,name+'-swap');await p.close();
    }
  }
  if(process.argv[2]!=='solo'&&!meter){
    const a=await open(),b=await open();
    const clients=four?[a,b,await open(),await open()]:[a,b];
    for(const [i,p] of clients.entries()){
      await p.click('#online');await p.fill('input[autocomplete=nickname]','Review '+(i+1));await p.click('#enter-hall');
      if(i===0)await p.click('#create-room');
      else await p.click('button[data-room]');
      await p.waitForSelector('#ready');
    }
    for(const p of clients)await p.click('#ready');
    await a.click('#begin');
    const picks=[['Harf','Hvwd'],['H009','Emoo'],['Udre','Hmkg'],['Hjai','H000']];
    await Promise.all(clients.map(async(p,i)=>{
      for(const id of picks[i]){
        await p.click('[data-hero='+id+']');
        await p.click('#pick');
        await p.waitForTimeout(280);
      }
    }));
    for(const p of clients)await p.waitForSelector('#cp-swap');
    await snap(a,'host');await snap(b,'guest');
    if(four){
      await a.bringToFront();
      await a.keyboard.down('ArrowUp');await a.waitForTimeout(2500);await a.keyboard.up('ArrowUp');
      await a.keyboard.down('a');
      await a.waitForTimeout(38500);
      const sample=await a.evaluate(async()=>{
        // Instrument only this temporary browser page, never the game bundle.
        const proto=WebGL2RenderingContext.prototype,frames=[];
        let calls=0,triangles=0;
        for(const k of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
          const original=proto[k];
          proto[k]=function(...args){
            if(this.canvas.id==='viewport'){
              calls++;
              if(args[0]===4)triangles+=(k.includes('Elements')?args[1]:args[2])*(k.endsWith('Instanced')?args.at(-1):1)/3;
            }
            return original.apply(this,args);
          };
        }
        const canvas=document.querySelector('#viewport');
        window.film=[];
        const recorder=new MediaRecorder(canvas.captureStream(30),{mimeType:'video/webm;codecs=vp8'});
        recorder.ondataavailable=e=>window.film.push(e.data);
        const finish=new Promise(done=>recorder.onstop=done);
        recorder.start();
        let previous=performance.now(),start=previous;
        do{
          await new Promise(requestAnimationFrame);
          const time=performance.now();
          if(calls)frames.push({ms:time-previous,calls,triangles});
          previous=time;calls=triangles=0;
        }while(previous-start<6000);
        recorder.stop();await finish;recorder.stream.getTracks().forEach(t=>t.stop());
        return {width:canvas.width,height:canvas.height,frames,fps:frames.length*1000/(previous-start),
          p95ms:frames.map(f=>f.ms).sort((a,b)=>a-b)[Math.ceil(.95*frames.length)-1],
          peakCalls:Math.max(...frames.map(f=>f.calls)),peakTriangles:Math.max(...frames.map(f=>f.triangles))};
      });
      await a.keyboard.up('a');
      assert(sample.frames.length);
      await writeFile(dir+'/metrics.json',JSON.stringify(sample,null,2));
      const film=await a.evaluate(async()=>{
        const reader=new FileReader(),done=new Promise(ok=>reader.onload=ok);
        reader.readAsDataURL(new Blob(window.film));await done;return reader.result;
      });
      await writeFile(dir+'/live.webm',Buffer.from(film.split(',')[1],'base64'));
      await snap(a,'live');
    }
    await swap(a);await snap(b,'ally-swap');
    await b.reload();await b.waitForSelector('#cp-swap');await snap(b,'resume');
    await swap(b);await snap(a,'guest-swap');
  }
  assert.deepEqual(errors,[]);
} catch(e){
  for(const context of browser.contexts())for(const p of context.pages()){
    console.error((await p.locator('body').innerText()).slice(0,290));await snap(p,'failure-'+events.length);
  }
  throw e;
}finally{
  await writeFile(dir+'/result-'+(process.argv[2]||'all')+'.json',JSON.stringify({events,errors},null,2));
  await browser.close();await new Promise(resolve=>server.httpServer.close(resolve));
}
