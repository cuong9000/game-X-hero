// Optional offline art build. Requires playwright-core and Chrome, as in the browser QA suite.
// The game only loads the exported WebP files, never a second WebGL renderer.
import {build} from 'esbuild';
import {mkdir,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';

const {chromium}=createRequire(import.meta.url)('playwright-core');
const bundle=await build({
  stdin:{contents:`
    export * as T from 'three';
    export {rosterModel} from './src/roster-model.ts';
    export {studio} from './src/hero-surface.ts';
    export {roster} from './src/hero-skills.ts';
  `,resolveDir:process.cwd()},
  write:false,bundle:true,format:'iife',globalName:'portraits'
});
const browser=await chromium.launch({
  ...(process.env.XHERO_CHROMIUM_PATH?{executablePath:process.env.XHERO_CHROMIUM_PATH}:{channel:'chrome'}),
  args:['--enable-unsafe-swiftshader']
});
try{
  const page=await browser.newPage();
  await page.addScriptTag({content:bundle.outputFiles[0].text});
  const images=await page.evaluate(()=>{
    const {T,roster,rosterModel}=portraits;
    const scene=new T.Scene();
    const renderer=new T.WebGLRenderer({alpha:true,antialias:true});
    const releaseStudio=portraits.studio(renderer,scene,.37);
    renderer.toneMapping=T.ACESFilmicToneMapping;
    const camera=new T.OrthographicCamera(-1,1,1,-1,.1,30);
    camera.position.z=10;
    function light(color,power,x,y,z){
      const l=new T.DirectionalLight(color,power);
      l.position.set(x,y,z);scene.add(l);
    }
    scene.add(new T.HemisphereLight(0xfff6ff,0x98bdff,.86));
    light(0xffecd3,2.3,-4,5,5);
    light(0x7ddcff,3.65,3,3,-4);
    light(0x9cc4ff,.4,4,0,3);
    const output={};
    function render(path,w,h,span,x,y){
      renderer.setSize(w,h,false);
      camera.left=x-span/2;camera.right=x+span/2;
      camera.top=y+span*h/w/2;camera.bottom=y-span*h/w/2;
      camera.updateProjectionMatrix();
      renderer.render(scene,camera);
      output[path]=renderer.domElement.toDataURL('image/webp',.95);
    }
    for(const id of roster){
      const hero=rosterModel(id);
      const pivot=new T.Group();
      pivot.add(hero);scene.add(pivot);
      pivot.rotation.x=.126;
      const beetle=id==='Ucrl',mounted=['Hamg','Emoo','H000','H007'].includes(id);
      const broad=['Otch','Npbm','Udre','Nplh','Nklj','Hmkg'].includes(id);
      const yaw=['Hpal','Obla','H002','Npbm','H008','Udre'].includes(id)?-.23:.24;
      hero.rotation.y=yaw;
      // The head joint is higher on a mount. Frame the face, not the weapon bounds.
      pivot.updateMatrixWorld(true);
      const short=['H008','Hmkg','Npbm'].includes(id);
      const focus=hero.localToWorld(beetle?new T.Vector3(0,.94,.82):
        new T.Vector3(0,short?1.54:mounted?1.79:broad||id==='O00B'?1.69:1.78,.12));
      render(id+'.webp',256,256,beetle?1.53:broad||short?.91:.72,focus.x,focus.y);
      hero.rotation.y=beetle?-.37:.28;
      pivot.rotation.x=beetle?.45:.19;
      const bounds=new T.Box3().setFromObject(pivot,true);
      const size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());
      render(id+'-full.webp',512,640,Math.max(size.x,size.y*.8)*1.08,center.x,center.y);
      scene.remove(pivot);
      hero.geometry.dispose();hero.material.dispose();
    }
    releaseStudio();renderer.dispose();
    return output;
  });
  const folder='public/siege/champions';
  await mkdir(folder,{recursive:true});
  for(const [file,data] of Object.entries(images)){
    if(!data.startsWith('data:image/webp;base64,'))throw Error('WebP unavailable');
    await writeFile(folder+'/'+file,Buffer.from(data.split(',')[1],'base64'));
  }
  console.log('Rendered',Object.keys(images).length,'hero portraits and figures');
}finally{await browser.close()}
