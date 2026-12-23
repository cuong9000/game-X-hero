// Run from the repository root. The main game and its Vite output are left untouched.
import {build} from 'esbuild';
import {mkdir,readFile,writeFile} from 'node:fs/promises';

const js=await build({entryPoints:['demo-paladin/main.js'],bundle:true,write:false,format:'iife',minify:true});
const read=file=>readFile(file,'utf8');
const font=await readFile('public/siege/modes/cinzel.woff2');
const css=(await read('demo-paladin/style.css')).replace('/siege/modes/cinzel.woff2','data:font/woff2;base64,'+font.toString('base64'));
const licenses=await Promise.all(['public/siege/modes/Cinzel-LICENSE.txt','node_modules/three/LICENSE'].map(read));
const html=(await read('demo-paladin/index.html'))
  .replace('<a class="combat" href="./roster/">27 tướng</a>','')
  .replace('href="./combat/"','href="./X-Hero-Paladin-Combat.html"')
  .replace('<link rel="stylesheet" href="./style.css">',()=>'<style>'+css+'</style>')
  .replace('<script type="module" src="./main.js"></script>',()=>'<script>'+js.outputFiles[0].text+'</script>\n<!--\n'+licenses.join('\n')+'\n-->');
await mkdir('artifacts',{recursive:true});
await writeFile('artifacts/X-Hero-Paladin.html',html);
await import('./combat/export.mjs');
