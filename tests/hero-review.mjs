// Run from the project root. Use 'before' on the reference revision.
import {build} from 'esbuild';
import {mkdir,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {cpus} from 'node:os';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const label=process.argv[2]||'after',dir=process.env.XHERO_RESULTS||'artifacts/hero-review/'+label;
await mkdir(dir,{recursive:true});
const bundle=await build({stdin:{resolveDir:process.cwd(),contents:`
  export * as T from 'three';
  export {rosterActor} from './src/roster-model.ts';
  export {roster} from './src/hero-skills.ts';
  export {heroCourt} from './src/hero-court.ts';
  export {studio} from './src/hero-surface.ts';
  export {campaignArt} from './src/campaign-art.ts';
  export {createField} from './src/world-art.ts';
  export {weaponTrail} from './src/weapon-trail.ts';
`},bundle:true,format:'iife',globalName:'kit',write:false});
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try{
  const page=await browser.newPage({viewport:{width:1280,height:720}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await page.exposeFunction('save',async(file,data)=>{
    await writeFile(dir+'/'+file,Buffer.from(data.split(',')[1],'base64'));
  });
  await page.addScriptTag({content:bundle.outputFiles[0].text});
  const results=await page.evaluate(async label=>{
    const {T,rosterActor,studio,roster,heroCourt,createField,campaignArt,weaponTrail}=kit;
    const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
    const gl=renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info');
    const report={browser:navigator.userAgent,gpu:debug&&gl.getParameter(debug.UNMASKED_RENDERER_WEBGL),
      viewport:[innerWidth,innerHeight],antialias:gl.getContextAttributes().antialias,heroes:{},scenes:{}};
    const scene=new T.Scene(),release=studio(renderer,scene,.37);
    scene.background=new T.Color(0x142234);
    renderer.toneMapping=T.ACESFilmicToneMapping;
    scene.add(new T.HemisphereLight(0xfff6ff,0x98bdff,.95));
    for(const [x,y,z,col,power] of [[-4,5,5,0xffecd3,2.3],[3,3,-4,0x9fdcff,3.4],[4,0,3,0x9cc4ff,.6]]){
      const l=new T.DirectionalLight(col,power);l.position.set(x,y,z);scene.add(l);
    }
    const camera=new T.OrthographicCamera(-1.48,1.48,1.48,-1.48,.1,30);
    camera.position.set(0,2.5,10);camera.lookAt(0,1.15,0);
    const gameCam=new T.PerspectiveCamera(55,16/9,.06,900);
    gameCam.position.set(.95,3.56,5.1);gameCam.rotation.x=-.37;
    const idle={x:0,z:0,hp:1,attack:0,hurt:0,moving:false,yaw:Math.PI};
    function sheet(w,h){
      const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d');
    }
    const ids=label==='knight'?['Hpal','Harf']:roster;
    const pairs=[['Hvwd','H009'],['Hblm','Hjai'],['Nplh','Udre'],['Emoo','H000']];
    const blind=sheet(800,400),silhouette=sheet(800,400),lineup=sheet(9*160,3*160),back=sheet(9*160,3*160);
    const canvas=renderer.domElement;
    for(const [i,id] of ids.entries()){
      const a=rosterActor(id);scene.add(a.node);
      const row=sheet(1200,400);
      renderer.setSize(400,400,false);
      for(const [j,angle] of [.24,Math.PI/2,Math.PI].entries()){
        a.pose({...idle,yaw:angle-Math.PI},0,id);
        renderer.render(scene,camera);
        row.drawImage(canvas,j*400,0);
        if(j!==1){
          const c=j?back:lineup,x=i%9*160,y=Math.floor(i/9)*160;
          c.drawImage(canvas,x,y,160,160);
          c.fillStyle='#bce7ff';c.font='12px Arial';c.fillText(id,x+6,y+151);
        }
      }
      await save(id+'.png',row.canvas.toDataURL());
      const {calls,triangles}=renderer.info.render;
      report.heroes[id]={calls,triangles};
      renderer.setSize(960,540,false);renderer.render(scene,gameCam);
      const play=sheet(344,344);play.drawImage(canvas,-220,-157);
      await save(id+'-game.png',play.canvas.toDataURL());
      pairs.forEach((p,k)=>{
        if(!p.includes(id))return;
        blind.filter='grayscale(1)';
        blind.drawImage(play.canvas,(k%2*2+p.indexOf(id))*200,Math.floor(k/2)*200,200,200);
        const matte=new T.MeshBasicMaterial({color:0x000000});
        scene.overrideMaterial=matte;scene.background.set(0xe6edf0);
        a.node.children.forEach(o=>{if(o.material?.transparent)o.visible=false});
        renderer.render(scene,gameCam);
        silhouette.drawImage(canvas,220,157,344,344,(k%2*2+1-p.indexOf(id))*200,Math.floor(k/2)*200,200,200);
        scene.overrideMaterial=null;scene.background.set(0x142234);matte.dispose();
      });
      a.dispose();scene.remove(a.node);
    }
    await save('front.png',lineup.canvas.toDataURL());await save('back.png',back.canvas.toDataURL());
    await save('silhouette.png',silhouette.canvas.toDataURL());
    await save('pairs.png',blind.canvas.toDataURL());
    if(label!=='knight'){
      const targets=roster.map(()=>document.body.appendChild(document.createElement('button')));
      document.body.style.cssText='margin:0;height:100vh';
      const court=heroCourt(renderer,targets);court.resize();
      async function measure(name,draw){
        const frames=[];
        for(let j=-6;j<30;j++){
          const t=performance.now();
          draw(3+j/30);
          gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
          if(j>=0)frames.push(performance.now()-t);
        }
        const {calls,triangles}=renderer.info.render;
        report.scenes[name]={width:canvas.width,height:canvas.height,calls,triangles,...renderer.info.memory,frames:frames.length,
          fps:1000*frames.length/frames.reduce((a,b)=>a+b),p95ms:frames.sort((a,b)=>a-b)[28]};
        await save(name+'.png',canvas.toDataURL());
      }
      await measure('draft',t=>court.draw(t,'Harf',['Harf']));
      court.dispose();
      const world=new T.Scene(),end=studio(renderer,world),field=createField(world),art=campaignArt(world),trail=weaponTrail(world);
      const trailGroup=world.children.at(-1);
      gameCam.position.z-=32;
      for(const crowd of [false,true]){
        const hero={...idle,z:-32,yaw:0,moving:true,attack:.7};
        const units=Array.from({length:crowd?36:6},(_,i)=>({...hero,code:['ugho','ucry','ogru'][i%3],
          x:i%6*1.45-3.6,z:-35-1.5*Math.floor(i/6),yaw:Math.PI}));
        if(crowd)['Udre','H009','Emoo'].forEach((code,i)=>units.push({...hero,code,ally:true,x:i*2-2,z:-33.5}));
        await measure(crowd?'party':'solo',time=>{
          field.update(gameCam,hero,false,'lane',0,time);
          art.render({time,hero,units,room:'lane',portal:false,gate:hero,active:'Harf',camera:gameCam.position});
          trail.update(time,art.muzzle,{x:0,z:-34},0,0xffcc65);
          renderer.render(world,gameCam);
        });
      }
      if(label==='after'){
        // A swap must clear the old ribbon even when both heroes overlap.
        const group=trailGroup;
        const tip=new T.Object3D();
        trail.hide();trail.update(5,tip,{x:0,z:0},1,0xffffff);
        assertVisible(true);
        tip.position.x=20;
        trail.update(5.03,tip,undefined,0,0xffffff);
        assertVisible(false);
        trail.update(5.05,tip,{x:20,z:0},1,0xffffff);
        trail.hide();trail.update(5.06,tip,undefined,0,0xffffff);
        assertVisible(false);
        function assertVisible(value){
          if(group.visible!==value)throw Error('Trail visibility after teleport or swap');
        }
      }
      trail.dispose();art.dispose();field.dispose();end();
    }
    if(gl.getError()||gl.isContextLost())throw Error('WebGL');
    release();renderer.dispose();return report;
  },label);
  results.cpu=cpus()[0].model;
  await writeFile(dir+'/metrics.json',JSON.stringify(results,null,2));
  assert.deepEqual(errors,[]);console.log(results.gpu,results.heroes.Harf,results.scenes);
}finally{await browser.close()}
