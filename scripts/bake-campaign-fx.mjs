// Run from the repository root with "node scripts/bake-campaign-fx.mjs".
// Bake PixelFX offline; the combat renderer needs only the resulting texture.
import {readFileSync} from 'node:fs';
import {canvas,loadEffect,renderFrames,save} from '../node_modules/pixelfx/tools/lib/fxlib.mjs';
import {encodePNG} from '../node_modules/pixelfx/tools/lib/png.mjs';

const effects={
  slash:'melee/sword-slash', cleave:'melee/heavy-cleave', double:'melee/double-slash',
  claw:'melee/claw-swipe', hammer:'melee/hammer-smash', spin:'melee/spin-slash',
  spark:'impacts/hit-spark', crit:'impacts/crit-hit', blunt:'impacts/blunt-hit',
  muzzle:'projectiles/muzzle-shotgun', bullet:'impacts/bullet-impact',
  explosion:'explosions/small-explosion', fire:'fire/flame-pillar', meteor:'fire/meteor',
  frost:'ice/frost-nova', freeze:'ice/ice-crystal', ice:'ice/ice-shatter',
  water:'water/splash', wave:'water/wave-crash',
  lightning:'lightning/lightning-strike', zap:'lightning/zap-hit',
  heal:'holy/heal-aoe', holy:'holy/smite', shield:'holy/divine-shield', blessing:'holy/holy-pillar',
  arcane:'arcane/mana-burst', blink:'spawn/poof', charge:'arcane/spell-charge',
  shadow:'shadow/dark-explosion', curse:'shadow/hex-sigil', soul:'fire/spirit-flame',
  poison:'nature/acid-splash', root:'nature/root-snare', leaf:'nature/leaf-storm',
  quake:'impacts/ground-slam', smoke:'explosions/smoke-bomb', summon:'spawn/spawn-portal',
  rage:'fire/fire-ring', star:'arcane/star-fall', plasma:'explosions/plasma-explosion',
  wind:'nature/tornado', skull:'shadow/necro-skulls', stun:'status/stunned', bleed:'nature/acid-splash'
};
const windows={
  slash:[.03,.43],blunt:[0,.48],muzzle:[0,.32],hammer:[.04,.55],
  cleave:[.12,.57],explosion:[0,.85],meteor:[.26,1.43],quake:[0,.69],
  wave:[.58,1.75],bullet:[0,.31],fire:[0,1.38],root:[0,1.53],
  holy:[.27,.85],zap:[.06,.65],bleed:[.23,1.1],rage:[0,1.47]
};
const palettes={
  bleed:['#27061c','#490d22','#86213d','#be3055','#d33246','#f86366','#ff8775','#ffc6a0']
};
const columns=24,cell=84,edge=columns*cell,padding=2;
const image=new Uint8ClampedArray(edge*edge*4);
const demo=canvas(3*6*cell,15*(cell+17),[26,37,52,255]);
const directory='public/siege/fx';
const atlas=[];
let index=0;

function samples(clip,rendered){
  // Trim the invisible lead-in and the long cooling tails of particle sims.
  const [start,end]=windows[clip]??[0,Infinity];
  const frames=rendered.frames.filter(({t})=>t>=start&&t<=end);
  const weights=frames.map(({clear})=>{
    let mass=0;
    for(let i=3;i<clear.length;i+=4)mass+=clear[i];
    return mass;
  });
  const peak=Math.max(...weights);
  const valid=weights.map((v,i)=>v>peak*.045?i:-1).filter(i=>i>=0);
  const count=Math.min(13,valid.length);
  if(count<2)throw new Error('Blank clip '+clip);
  return Array.from({length:count},(_,i)=>{
    const t=i/(count-1);
    return frames[valid[Math.round(t*(valid.length-1))]].clear;
  });
}

function framing(frames,w,h){
  // One union for the entire animation, so the image doesn't wobble when
  // a new particle enters or a small fragment blinks out.
  let left=w,top=h,right=0,bottom=0;
  for(const data of frames)for(let i=0;i<w*h;i++){
    if(data[i*4+3]<16)continue;
    const x=i%w,y=Math.floor(i/w);
    left=Math.min(x,left);right=Math.max(x,right);
    top=Math.min(y,top);bottom=Math.max(y,bottom);
  }
  const scale=Math.max(right-left+1,bottom-top+1)/(cell-2*padding);
  return {scale,cx:(right+left+1)/2,cy:(bottom+top+1)/2};
}

function resize(data,w,h,{scale,cx,cy}){
  const rgba=new Uint8ClampedArray(cell*cell*4);
  // Alpha-weighted area sampling preserves thin arcs, without black fringes.
  const steps=Math.ceil(scale);
  let area=0;
  for(let y=padding;y<cell-padding;y++)for(let x=padding;x<cell-padding;x++){
    let r=0,g=0,b=0,a=0;
    for(let dy=0;dy<steps;dy++)for(let dx=0;dx<steps;dx++){
      const sx=Math.floor(cx+(x-cell/2+(dx+.5)/steps)*scale);
      const sy=Math.floor(cy+(y-cell/2+(dy+.5)/steps)*scale);
      if(sx<0||sy<0||sx>=w||sy>=h)continue;
      const p=(sy*w+sx)*4,k=data[p+3];
      r+=data[p]*k;g+=data[p+1]*k;b+=data[p+2]*k;a+=k;
    }
    if(a){
      const i=(y*cell+x)*4;
      rgba[i]=r/a;rgba[i+1]=g/a;rgba[i+2]=b/a;rgba[i+3]=a/(steps*steps);
      area+=rgba[i+3];
    }
  }
  if(!area)throw new Error('Empty atlas cell '+index);
  return rgba;
}

for(const [clip,id] of Object.entries(effects)){
  const fx=await loadEffect(id);
  // Only simulate through the last sample. The effect's own module retains
  // its original duration, including its internal keyframe timings.
  if(windows[clip])fx.meta={...fx.meta,duration:Math.min(fx.meta.duration,windows[clip][1])};
  const options=palettes[clip]?{palette:palettes[clip]}:{};
  const r=renderFrames(fx,{actor:false,seed:13,bg:'none',options});
  const frames=samples(clip,r);
  const box=framing(frames,r.w,r.h);
  const dx=atlas.length%3*6*cell,dy=Math.floor(atlas.length/3)*(cell+17);
  demo.text(clip+'  '+id,dx+3,dy+1);
  atlas.push('  '+clip+':['+index+','+frames.length+'],');
  let preview=0;
  for(const [f,source] of frames.entries()){
    if(index>=columns*columns)throw new Error('Atlas overflow');
    const data=resize(source,r.w,r.h,box);
    const x=index%columns*cell,y=Math.floor(index/columns)*cell;
    for(let j=0;j<cell;j++)image.set(data.subarray(j*cell*4,(j+1)*cell*4),4*((y+j)*edge+x));
    if(f===Math.round(preview*(frames.length-1)/5))
      demo.paste(data,cell,cell,dx+cell*preview++,dy+16);
    index++;
  }
}
save('artifacts/fx-bake/contact.png',demo.png());
save(directory+'/campaign.png',encodePNG(edge,edge,image));
save(directory+'/LICENSE.txt',readFileSync('node_modules/pixelfx/LICENSE'));
save(directory+'/NOTICE.md',readFileSync('node_modules/pixelfx/NOTICE.md'));
save('src/pixel-atlas.ts',[
  '// Generated by scripts/bake-campaign-fx.mjs. [first cell, count] from the top left.',
  "export const atlasUrl='/siege/fx/campaign.png';",
  'export const columns='+columns+';',
  'export const atlas={',...atlas,'} as const;',
  'export type Clip=keyof typeof atlas;',''
].join('\n'));
console.log(atlas.length,'clips',index,'frames',edge,'px square');
