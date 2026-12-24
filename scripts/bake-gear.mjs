// Offline inventory icon atlas. Requires Chrome and playwright-core.
import {build} from 'esbuild';
import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const bundle=await build({stdin:{resolveDir:process.cwd(),contents:`
  export * as T from 'three';
  export {studio} from './src/hero-surface.ts';
  export {relic,exhibitLight} from './src/gear-relic.ts';
  export {icons} from './src/gear-ui.ts';
  export {items} from './src/gear.ts';
`},bundle:true,write:false,format:'iife',globalName:'game',loader:{'.css':'empty'}});
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try{
 const page=await browser.newPage();
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.addScriptTag({content:bundle.outputFiles[0].text});
 const result=await page.evaluate(()=>{
   const {T,studio,relic,icons,items}=game;
   const r=new T.WebGLRenderer({antialias:true,alpha:true});
   r.setSize(384,384);r.toneMapping=T.ACESFilmicToneMapping;
   const scene=new T.Scene(),release=studio(r,scene,.51);
   const cam=new T.OrthographicCamera(-1.15,1.15,1.15,-1.15,.01,50);
   cam.position.z=10;
   const releaseLight=game.exhibitLight(r,scene);
   function make(w,h){
     const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d');
   }
   const atlas=make(960,800),sheet=make(1200,1110),stats=[];
   const unique=new Set();
   for(const [i,id] of Object.keys(icons).entries()){
     const obj=relic(id,icons[id]);scene.add(obj);
     const x=i%6,y=Math.floor(i/6);
     obj.rotation.set(.185,-.32,0);
     r.render(scene,cam);
     const im=r.domElement.toDataURL();
     if(unique.has(im)||!r.info.render.triangles||r.getContext().getError())throw Error(id);
     unique.add(im);
     stats.push({id,calls:r.info.render.calls,triangles:r.info.render.triangles});
     atlas.drawImage(r.domElement,160*x,160*y,160,160);
     const a=x*200,b=y*222;
     const bg=sheet.createRadialGradient(a+100,b+94,0,a+100,b+94,150);
     bg.addColorStop(0,'#294961');bg.addColorStop(1,'#071321');
     sheet.fillStyle=bg;sheet.fillRect(a,b,200,222);
     sheet.drawImage(r.domElement,a+4,b,192,192);
     sheet.font='bold 16px Arial';sheet.fillStyle='#fbe2a4';sheet.textAlign='center';
     sheet.fillText(items[id].label,a+100,b+207);
     for(const yaw of [1.4,3.3,5.1]){
       obj.rotation.y=yaw;r.render(scene,cam);
       if(r.getContext().getError())throw Error(id+' rotation');
     }
     scene.remove(obj);obj.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});
   }
   releaseLight();release();r.dispose();
   return {stats,atlas:atlas.canvas.toDataURL('image/webp',.97),sheet:sheet.canvas.toDataURL()};
 });
 assert.deepEqual(errors,[]);assert.equal(result.stats.length,30);
 await mkdir('artifacts',{recursive:true});
 for(const [path,data] of [['public/siege/gear.webp',result.atlas],['artifacts/gear-30.png',result.sheet]])
   await writeFile(path,Buffer.from(data.split(',')[1],'base64'));
 await writeFile('artifacts/gear-metrics.json',JSON.stringify(result.stats,null,2));
 console.log('PASS 30 distinct item renders, 4 angles per model');
}finally{await browser.close()}
