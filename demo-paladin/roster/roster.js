import * as T from 'three';
import {roster,names} from '../../src/hero-skills.ts';
import {rosterActor} from '../../src/roster-model.ts';
import {studio} from '../../src/hero-surface.ts';
import {sequence} from '../sequence.js';

const $=id=>document.getElementById(id);
const scene=new T.Scene(),canvas=document.querySelector('canvas');
const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true});
renderer.toneMapping=T.ACESFilmicToneMapping;
studio(renderer,scene,.37);
const camera=new T.OrthographicCamera(-1,1,1,-1,.1,40);
const fill=new T.HemisphereLight(0xfff5df,0x95bbf6,.95);
const key=new T.DirectionalLight(0xffecd3,2.3),rim=new T.DirectionalLight(0x9fdcff,3.4);
key.position.set(-4,5,5);rim.position.set(3,3,-4);scene.add(fill,key,rim);
const matte=new T.MeshBasicMaterial({color:0x000000,side:T.DoubleSide});
const selectors=[$('left'),$('right')];
let actors=[],rotation=.23,pitch=.14,zoom=1,time=0,playing=false,slow=false;
const pairs=[['Hpal','Harf'],['Hvwd','H009'],['Hjai','Hblm'],['Udre','Nplh'],['Emoo','H000']];
function setPair(ids){
  actors.forEach(a=>{scene.remove(a.node);a.dispose()});
  actors=ids.map((id,i)=>{
    selectors[i].value=id;
    const actor=rosterActor(id);scene.add(actor.node);return actor;
  });
  time=0;appearance();
}
for(const select of selectors){
  for(const id of roster)select.add(new Option(names[id],id));
  select.onchange=()=>setPair(selectors.map(s=>s.value));
}
for(const [i,ids] of pairs.entries()){
  const b=document.createElement('button');b.dataset.index='Cặp '+(i+1);
  b.textContent=ids.map(id=>names[id].replace('Archmage · ','')).join(' / ');
  b.onclick=()=>setPair($('look').selectedIndex&&Math.random()<.5?[...ids].reverse():ids);
  $('pairs').append(b);
}
$('flip').onclick=()=>setPair(selectors.map(s=>s.value).reverse());
const presets=[
  ['#2d5060',0xffecd3,2.3,0x9fdcff,3.4],['#acd9ee',0xdaf8ff,3,0x79bfff,4.1],
  ['#963720',0xffbb76,2.1,0xff5416,4],['#10132c',0x9cadf3,1.2,0x529cff,2.8]
];
function appearance(){
  const mode=$('look').selectedIndex;
  const [bg,col,power,edge,strength]=presets[$('light').selectedIndex];
  document.body.classList.toggle('blind',mode!==0);
  document.body.classList.toggle('gray',mode===1);
  document.body.style.setProperty('--ambient',bg);
  scene.background=mode===2?new T.Color(0xd5e0e6):null;
  scene.overrideMaterial=mode===2?matte:null;
  for(const a of actors)for(const o of a.node.children)if(o.material?.transparent)o.visible=mode!==2;
  key.color.setHex(col);key.intensity=power;rim.color.setHex(edge);rim.intensity=strength;
}
$('light').onchange=appearance;
$('look').onchange=()=>{
  appearance();
  if($('look').selectedIndex){
    side=0;$('angle').click();setPlay(false);
    if(Math.random()<.5)$('flip').click();
  }
};
let side=0;
$('angle').onclick=()=>{
  side=(side+1)%3;
  rotation=[.23,Math.PI,Math.PI/2][side];pitch=side===1?.38:.14;
  $('angle').textContent=['Mặt sau','Góc nghiêng','Mặt trước'][side];
};
function setPlay(on){
  playing=on;time=0;$('play').setAttribute('aria-pressed',String(on));
  $('play').textContent=on?'Dừng':'Diễn thử';
}
$('play').onclick=()=>setPlay(!playing);
$('slow').onclick=()=>{slow=!slow;$('slow').setAttribute('aria-pressed',String(slow))};
function magnify(value){
  zoom=T.MathUtils.clamp(value,.75,2.45);$('zoom').setAttribute('aria-pressed',String(zoom>1));
}
$('zoom').onclick=()=>magnify(zoom>1?1:1.68);
canvas.onwheel=e=>{e.preventDefault();magnify(zoom*Math.exp(-e.deltaY*.001))};
canvas.onpointerdown=e=>canvas.setPointerCapture(e.pointerId);
canvas.onpointermove=e=>{
  if(canvas.hasPointerCapture(e.pointerId)){
    rotation+=e.movementX*.012;pitch=T.MathUtils.clamp(pitch+e.movementY*.008,-.22,.98);
  }
};
const query=new URLSearchParams(location.search);
setPair(['Hpal',roster.includes(query.get('hero'))?query.get('hero'):'Harf']);
const view=new ResizeObserver(()=>{
  renderer.setPixelRatio(Math.min(1.75,devicePixelRatio));renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);
});
view.observe(canvas);
let previous=performance.now();
renderer.setAnimationLoop(now=>{
  const dt=Math.min(.08,(now-previous)/1000);previous=now;
  if(playing)time=(time+dt*(slow?.35:1))%6.7;
  if(!canvas.clientHeight||!canvas.clientWidth)return;
  const aspect=canvas.clientWidth/Math.max(1,canvas.clientHeight);
  const span=Math.max(1.49,3.18/aspect)/zoom;
  camera.top=span;camera.bottom=-span;camera.right=span*aspect;camera.left=-camera.right;
  const y=1.15+.37*(zoom-1);
  camera.position.set(0,y+10*Math.sin(pitch),10*Math.cos(pitch));camera.lookAt(0,y,0);
  camera.updateProjectionMatrix();
  const p=sequence(time);
  actors.forEach((a,i)=>a.pose({...p,x:(2*i-1)*Math.min(camera.right*.5,1.77),
    yaw:p.yaw+rotation-.27},time,selectors[i].value));
  renderer.render(scene,camera);
});
