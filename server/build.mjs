import {build} from 'esbuild';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
const out='artifacts/simulation.mjs';
const bundle=await build({write:false,stdin:{contents:`
export {Battle} from './src/battle.ts';
export {roster} from './src/hero-skills.ts';
export {difficulties} from './src/difficulty.ts';
`,resolveDir:process.cwd()},bundle:true,platform:'node',format:'esm',outfile:out});
// Rebuilding unchanged game logic should not restart a live development room.
await mkdir('artifacts',{recursive:true});
const previous=await readFile(out,'utf8').catch(()=>null);
if(previous!==bundle.outputFiles[0].text)await writeFile(out,bundle.outputFiles[0].text);
