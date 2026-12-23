import * as T from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {bootCampaign} from '../../src/campaign-main.ts';
import {Battle} from '../../src/battle.ts';
import {paladin} from '../paladin.js';
import {hammerFx} from './hammer.js';

const $=id=>document.getElementById(id);
const battle=new Battle(['Hpal','Hamg'],'normal');
const {game,player}=battle;
// Use standard troop templates and skill requirements. Only this practice opener is staged.
game.dual.levelEvent(3);
for(const slot of [0,2,2])battle.hero.learn(slot);
game.dual.reserve.learn(0);
player.z=-33;
const formation=[['ugho',1.6,-5],['ogru',-2.8,-6.6],['ucry',4.6,-8.1]];
const first=battle.units.length;
for(const [code] of formation)game.troops.push({code,count:1,lane:0,wave:0});
battle.step(0,0,false);
const squad=battle.units.slice(first,first+formation.length);
squad.forEach((u,i)=>{
  const [,x,z]=formation[i];
  u.x=x;u.z=player.z+z;u.yaw=Math.atan2(x,z);u.moving=false;
});
const objective=document.createElement('span');
objective.className='vanguard';
let cleared=0,charge=0,castingUntil=-1,impact,fx;
function frame(time,attacking){
  if(!objective.isConnected)$('cp-goal').prepend(objective);
  const down=squad.filter(u=>u.hp<=0).length;
  if(down!==cleared||!objective.textContent){
    cleared=down;
    objective.textContent=down===squad.length?'✓ Đã chặn tiên phong':'Tiên phong · '+down+'/'+squad.length;
    if(down===squad.length)game.notice('Đã chặn quân tiên phong · Tiếp tục bảo vệ thành');
  }
  if(battle.hero.id!=='Hpal'||!battle.hero.alive){
    castingUntil=-1;charge=0;fx.hide();return;
  }
  impact=battle.effects.find(e=>e.caster==='Hpal'&&e.basic);
  if(impact)castingUntil=-1;
  else if(battle.casts.some(c=>c.caster==='Hpal'))castingUntil=time+.46;
  const cd=battle.attackCooldown,target=battle.displayTarget();
  charge=attacking&&cd>0&&cd<.29&&target&&battle.gap(target)<=battle.weapon.attack+12
    ?T.MathUtils.smoothstep(.29-cd,0,.24):0;
}
function createModel(scene,renderer){
  const generator=new T.PMREMGenerator(renderer),room=new RoomEnvironment();
  const env=generator.fromScene(room,.04);
  room.dispose();generator.dispose();
  const model=paladin({compact:matchMedia('(pointer: coarse), (max-width: 960px)').matches});
  const node=new T.Group(),muzzle=model.muzzle;
  node.name='Hpal';node.add(model.root);
  const metals=new Set();
  model.root.traverse(o=>{
    if(!o.isMesh)return;
    o.material.envMap=env.texture;
    o.material.envMapIntensity=.52;
    if(o.material.metalness>.5)metals.add(o.material);
  });
  fx=hammerFx(scene);
  const shadow=new T.CircleGeometry(.69,24).rotateX(-Math.PI/2);
  const alpha=new Float32Array(shadow.attributes.position.count*4).fill(1);
  for(let i=3;i<alpha.length;i+=4)alpha[i]=i===3?.78:0;
  shadow.setAttribute('color',new T.BufferAttribute(alpha,4));
  const shade=new T.Mesh(shadow,new T.MeshBasicMaterial({
    color:0x0a0610,transparent:true,depthWrite:false,vertexColors:true
  }));
  shade.position.y=.014;shade.scale.z=.8;node.add(shade);
  function pose(p,time){
    node.visible=p.hp>0;
    node.position.set(p.x,0,p.z);
    node.rotation.y=p.yaw+Math.PI;
    const cast=T.MathUtils.smoothstep(castingUntil-time,0,.42);
    const attack=cast>0?0:impact?1:p.attack;
    model.pose(time,{moving:p.moving,attack,hurt:p.hurt,cast,windup:charge});
    for(const mat of metals)mat.emissive.setRGB(.58*p.hurt+.065*cast,.114*cast+.045*p.hurt,.17*cast);
    if(node.visible&&battle.hero.alive)fx.update(time,muzzle,impact,charge);
    else fx.hide();
  }
  function dispose(){
    fx.dispose();model.dispose();env.dispose();shadow.dispose();shade.material.dispose();node.removeFromParent();
  }
  return {id:'Hpal',actor:{node,muzzle,pose,dispose}};
}
async function ready(){
  $('brief').hidden=false;
  $('cp').inert=true;
  if(!document.querySelector('dialog[open]'))$('begin').focus({preventScroll:true});
  await new Promise(resolve=>$('begin').addEventListener('click',resolve,{once:true}));
  $('brief').remove();$('cp').inert=false;
  $('viewport').focus({preventScroll:true});
}
bootCampaign({battle,createModel,ready,frame}).catch(error=>{
  $('loading').hidden=false;
  $('loading').textContent='Không mở được trận thử. Hãy kiểm tra WebGL 2 và tải lại.';
  console.error(error);
});
