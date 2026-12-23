import './build.mjs';
import {build} from 'esbuild';
import {mkdir,writeFile} from 'node:fs/promises';

// Passenger starts a CommonJS entrypoint outside the domain document root.
const out='artifacts/cpanel';
await mkdir(out,{recursive:true});
await build({
  entryPoints:['server/start.mjs'],outfile:out+'/xhero.js',bundle:true,platform:'node',
  format:'cjs',target:'node22',minify:true,legalComments:'eof',
  banner:{js:"process.env.GAME_ORIGIN ||= 'https://game.cuongnm.click'; process.env.XHERO_MOUNTED='1';"}
});
await writeFile(out+'/package.json',JSON.stringify({
  name:'xhero-online',private:true,type:'commonjs',main:'xhero.js',
  engines:{node:'>=22'},scripts:{start:'node xhero.js'}
},null,2));
