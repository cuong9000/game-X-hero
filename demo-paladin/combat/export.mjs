// Bundle just the assets used in this two-hero solo preview.
import {build} from 'esbuild';
import {resolve} from 'node:path';
import {readFile,writeFile,mkdir} from 'node:fs/promises';

const read=path=>readFile(path,'utf8');
const data=async(path,type)=>'data:'+type+';base64,'+(await readFile(path)).toString('base64');
const atlas=await data('public/siege/fx/campaign.png','image/png');
const wizard=await data('public/siege/champions/Hamg.webp','image/webp');
const knight=await data('public/siege/champions/Hpal.webp','image/webp');
const bundle=await build({
  stdin:{resolveDir:process.cwd(),contents:`
    import './src/bastion.css';
    import './demo-paladin/combat/combat.js';
    import './demo-paladin/combat/combat.css';
  `},
  bundle:true,write:false,outdir:'artifacts',format:'iife',minify:true,
  loader:{'.woff2':'dataurl','.png':'dataurl','.webp':'dataurl'},
  plugins:[{name:'preview-assets',setup(context){
    context.onResolve({filter:/^\/siege\//},({path})=>{
      if(path==='/siege/modes/citadel.png'||path==='/siege/defense-faces.png')
        return {path:'data:,',external:true}; // unused menu styles
      return {path:resolve('public'+path)};
    });
  }}]
});
const js=bundle.outputFiles.find(f=>f.path.endsWith('.js')).text
  .replaceAll('/siege/fx/campaign.png',()=>atlas)
  .replaceAll('href="./"','href="./X-Hero-Paladin-Combat.html"');
const css=bundle.outputFiles.find(f=>f.path.endsWith('.css')).text+
  '#cp[data-hero=Hpal] #cp-face .hero-icon,#cp[data-hero=Hamg] #cp-reserve .hero-icon{--portrait:url('+knight+')!important}'+
  '#cp[data-hero=Hamg] #cp-face .hero-icon,#cp[data-hero=Hpal] #cp-reserve .hero-icon{--portrait:url('+wizard+')!important}';
const licenses=await Promise.all(['public/siege/modes/Cinzel-LICENSE.txt','node_modules/three/LICENSE',
  'node_modules/@fontsource-variable/roboto/LICENSE','public/siege/fx/NOTICE.md','public/siege/fx/LICENSE.txt'].map(read));
const html=(await read('demo-paladin/combat/index.html'))
  .replace('href="../"','href="./X-Hero-Paladin.html"')
  .replace('<link rel="stylesheet" href="/src/bastion.css">','')
  .replace('<link rel="stylesheet" href="./combat.css">',()=>'<style>'+css+'</style>')
  .replace('<script type="module" src="./combat.js"></script>',()=>'<script>'+js+'</script>\n<!--\n'+licenses.join('\n')+'\n-->');
await mkdir('artifacts',{recursive:true});
await writeFile('artifacts/X-Hero-Paladin-Combat.html',html);
