import {frameBudget} from './frame-budget.js';
import {chooseMode} from './online.js';
import {touchUI} from './campaign-skill-icon.js';
import {showMobileDisplay} from './mobile-display.js';
import * as T from 'three';
import {campaignArt} from './campaign-art.js';
import {weaponTrail} from './weapon-trail.js';
import {palette} from './hero-skills.js';
import {attackFx} from './hero-vfx.js';
import {campaignFx} from './campaign-fx.js';
import {campaignLight} from './campaign-light.js';
import {enemyHud} from './enemy-hud.js';
import {campaignUI} from './campaign-ui.js';
import {CampaignAttack} from './campaign-attack.js';
import {Battle} from './battle.js';
import {createField} from './world-art.js';
import {rune,roads,distance} from './world.js';
import {STEP_MS} from './core/clock.js';
import {selectPair} from './hero-select.js';
import {studio} from './hero-surface.js';

// The local practice encounter uses the same actor, camera and effects as the campaign.
interface CampaignPreview {
  battle:Battle;
  ready():Promise<void>;
  frame():void;
}
export async function bootCampaign(preview?:CampaignPreview){
  const $=(id:string)=>document.getElementById(id)!;
  const canvas=$('viewport') as HTMLCanvasElement;
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
  document.body.classList.add('campaign');
  $('hud').hidden=true;
  if(touchUI&&matchMedia('(orientation: portrait)').matches)showMobileDisplay();
  const online=preview?undefined:await chooseMode(renderer);
  const battle:Battle=preview?.battle??online?.battle??await selectPair(renderer).then<Battle>(({pair,difficulty,random})=>new Battle(pair,difficulty,random));
  $('hud').hidden=false;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(55,1,.06,900);
  const releaseStudio=studio(renderer,scene);
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  const hall=createField(scene),art=campaignArt(scene),trail=weaponTrail(scene);
  let castingUntil=-1,lastActor='',lastZone=-1;
  const gunTarget=new T.Vector3();
  let aiming=false;
  const fxRoot=new T.Group(),fx=campaignFx(fxRoot);
  const light=campaignLight(renderer,scene,camera,fxRoot);
  const lighting=new Map<string,[number,number,number]>([
    ['lane',[0x101d31,0x9fbdcc,0xffdfb5]],
    ['survival',[0x2b5279,0x547ea3,0x77c9ff]],
    ['final',[0xc84824,0x9f5444,0xff8554]],
    ['special',[0x7164a0,0x625791,0xd6aeff]],
    ['boss',[0x9a251d,0x96372b,0xff6242]]
  ]);
  const keysLight:T.DirectionalLight[]=[];
  scene.traverse(o=>{if(o instanceof T.DirectionalLight)keysLight.push(o);});
  let chamber='';
  const keys=new Set<string>(),look={id:-1,x:0,y:0,firing:false};
  const stick={id:-1,x:0,z:0,cx:0,cy:0,radius:0,floating:false,moved:false};
  const attack=new CampaignAttack();
  const signalController=new AbortController(),{signal}=signalController;
  const startZoom=5.1,startPitch=.37,shoulder=.95;
  let zoom=startZoom,desiredZoom=startZoom,overview=false,savedYaw=0;
  const fingers=new Map<number,{x:number,z:number}>();
  let pinch=0;
  function changeZoom(factor:number){
    desiredZoom=T.MathUtils.clamp(desiredZoom*factor,2.65,92);
  }
  const mist=scene.fog;
  const markers=new T.InstancedMesh(new T.CircleGeometry(1,12).rotateX(-Math.PI/2),new T.MeshBasicMaterial({depthTest:false}),1024);
  markers.frustumCulled=false;markers.renderOrder=20;scene.add(markers);
  const markMatrix=new T.Matrix4(),markColor=new T.Color();
  function mark(p:{x:number,z:number},size:number,tint:number){
    if(markers.count>=markers.instanceMatrix.count)return;
    markers.setMatrixAt(markers.count,markMatrix.makeScale(size,1,size).setPosition(p.x,3,p.z));
    markers.setColorAt(markers.count++,markColor.setHex(tint));
  }
  canvas.addEventListener('wheel',e=>{
    if(ui.paused||overview)return;
    e.preventDefault();
    const pixels=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?innerHeight:1);
    changeZoom(Math.exp(T.MathUtils.clamp(pixels*.002,-.65,.65)));
  },{passive:false,signal});
  let firePointer=-1,acc=0,last=performance.now(),pitch=startPitch,time=0;
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  let selected:Battle['units'][number]|undefined,stickTarget:typeof selected;
  let drag=0;
  function clear(){
    selected=undefined;
    fingers.clear();pinch=0;
    keys.clear();firePointer=look.id=-1;resetStick();
    look.firing=false;attack.clearHolds();
    ui.attackState(attack.attacking,attack.auto?1:0);
  }
  const ui=campaignUI(battle,clear);
  const fire=$('cp-fire'),stickEl=$('cp-stick'),thumb=stickEl.firstElementChild as HTMLElement;
  const toggleOverview=()=>{
    clear();
    overview=!overview;
    $('world-view').setAttribute('aria-pressed',String(overview));
    if(overview){savedYaw=battle.player.yaw;battle.player.yaw=0;}
    else battle.player.yaw=savedYaw;
  };
  $('world-view').onclick=toggleOverview;
  const enemies=enemyHud($('cp'));
  const budget=frameBudget();
  function resizeBuffer(){
    const native=Math.min(devicePixelRatio,1.65,Math.sqrt(2350000/(innerWidth*innerHeight)));
    renderer.setDrawingBufferSize(innerWidth,innerHeight,native*budget.scale);
  }
  function resize(){
    if(stick.id!==-1)resetStick();
    camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
    budget.reset();resizeBuffer();
  }
  resize();
  if(preview){
    draw();
    const refresh=()=>{resize();draw();};
    window.addEventListener('resize',refresh);
    await preview.ready();
    window.removeEventListener('resize',refresh);
    last=performance.now();
  }
  window.addEventListener('resize',resize,{signal});
  window.addEventListener('blur',clear,{signal});
  document.addEventListener('visibilitychange',()=>{clear();last=performance.now();},{signal});
  window.addEventListener('keydown',e=>{
    if(e.target instanceof HTMLInputElement&&e.code!=='Escape')return;
    if(e.ctrlKey||e.metaKey||e.altKey||e.repeat)return;
    const code=e.code.replace(/^Key/,'');
    if(ui.paused&&code==='Tab')return;
    if(code.startsWith('Arrow')||code==='Tab'||code==='Escape'||code==='Home')e.preventDefault();
    ui.keydown(code);
    if(ui.paused)return;
    if(code==='V')toggleOverview();
    if(code==='A'){attack.press('key',e.timeStamp);return;}
    if(code==='Home'){if(overview)toggleOverview();battle.player.yaw=0;pitch=startPitch;zoom=desiredZoom=startZoom;}
    keys.add(code);
  },{signal});
  window.addEventListener('keyup',e=>{
    if(e.code==='KeyA')attack.release('key',e.timeStamp);
    keys.delete(e.code.replace(/^Key/,''));
  },{signal});
  fire.onpointerdown=e=>{
    if(e.button!==0||firePointer!==-1||ui.paused)return;
    fire.setPointerCapture(e.pointerId);firePointer=e.pointerId;
    attack.press('button',e.timeStamp);
  };
  fire.oncontextmenu=e=>e.preventDefault();
  function separation(){
    const [a,b]=fingers.values();
    return a&&b?Math.max(12,distance(a,b)):0;
  }
  function resetStick(){
    stick.id=-1;stick.x=stick.z=0;stickTarget=undefined;
    stickEl.classList.remove('floating');
    stickEl.style.removeProperty('left');stickEl.style.removeProperty('top');
    thumb.style.removeProperty('transform');
  }
  function positionStick(){
    stickEl.style.left=stick.cx+'px';
    stickEl.style.top=stick.cy+'px';
  }
  function startStick(e:PointerEvent){
    if(ui.paused||stick.id!==-1||e.button!==0)return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    stick.id=e.pointerId;stick.moved=false;
    stick.floating=e.pointerType==='touch';
    stickEl.classList.toggle('floating',stick.floating);
    const r=stickEl.getBoundingClientRect();
    stick.radius=Math.max(18,r.width*.28);
    if(stick.floating){
      stick.cx=e.clientX;stick.cy=e.clientY;
      positionStick();
      if(!overview)stickTarget=enemies.pick(stick.cx,stick.cy);
    }else{
      stick.cx=r.left+r.width/2;stick.cy=r.top+r.height/2;
      stickMove(e);
    }
  }
  function stickMove(e:PointerEvent){
    if(e.pointerId!==stick.id)return;
    const x=e.clientX-stick.cx,z=e.clientY-stick.cy,d=Math.hypot(x,z);
    const dead=stick.floating?5:0;
    if(d>dead)stick.moved=true;
    // Keep the pad within thumb reach so a long swipe can reverse immediately.
    if(stick.floating&&d>stick.radius){
      stick.cx=e.clientX-x/d*stick.radius;
      stick.cy=e.clientY-z/d*stick.radius;
      positionStick();
    }
    const strength=T.MathUtils.clamp((d-dead)/(stick.radius-dead),0,1);
    stick.x=d?x/d*strength:0;stick.z=d?z/d*strength:0;
    thumb.style.transform='translate('+stick.x*68+'%,'+stick.z*68+'%)';
  }
  stickEl.onpointerdown=startStick;
  stickEl.onpointermove=stickMove;
  canvas.onpointerdown=e=>{
    if(ui.paused)return;
    if(online?.aim(e,camera))return;
    if(e.pointerType==='touch'&&e.clientX<innerWidth/4){
      startStick(e);return;
    }
    if(overview)return;
    if(e.pointerType==='touch'&&fingers.size<2&&(look.id===-1||fingers.has(look.id))){
      fingers.set(e.pointerId,{x:e.clientX,z:e.clientY});
      if(fingers.size===2){
        canvas.setPointerCapture(e.pointerId);
        pinch=separation();selected=undefined;look.firing=false;drag=Infinity;
        return;
      }
    }
    if(look.id!==-1)return;
    canvas.setPointerCapture(e.pointerId);
    look.id=e.pointerId;look.x=e.clientX;look.y=e.clientY;
    drag=0;
    selected=e.button===0?enemies.pick(e.clientX,e.clientY):undefined;
    look.firing=!selected&&e.pointerType==='mouse'&&e.button===0;
  };
  canvas.oncontextmenu=e=>e.preventDefault();
  canvas.onpointermove=e=>{
    if(e.pointerId===stick.id){stickMove(e);return;}
    const touch=fingers.get(e.pointerId);
    if(touch){
      touch.x=e.clientX;touch.z=e.clientY;
      if(pinch){
        const next=separation();
        if(!overview)changeZoom(pinch/next);
        pinch=next;return;
      }
    }
    if(e.pointerId!==look.id||overview)return;
    drag+=Math.hypot(e.clientX-look.x,e.clientY-look.y);
    if(drag>8)selected=undefined;
    battle.player.yaw-=(e.clientX-look.x)*.006;
    pitch=T.MathUtils.clamp(pitch+(e.clientY-look.y)*.004,-.35,.7);
    look.x=e.clientX;look.y=e.clientY;
  };
  for(const name of ['pointerup','pointercancel','lostpointercapture'] as const){
    window.addEventListener(name,e=>{
      if(fingers.delete(e.pointerId)&&pinch){
        pinch=0;
        if(look.id===e.pointerId)look.id=fingers.keys().next().value??-1;
        const remaining=fingers.get(look.id);
        if(remaining){look.x=remaining.x;look.y=remaining.z;}
      }
      if(firePointer===e.pointerId){
        attack.release('button',e.timeStamp,name!=='pointerup');
        firePointer=-1;
      }
      if(look.id===e.pointerId){
        if(name==='pointerup'&&e.button===0&&drag<=8&&!ui.paused)battle.selectTarget(selected);
        look.id=-1;look.firing=false;selected=undefined;
      }
      if(stick.id===e.pointerId){
        if(name==='pointerup'&&stick.floating&&!stick.moved&&!ui.paused&&!overview)battle.selectTarget(stickTarget);
        resetStick();
      }
    },{signal});
  }
  const key=(code:string)=>Number(keys.has('Arrow'+code));
  function draw(){
    const g=battle.game,h=battle.player;
    if(g.room!==chamber){
      chamber=g.room;
      const colors=lighting.get(chamber);
      if(colors){
        if(scene.background instanceof T.Color)scene.background.setHex(colors[0]);
        mist?.color.setHex(colors[1]);
        keysLight[0]?.color.setHex(colors[2]);
      }
    }
    const {x,z,yaw}=h,cos=Math.cos(yaw),sin=Math.sin(yaw);
    // Original shoulder camera at rest. Dolly along the viewing direction
    // without changing field of view or forcing an overhead angle.
    const delta=zoom-startZoom;
    const arm=startZoom+delta*Math.cos(pitch);
    const height=3.56+delta*(delta<0?.42:Math.max(.09,Math.sin(pitch)));
    camera.position.set(x+sin*arm+cos*shoulder,height,z+cos*arm-sin*shoulder);
    camera.rotation.set(-pitch,yaw,0,'YXZ');
    if(overview){
      const {left,right,top,bottom}=battle.bounds;
      camera.position.set((left+right)/2,Math.max((bottom-top)*1.34,(right-left)/camera.aspect*1.08),(top+bottom)/2);
      camera.rotation.set(-Math.PI/2,0,0);
    }
    scene.fog=overview?null:mist;
    camera.updateMatrixWorld();
    hall.update(camera,h,overview,g.room,g.side?.id,time);
    h.visible=battle.hero.alive;
    const units=battle.visible();
    markers.visible=overview;
    if(overview){
      markers.count=0;
      const size=g.side?.26:1.7;
      mark(h,size*2.25,0xffdb3c);
      for(const u of units)mark(u,u.structure?size*1.6:size,u.ally?0x26ffd3:u.structure?0xff7849:0xe31b35);
      markers.instanceMatrix.needsUpdate=true;
      if(markers.instanceColor)markers.instanceColor.needsUpdate=true;
    }
    if(units.length>48){
      const d=(u:typeof units[number])=>Math.hypot(u.x-h.x,u.z-h.z);
      units.sort((a,b)=>d(a)-d(b));units.length=48;
    }
    enemies.update(battle,overview?[]:units,camera,time);
    const renderUnits:{x:number,z:number,hp:number,code:string,yaw:number,hurt:number,attack:number,moving:boolean,ally?:boolean}[]=units;
    const prop=(code:string,p:{x:number;z:number})=>renderUnits.push({code,...p,hp:1,yaw:0,hurt:0,attack:0,moving:false});
    if(g.rune&&g.room==='lane')prop('I00A',rune);
    if(!g.side&&g.stage==='lane')roads.forEach((r,i)=>{
      if(!g.lanes[i]!.gates&&(overview||distance(h,r.base)<zoom+136)){
        prop('unpl',r.base);r.towers.forEach(t=>prop('uzg1',t));
      }
    });
    if(online){
      online.draw(camera,performance.now());
      online.party.forEach((p,i)=>{
        if(i===online.room.me||!p.alive)return;
        renderUnits.push({...p,ally:true});
        if(overview)mark(p,g.side?.5:3,[0x6cbaff,0xff8472,0x74edaa,0xffcf62][i]!);
      });
    }
    const champion=battle.hero;
    const spinning=!reducedMotion.matches&&battle.areas.some(p=>p.skill?.code==='AOww'&&p.caster===champion.id);
    preview?.frame();
    if(lastActor!==champion.model||lastZone!==g.positionVersion||!champion.alive){
      lastActor=champion.model;lastZone=g.positionVersion;
      trail.hide();castingUntil=-1;aiming=false;
    }
    const impact=battle.effects.find(e=>e.caster===champion.id&&e.basic);
    const spell=battle.casts.find(c=>c.caster===champion.id);
    if(impact)castingUntil=-1;
    else if(spell)castingUntil=time+.46;
    const cast=T.MathUtils.smoothstep(castingUntil-time,0,.42);
    const cd=battle.attackCooldown;
    const target=cd>0&&cd<.29&&(attack.attacking||look.firing)?battle.displayTarget():undefined;
    const windup=target&&battle.gap(target)<=battle.weapon.attack+12?T.MathUtils.smoothstep(.29-cd,0,.24):0;
    if(champion.id==='H008'||champion.id==='H002'){
      const point=impact??spell?.to??(windup?target:undefined);
      if(point){
        gunTarget.set(point.x,spell&&!impact?1.12:1.16,point.z);
        aiming=true;
      }else if(!h.attack&&!cast)aiming=false;
    }
    art.render({hero:{...h,...(aiming?{aim:gunTarget}:{}),attack:impact?1:h.attack,cast,windup,yaw:battle.facing+(spinning?time*12:0),veiled:champion.veiled,empowered:!!champion.form},
      active:champion.model,room:g.room,portal:g.portal,gate:battle.portal,units:renderUnits,time,camera:camera.position});
    if(champion.alive&&!overview&&attackFx(champion.id,champion.form?.code).path==='slash')
      trail.update(time,art.muzzle,impact,windup,palette[champion.id]);
    else trail.hide();
    fx.update(battle,art.muzzle,time);
    battle.summonCasts.length=0;
    if(battle.effects.length)ui.audio.play(battle.effects[0]!.spell?'counter':'hit');
    battle.effects.length=0;
    ui.update();
    battle.casts.length=0;
    light.begin(overview||reducedMotion.matches||budget.simple);
    renderer.render(scene,camera);
    light.end();
    canvas.dataset.draws=String(renderer.info.render.calls);
    canvas.dataset.triangles=String(renderer.info.render.triangles);
    $('loading').hidden=true;
  }
  renderer.setAnimationLoop(now=>{
    const frameMs=now-last,elapsed=Math.max(0,Math.min(250,frameMs));last=now;
    if((ui.paused&&!online)||document.hidden||online?.room.phase==='result'){
      budget.reset();return;
    }
    if(!preview&&!overview&&budget.sample(frameMs)){
      if(budget.simple)light.releasePost();
      hall.setDynamicShadows(budget.dynamicShadows);
      resizeBuffer();
    }
    time+=elapsed/1000;acc+=elapsed;
    zoom=reducedMotion.matches?desiredZoom:T.MathUtils.damp(zoom,desiredZoom,14,elapsed/1000);
    const progress=attack.update(now);
    const held=attack.attacking||look.firing;
    ui.attackState(held,progress);
    if(online){
      online.move(now,ui.paused?0:stick.x+key('Right')-key('Left'),ui.paused?0:stick.z+key('Down')-key('Up'),!ui.paused&&held);
      acc=0;
    }
    while(acc>=STEP_MS){
      battle.step(stick.x+key('Right')-key('Left'),stick.z+key('Down')-key('Up'),held);
      acc-=STEP_MS;
    }
    draw();
  });
  window.addEventListener('pagehide',e=>{
    clear();if(e.persisted)return;
    renderer.setAnimationLoop(null);signalController.abort();ui.audio.dispose();
    markers.dispose();markers.material.dispose();markers.geometry.dispose();
    trail.dispose();light.dispose();fx.dispose();hall.dispose();art.dispose();releaseStudio();renderer.dispose();
  },{signal});
}
