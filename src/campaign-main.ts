import * as T from 'three';
import {campaignArt} from './campaign-art.js';
import {campaignFx} from './campaign-fx.js';
import {enemyHud} from './enemy-hud.js';
import {campaignUI} from './campaign-ui.js';
import {CampaignAttack} from './campaign-attack.js';
import {Battle} from './battle.js';
import {createHall} from './hall.js';
import {STEP_MS} from './core/clock.js';

export function bootCampaign(){
  const $=(id:string)=>document.getElementById(id)!;
  const canvas=$('viewport') as HTMLCanvasElement;
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(55,1,.06,80);
  const hall=createHall(scene),art=campaignArt(scene),battle=new Battle();
  const fx=campaignFx(scene);
  const lighting=new Map<string,[number,number,number]>([
    ['lane',[0xe99578,0x707d83,0xffd1a2]],
    ['survival',[0x2b5279,0x547ea3,0x77c9ff]],
    ['final',[0xc84824,0x9f5444,0xff8554]],
    ['special',[0x7164a0,0x625791,0xd6aeff]],
    ['boss',[0x9a251d,0x96372b,0xff6242]]
  ]);
  const keysLight:T.DirectionalLight[]=[];
  scene.traverse(o=>{if(o instanceof T.DirectionalLight)keysLight.push(o);});
  let chamber='';
  const keys=new Set<string>(),stick={id:-1,x:0,z:0},look={id:-1,x:0,y:0,firing:false};
  const attack=new CampaignAttack();
  const signalController=new AbortController(),{signal}=signalController;
  let firePointer=-1,acc=0,last=performance.now(),pitch=.14,time=0;
  let selected:Battle['units'][number]|undefined;
  let drag=0;
  document.body.classList.add('campaign');
  document.title='X-HERO · Chiến dịch Hero kép';
  function clear(){
    selected=undefined;
    keys.clear();firePointer=stick.id=look.id=-1;stick.x=stick.z=0;
    look.firing=false;attack.clearHolds();
    $('cp-stick').firstElementChild?.removeAttribute('style');
    ui.attackState(attack.attacking,attack.auto?1:0);
  }
  const ui=campaignUI(battle,clear);
  const enemies=enemyHud($('cp'));
  function resize(){
    camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.65,Math.sqrt(2350000/(innerWidth*innerHeight))));
    renderer.setSize(innerWidth,innerHeight,false);
  }
  resize();
  window.addEventListener('resize',resize,{signal});
  window.addEventListener('blur',clear,{signal});
  document.addEventListener('visibilitychange',()=>{clear();last=performance.now();},{signal});
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||e.repeat)return;
    const code=e.code.replace(/^Key/,'');
    if(ui.paused&&code==='Tab')return;
    if(code.startsWith('Arrow')||code==='Tab'||code==='Escape'||code==='Home')e.preventDefault();
    ui.keydown(code);
    if(ui.paused)return;
    if(code==='A'){attack.press('key',e.timeStamp);return;}
    if(code==='Home'){battle.player.yaw=0;pitch=.14;}
    keys.add(code);
  },{signal});
  window.addEventListener('keyup',e=>{
    if(e.code==='KeyA')attack.release('key',e.timeStamp);
    keys.delete(e.code.replace(/^Key/,''));
  },{signal});
  const fire=$('cp-fire'),stickEl=$('cp-stick');
  fire.onpointerdown=e=>{
    if(e.button!==0||firePointer!==-1||ui.paused)return;
    fire.setPointerCapture(e.pointerId);firePointer=e.pointerId;
    attack.press('button',e.timeStamp);
  };
  fire.oncontextmenu=e=>e.preventDefault();
  canvas.onpointerdown=e=>{
    if(ui.paused||look.id!==-1)return;
    canvas.setPointerCapture(e.pointerId);
    look.id=e.pointerId;look.x=e.clientX;look.y=e.clientY;
    drag=0;
    selected=e.button===0?enemies.pick(e.clientX,e.clientY):undefined;
    look.firing=!selected&&e.pointerType==='mouse'&&e.button===0;
  };
  canvas.oncontextmenu=e=>e.preventDefault();
  canvas.onpointermove=e=>{
    if(e.pointerId!==look.id)return;
    drag+=Math.hypot(e.clientX-look.x,e.clientY-look.y);
    if(drag>8)selected=undefined;
    battle.player.yaw-=(e.clientX-look.x)*.006;
    pitch=T.MathUtils.clamp(pitch+(e.clientY-look.y)*.004,-.35,.7);
    look.x=e.clientX;look.y=e.clientY;
  };
  const stickMove=(e:PointerEvent)=>{
    if(e.pointerId!==stick.id)return;
    const r=stickEl.getBoundingClientRect(),x=e.clientX-r.x-r.width/2,z=e.clientY-r.y-r.height/2;
    const d=Math.max(.28*r.width,Math.hypot(x,z));
    stick.x=x/d;stick.z=z/d;
    (stickEl.firstElementChild as HTMLElement).style.transform='translate('+stick.x*68+'%,'+stick.z*68+'%)';
  };
  stickEl.onpointerdown=e=>{stickEl.setPointerCapture(e.pointerId);stick.id=e.pointerId;stickMove(e);};
  stickEl.onpointermove=stickMove;
  for(const name of ['pointerup','pointercancel','lostpointercapture'] as const){
    window.addEventListener(name,e=>{
      if(firePointer===e.pointerId){
        attack.release('button',e.timeStamp,name!=='pointerup');
        firePointer=-1;
      }
      if(look.id===e.pointerId){
        if(name==='pointerup'&&selected&&!ui.paused)battle.strike(selected);
        look.id=-1;look.firing=false;selected=undefined;
      }
      if(stick.id===e.pointerId){stick.id=-1;stick.x=stick.z=0;stickEl.firstElementChild?.removeAttribute('style');}
    },{signal});
  }
  const key=(code:string)=>Number(keys.has('Arrow'+code));
  const g=battle.game,h=battle.player;
  function draw(){
    if(g.room!==chamber){
      chamber=g.room;
      const colors=lighting.get(chamber);
      if(colors){
        if(scene.background instanceof T.Color)scene.background.setHex(colors[0]);
        scene.fog?.color.setHex(colors[1]);
        keysLight[0]?.color.setHex(colors[2]);
      }
    }
    const {x,z,yaw}=h,cos=Math.cos(yaw),sin=Math.sin(yaw);
    const sx=sin*4.35+cos*.45,sz=cos*4.35-sin*.45;
    const ratio=Math.min(1,sx>0?(4.65-x)/sx:(-4.65-x)/sx,sz>0?(5.7-z)/sz:(-34-z)/sz);
    camera.position.set(x+sx*ratio,1.62+ratio*1.17,z+sz*ratio);
    camera.rotation.set(-pitch,yaw,0,'YXZ');camera.updateMatrixWorld();
    h.visible=ratio>.34&&battle.hero.alive;
    const units=battle.visible();
    if(units.length>48){
      const d=(u:typeof units[number])=>Math.hypot(u.x-h.x,u.z-h.z);
      units.sort((a,b)=>d(a)-d(b));units.length=48;
    }
    enemies.update(battle,units,camera,time);
    const renderUnits:{x:number,z:number,hp:number,code:string,yaw:number,hurt:number,attack:number,moving:boolean}[]=units;
    if(g.rune&&g.room==='lane')renderUnits.push({code:'I00A',x:-2.7,z:-4,hp:1,yaw:time,hurt:0,attack:0,moving:false});
    hall.update(time);
    art.render({hero:{...h,yaw:battle.facing},active:battle.hero.id,room:g.room,portal:g.portal,units:renderUnits,time});
    fx.update(battle,art.muzzle,time);
    if(battle.effects.length)ui.audio.play(battle.effects[0]!.spell?'counter':'hit');
    battle.effects.length=0;
    ui.update();renderer.render(scene,camera);
    canvas.dataset.draws=String(renderer.info.render.calls);
    canvas.dataset.triangles=String(renderer.info.render.triangles);
    $('loading').hidden=true;
  }
  renderer.setAnimationLoop(now=>{
    const elapsed=Math.max(0,Math.min(250,now-last));last=now;
    if(ui.paused||document.hidden)return;
    time+=elapsed/1000;acc+=elapsed;
    const progress=attack.update(now);
    const held=attack.attacking||look.firing;
    ui.attackState(held,progress);
    while(acc>=STEP_MS){
      battle.step(stick.x+key('Right')-key('Left'),stick.z+key('Down')-key('Up'),held);
      acc-=STEP_MS;
    }
    draw();
  });
  window.addEventListener('pagehide',e=>{
    clear();if(e.persisted)return;
    renderer.setAnimationLoop(null);signalController.abort();ui.audio.dispose();
    fx.dispose();hall.dispose();art.dispose();renderer.dispose();
  },{signal});
}
