import {build} from 'esbuild';
import {createRequire} from 'node:module';
import {writeFile,mkdir} from 'node:fs/promises';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const dir=process.env.XHERO_MOTION_RESULTS||'artifacts/hero-review/motion';
await mkdir(dir,{recursive:true});
const bundle=await build({stdin:{resolveDir:process.cwd(),contents:`
  export * as T from 'three';
  export {rosterActor} from './src/roster-model.ts';
  export {studio} from './src/hero-surface.ts';
  export {roster} from './src/hero-skills.ts';
  export {sequence} from './demo-paladin/sequence.js';
`},bundle:true,format:'iife',globalName:'kit',write:false});
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try{
  const page=await browser.newPage();
  await page.addScriptTag({content:bundle.outputFiles[0].text});
  await page.exposeFunction('save',async(file,data)=>writeFile(dir+'/'+file,Buffer.from(data.split(',')[1],'base64')));
  await page.evaluate(async knight=>{
    const {T,rosterActor,studio,roster,sequence}=kit;
    const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
    renderer.setSize(960,720,false);
    const scene=new T.Scene(),release=studio(renderer,scene);
    scene.background=new T.Color(0x152436);
    renderer.toneMapping=T.ACESFilmicToneMapping;
    scene.add(new T.HemisphereLight(0xfff6ff,0x98bdff,1.25));
    for(const [x,y,z,col,power] of [[-4,5,5,0xffecd3,2.6],[3,3,-4,0x9fdcff,3.2]]){
      const l=new T.DirectionalLight(col,power);l.position.set(x,y,z);scene.add(l);
    }
    for(const [label,ids] of knight?[['Harf',['Harf']]]:[0,9,18].map(i=>['group-'+i,roster.slice(i,i+9)])){
      const actors=ids.map(id=>rosterActor(id));
      const span=knight?1.68:4.9,cam=new T.OrthographicCamera(-span*4/3,span*4/3,span,-span,.1,60);
      cam.position.set(0,3,16);cam.lookAt(0,1.21,0);
      const film=document.createElement('canvas');film.width=960;film.height=720;
      const ctx=film.getContext('2d'),sheet=document.createElement('canvas');
      sheet.width=1200;sheet.height=900;const strip=sheet.getContext('2d');
      const frames=[.3,1.4,2.55,3.23,3.37,3.57,4,4.68,5.9];
      actors.forEach((a,i)=>{
        const group=new T.Group();
        if(!knight)group.position.set((i%3-1)*4.3,(1-Math.floor(i/3))*3.25,0);
        group.add(a.node);scene.add(group);
      });
      function draw(t){
        actors.forEach((a,i)=>a.pose(sequence(t),t,ids[i]));
        renderer.render(scene,cam);
        ctx.drawImage(renderer.domElement,0,0);
        ctx.fillStyle='#f4d99d';ctx.font='bold 16px Arial';
        ids.forEach((id,i)=>ctx.fillText(id,16+i%3*320,(knight?700:228)+Math.floor(i/3)*240));
        const j=9-frames.length;
        if(t>=frames[0]){
          strip.drawImage(film,j%3*400,Math.floor(j/3)*300,400,300);
          frames.shift();
        }
      }
      draw(0);
      const stream=film.captureStream(30),rec=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:6000000});
      const data=[];rec.ondataavailable=e=>data.push(e.data);
      const ready=new Promise(resolve=>rec.onstop=resolve);rec.start();
      const start=performance.now();
      while(performance.now()-start<6700){
        await new Promise(requestAnimationFrame);
        draw((performance.now()-start)/1000);
      }
      rec.stop();await ready;stream.getTracks().forEach(t=>t.stop());
      const reader=new FileReader();
      const done=new Promise(resolve=>reader.onload=resolve);
      reader.readAsDataURL(new Blob(data));await done;
      await save(label+'.webm',reader.result);await save(label+'.png',sheet.toDataURL());
      actors.forEach(a=>a.dispose());
    }
    release();renderer.dispose();
  },process.argv[2]==='knight');
}finally{await browser.close()}
