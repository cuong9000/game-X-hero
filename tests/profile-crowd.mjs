// Fixed camera and animation samples. Each row changes one source of GPU work.
import {build} from 'esbuild';
import {createRequire} from 'node:module';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const dir='artifacts/performance/'+(process.argv[2]||'current');
await mkdir(dir,{recursive:true});
const bundle=await build({stdin:{resolveDir:process.cwd(),contents:`
  export * as T from 'three';
  export {studio} from './src/hero-surface.ts';
  export {campaignArt} from './src/campaign-art.ts';
  export {createField} from './src/world-art.ts';
  export {campaignLight} from './src/campaign-light.ts';
`},bundle:true,format:'iife',globalName:'kit',write:false});
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try{
  const page=await browser.newPage({viewport:{width:1152,height:648}});
  const errors=[];
  page.on('console',m=>{if(m.type()==='log'||m.type()==='error')console.log(m.text())});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await page.addScriptTag({content:bundle.outputFiles[0].text});
  await page.exposeFunction('save',async(file,data)=>writeFile(dir+'/'+file+'.png',Buffer.from(data.split(',')[1],'base64')));
  const rows=await page.evaluate(async()=>{
    const {T,studio,createField,campaignArt,campaignLight}=kit;
    const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
    renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
    const scene=new T.Scene(),camera=new T.PerspectiveCamera(55,16/9,.06,900);
    const release=studio(renderer,scene),field=createField(scene),art=campaignArt(scene);
    const root=new T.Group(),spark=new T.Mesh(new T.OctahedronGeometry(.16),new T.MeshBasicMaterial({color:0xffb435}));
    spark.material.color.multiplyScalar(4);spark.position.set(0,1,-34);root.add(spark);
    const light=campaignLight(renderer,scene,camera,root);
    const gl=renderer.getContext(),pixel=new Uint8Array(4);
    const hero={x:0,z:-32,hp:1,yaw:0,moving:true,hurt:0,attack:.7};
    const units=Array.from({length:36},(_,i)=>({...hero,code:['ugho','ucry','ogru'][i%3],
      x:i%6*1.45-3.6,z:-35-2.5*Math.floor(i/6),yaw:Math.PI}));
    ['Udre','H009','Emoo'].forEach((code,i)=>units.push({...hero,code,ally:true,x:i*2-2,z:-33.5}));
    const results=[];
    for(const [mode,hdr,shadows,ratio,far] of [
      ['standard',true,true,1,false],['noBloom',false,true,1,false],
      ['noShadows',true,false,1,false],['lowerResolution',true,true,.75,false],
      ['wide',false,true,1,true],['standardRepeat',true,true,1,false],
      ['lowShadows',false,true,.72,false],['lowContact',false,false,.72,false],
      ['lowRecovery',false,true,.72,false]
    ]){
      camera.position.set(.95,far?11:3.56,far?-11:-26.9);camera.rotation.x=-.37;
      renderer.setDrawingBufferSize(1152,648,ratio);field.setDynamicShadows(shadows);
      const times=[];
      for(let j=-8;j<40;j++){
        const time=3+j/30,start=performance.now();
        field.update(camera,hero,false,'lane',0,time);
        art.render({time,hero,units,room:'lane',portal:false,gate:hero,active:'Harf',camera:camera.position});
        light.begin(!hdr);renderer.render(scene,camera);light.end();
        gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
        if(j>=0)times.push(performance.now()-start);
      }
      if(gl.getError()||gl.isContextLost())throw Error('WebGL '+mode);
      const {triangles,calls}=renderer.info.render;
      results.push({mode,calls,triangles,...renderer.info.memory,
        fps:+(40000/times.reduce((a,b)=>a+b)).toFixed(1),p95ms:+times.sort((a,b)=>a-b)[37].toFixed(2)});
      if(['standard','wide','lowShadows','lowContact'].includes(mode))await save(mode,renderer.domElement.toDataURL());
    }
    const [full,contact,restored]=results.slice(-3);
    if(contact.calls>=full.calls||contact.triangles>=full.triangles||
       restored.calls!==full.calls||restored.triangles!==full.triangles||restored.textures!==full.textures)
      throw Error('Dynamic shadow transition '+JSON.stringify([full,contact,restored]));
    const enemy=scene.getObjectByName('ghoul').children.find(child=>child.isSkinnedMesh);
    const contacts=scene.getObjectByName('Fighter contact shadows');
    if(!contacts?.visible||contacts.count!==36)throw Error('Infantry footprint count');
    const matrix=new T.Matrix4();
    contacts.getMatrixAt(0,matrix);
    const foot=new T.Vector3().setFromMatrixPosition(matrix);
    if(foot.distanceTo(new T.Vector3(units[0].x,.018,units[0].z))>1e-5)throw Error('Misplaced footprint');
    const near=enemy.geometry;
    function atDistance(d){
      art.render({time:6,hero,units:[{...hero,code:'ugho'}],room:'lane',portal:false,
        gate:hero,active:'Harf',camera:new T.Vector3(0,1,hero.z+d)});
      return enemy.geometry;
    }
    const farGeometry=atDistance(16);
    if(farGeometry.index.count>=near.index.count||enemy.castShadow||atDistance(14)!==farGeometry)
      throw Error('Distant infantry');
    if(atDistance(12)!==near||!enemy.castShadow||atDistance(14)!==near)
      throw Error('Near infantry');
    if(contacts.count!==1)throw Error('Stale footprints');
    art.render({time:6,hero,units:[{...units[0],hp:0}],room:'lane',portal:false,
      gate:hero,active:'Harf',camera:camera.position});
    if(contacts.count||contacts.visible)throw Error('Dead unit footprint');
    atDistance(12);
    // Check the expensive path can be released and recreated, including
    // the depth texture used to blend particles against the scene.
    if(light.releasePost){
      const allocated=renderer.info.memory.textures;
      for(let cycle=0;cycle<2;cycle++){
        light.releasePost();
        renderer.setDrawingBufferSize(1152,648,.72);
        light.begin(true);renderer.render(scene,camera);light.end();
        if(renderer.info.memory.textures>=allocated)throw Error('Post buffers retained');
        renderer.setDrawingBufferSize(1152,648,1);
        // The composer swaps read/write targets each frame. Both buffers
        // must have been used before comparing with the warm baseline.
        for(let frame=0;frame<2;frame++){
          light.begin(false);renderer.render(scene,camera);light.end();
        }
        const error=gl.getError();
        console.log('Recovery',cycle,allocated,renderer.info.memory.textures,error);
        if(error||renderer.info.memory.textures!==allocated)throw Error('Post recovery');
      }
    }
    light.dispose();spark.material.dispose();spark.geometry.dispose();art.dispose();field.dispose();release();renderer.dispose();
    return results;
  });
  console.table(rows);
  assert.deepEqual(errors,[]);
  await writeFile(dir+'/profile.json',JSON.stringify(rows,null,2));
}finally{await browser.close()}
