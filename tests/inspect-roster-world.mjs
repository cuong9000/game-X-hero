// Optional WebGL regression check. Requires Chrome and playwright-core.
import {build} from 'esbuild';
import {mkdir,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';

const {chromium}=createRequire(import.meta.url)('playwright-core');
const dir='artifacts/roster-world';
await mkdir(dir,{recursive:true});
const bundle=await build({
  stdin:{resolveDir:process.cwd(),contents:`
    export * as T from 'three';
    export * as world from './src/world.ts';
    export {roster} from './src/hero-skills.ts';
    export {campaignArt} from './src/campaign-art.ts';
    export {createField} from './src/world-art.ts';
    export {studio} from './src/hero-surface.ts';
  `},bundle:true,format:'iife',globalName:'game',write:false
});
const browser=await chromium.launch({
  ...(process.env.XHERO_CHROMIUM_PATH?{executablePath:process.env.XHERO_CHROMIUM_PATH}:{channel:'chrome'}),
  args:['--enable-unsafe-swiftshader']
});
try{
  const page=await browser.newPage();
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  await page.addScriptTag({content:bundle.outputFiles[0].text});
  const {metrics,photos}=await page.evaluate(()=>{
    const {T,world,studio,createField,campaignArt,roster}=game;
    const scene=new T.Scene(),renderer=new T.WebGLRenderer({antialias:true});
    const release=studio(renderer,scene),field=createField(scene),art=campaignArt(scene);
    const camera=new T.PerspectiveCamera(55,16/9,.06,900),gl=renderer.getContext();
    const metrics=[],photos={};
    const stages=[
      ['lane',0,{x:0,z:-32}],['survival',0,world.ice[0]],['final',0,{x:0,z:0}],
      ['boss',0,world.boss],...world.arenas.slice(1).map((spot,i)=>['special',i+1,spot])
    ];
    const enemies=['ugho','ucry','uabo','Nmag','H001','H003','E000','E001','ogru','ohun','otau','hfoo'];
    const summary=document.createElement('canvas');
    summary.width=1200;summary.height=900;
    const ctx=summary.getContext('2d');
    for(const [index,[room,side,spot]] of stages.entries()){
      const x=spot.x,z=spot.z+(room==='boss'||room==='survival'?8:0);
      camera.position.set(x+1.25,3.18,z+4.26);
      camera.lookAt(x,1.02,z);
      field.update(camera,{x,z},false,room,side,index+1);
      const featured=(index*5)%roster.length;
      const grid=document.createElement('canvas');
      grid.width=1440;grid.height=1350;
      const cells=grid.getContext('2d');
      for(const [i,active] of roster.entries()){
        const hero={x,z,hp:1,yaw:Math.PI+.15,attack:0,hurt:0,moving:false};
        const frame={active,room,hero,gate:world.gates[0],portal:false,camera:camera.position,
          units:[{...hero,code:enemies[index],x:x-2.1,z:z-1.1,yaw:-2.26,attack:.44}]};
        art.render({...frame,time:index+1});
        const start=art.muzzle.getWorldPosition(new T.Vector3());
        const mode=(index+i)%3;
        hero.attack=mode===0?.7:0;hero.cast=mode===1?.77:0;hero.windup=mode===2?.81:0;
        hero.moving=true;
        art.render({...frame,time:index+1.1});
        const delta=start.distanceTo(art.muzzle.getWorldPosition(new T.Vector3()));
        const model=scene.getObjectByName(active);
        if(!model?.visible||!(delta>.001&&delta<5))throw Error(active+' '+room+side+' motion '+delta);
        const capture=i===featured;
        renderer.setSize(capture?864:320,capture?486:180,false);
        renderer.render(scene,camera);
        const {calls,triangles}=renderer.info.render;
        if(gl.getError()||gl.isContextLost()||triangles<3000)throw Error(active+' '+room+side+' WebGL');
        metrics.push({active,room,side,mode,calls,triangles});
        const gx=(i%6)*240,gy=Math.floor(i/6)*270;
        cells.drawImage(renderer.domElement,gx,gy,240,135);
        hero.yaw=.15;
        art.render({...frame,time:index+1.1});
        renderer.render(scene,camera);
        if(gl.getError()||gl.isContextLost())throw Error(active+' rear view');
        cells.drawImage(renderer.domElement,gx,gy+135,240,135);
        cells.fillStyle='#021426cd';cells.fillRect(gx,gy,52,20);
        cells.fillStyle='white';cells.font='bold 12px Arial';cells.fillText(active,gx+6,gy+14);
        if(capture){
          photos[room+(side||'')+'-'+active]=renderer.domElement.toDataURL();
          const dx=index%3*400,dy=Math.floor(index/3)*225;
          ctx.drawImage(renderer.domElement,dx,dy,400,225);
          ctx.fillStyle='#001529cf';ctx.fillRect(dx,dy,164,25);
          ctx.fillStyle='white';ctx.font='bold 14px Arial';
          ctx.fillText(room.toUpperCase()+' '+(side||'')+'   /   '+active,dx+8,dy+18);
        }
      }
      photos['grid-'+room+(side||'')]=grid.toDataURL();
    }
    photos.stages=summary.toDataURL();
    art.dispose();field.dispose();release();renderer.dispose();
    return {metrics,photos};
  });
  for(const [name,data] of Object.entries(photos))
    await writeFile(dir+'/'+name+'.png',Buffer.from(data.split(',')[1],'base64'));
  await writeFile(dir+'/metrics.json',JSON.stringify(metrics,null,2));
  assert.deepEqual(errors,[]);
  assert.equal(new Set(metrics.map(m=>m.active)).size,27);
  assert.equal(new Set(metrics.map(m=>m.room+m.side)).size,12);
  assert.equal(metrics.length,324);
  console.log('PASS WebGL, 27 heroes × 12 stages, 3 attack poses, peak triangles',Math.max(...metrics.map(m=>m.triangles)));
}finally{await browser.close();}
