import * as T from 'three';
import {STEP_MS} from './core/clock.js';
import {createHall} from './hall.js';
import {createActors} from './actors.js';
import {createEffects} from './effects.js';
import {Defense,bound,tools,type Enemy,type Place} from './defense.js';
import {hud,el} from './hud.js';
import {sound} from './sound.js';
import {jainaUI} from './jaina-ui.js';
import {createJainaEffects} from './jaina-effects.js';

function boot(){
  const canvas=el('viewport') as HTMLCanvasElement;
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(55,1,.06,80);
  const hall=createHall(scene),actors=createActors(),effects=createEffects(scene);
  const mage=actors.make('mage'),ally=actors.make('ally');
  scene.add(mage.root,ally.root);
  const pools:{orc:(typeof mage)[];heavy:(typeof mage)[]}={orc:[],heavy:[]};
  const game=new Defense(),audio=sound(el('settings'));
  el('sound').removeAttribute('style');
  const keys=new Set<string>();
  const water=createJainaEffects(scene);
  let studying=false;
  const book=jainaUI(game,{cast,pause:value=>{
    studying=value;
    pause(value||document.hidden||portrait.matches);
  }});
  const ui=hud(select);
  const spellKeys:Record<string,number>={KeyQ:0,KeyW:1,KeyE:2,KeyR:3,KeyS:6,KeyD:5};
  const point:T.Vector3=new T.Vector3(),dir=new T.Vector3();
  const life=new AbortController(),{signal}=life;
  const look={id:-1,x:0,y:0},stick={id:-1,x:0,y:0};
  const restPitch=.102;
  let pitch=restPitch,paused=false,time=0,acc=0,last=performance.now();
  type Aim='manual'|'auto';
  let held:Aim|null=null,once:Aim|null=null;
  function resize(){
    camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.65,Math.sqrt(2350000/(innerWidth*innerHeight))));
    renderer.setSize(innerWidth,innerHeight,false);
  }
  resize();window.addEventListener('resize',resize,{signal});
  function frameCamera(){
    const {x,z,yaw}=game.hero,cos=Math.cos(yaw),sin=Math.sin(yaw);
    const sx=sin*4.35+cos*.45,sz=cos*4.35-sin*.45;
    // Reserve the side strips for the wall launchers, including their projecting nozzles.
    const fraction=Math.min(1,sx>0?(4.65-x)/sx:(-4.65-x)/sx,sz>0?(5.7-z)/sz:(-34-z)/sz);
    camera.position.set(x+sx*fraction,1.62+fraction*1.17,z+sz*fraction);
    camera.rotation.set(-pitch,yaw,0,'YXZ');
    camera.updateMatrixWorld();
    mage.root.visible=fraction>.34;
    camera.getWorldDirection(dir);
  }
  function ground(build:boolean):Place{
    const p=camera.position;
    const reach=build?bound(p.y/Math.max(-dir.y,.01),3.5,16):bound((p.y-1.12)/Math.max(-dir.y,.01),2,37);
    return {x:bound(p.x+reach*dir.x,-5,5),z:bound(p.z+reach*dir.z,-35,5)};
  }
  function placement(){
    if(game.slot<2||dir.y>=0)return null;
    const cell=game.cell(ground(true));
    point.set(cell.x,.12,cell.z).project(camera);
    if(point.z<0||point.z>1||Math.abs(point.x)>.91||point.y<-.68||point.y>.8)return null;
    return cell;
  }
  function target(){
    let best:Enemy|undefined,score=Infinity;
    for(const e of game.enemies){
      if(!e.hp)continue;
      point.set(e.x,e.heavy?1.3:1.03,e.z);
      const distance=point.distanceTo(camera.position);
      point.project(camera);
      if(point.z<0||point.z>1)continue;
      const x=point.x*camera.aspect,y=point.y;
      const radius=(e.heavy?1.55:1.09)/distance;
      const value=Math.hypot(x,.75*y);
      if(value>radius+.086)continue;
      // Prefer a nearer body when two silhouettes overlap the reticle.
      const rank=Math.max(0,value-radius*.68)/(radius+.086)+distance*.015;
      if(rank<score){best=e;score=rank;}
    }
    return best;
  }
  function cast(index:number){
    if(paused||game.ended)return;
    frameCamera();
    const enemy=target();
    const a=game.ally;
    point.set(a.x,1,a.z).project(camera);
    const give=index===2&&!enemy&&a.hp>0&&point.z>0&&point.z<1&&
      Math.hypot(point.x*camera.aspect,point.y*.75)<.09+1.05/camera.position.distanceTo(ally.root.position);
    game.slot=0;
    if(game.magic.cast(index,enemy,ground(false),give))audio.play('counter');
    canvas.focus({preventScroll:true});
  }
  function select(index:number){
    if(paused||game.ended)return;
    game.slot=index;game.tipTime=0;held=once=null;
    canvas.focus({preventScroll:true});
  }
  function use(aim:Aim='manual'){
    if(paused||game.ended)return;
    frameCamera();
    if(game.slot>=2){
      const cell=placement();
      if(cell)game.place(cell);
      return;
    }
    held=game.slot===0?aim:null;
    once=held??'manual';
    if(game.phase==='ready')game.start();
  }
  function shoot(){
    const aim=held??once;
    if(!aim||game.fire>0)return;
    once=null;
    if(aim==='auto'){
      const enemy=game.nearestEnemy();
      if(enemy)game.shoot(enemy,enemy);
      return;
    }
    frameCamera();
    game.shoot(target(),ground(false));
  }
  function turn(dx:number,dy:number){
    if(paused||game.ended)return;
    game.hero.yaw-=dx;
    pitch=bound(pitch+dy,-.35,.96);
  }
  function resetStick(){
    stick.id=-1;stick.x=stick.y=0;el('stick').firstElementChild!.removeAttribute('style');
  }
  function pause(value:boolean){
    if(game.ended&&!value)return;
    paused=value;keys.clear();held=once=null;look.id=firePointer=-1;resetStick();audio.quiet();
    fire.dataset.auto='false';
    if(value&&document.pointerLockElement===canvas)document.exitPointerLock();
    el('cover').hidden=!value||studying;
    el('resume').hidden=game.ended;
    if(value&&!studying){
      el('cover').querySelector('h1')!.textContent=game.ended?(game.gate?'Đã giữ vững cổng':'Cổng đã thất thủ'):'Tạm dừng';
      el('summary').textContent='Jaina cấp '+game.jaina.level+' · Đợt '+game.wave+' · '+game.kills+' quái đã hạ · Cổng '+game.gate+'/25';
      el(game.ended?'restart':'resume').focus();
    }else canvas.focus({preventScroll:true});
    last=performance.now();
  }
  el('resume').onclick=()=>pause(false);
  el('restart').onclick=()=>location.reload();
  el('pause').onclick=()=>pause(true);
  el('start').onclick=()=>{game.start();canvas.focus();};
  window.addEventListener('blur',()=>{if(!paused&&game.phase!=='ready')pause(true);},{signal});
  const portrait=matchMedia('(orientation:portrait)');
  portrait.addEventListener('change',()=>{if(portrait.matches&&!paused)pause(true);},{signal});
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden&&!paused&&game.phase!=='ready')pause(true);
  },{signal});
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey)return;
    if(e.code==='KeyK'&&!e.repeat&&(!paused||studying)&&!portrait.matches){
      e.preventDefault();book.toggle();return;
    }
    if(studying){
      if(e.code==='Escape'||e.code==='KeyP'){e.preventDefault();book.close();}
      return;
    }
    if(!e.repeat&&(e.code==='Escape'||e.code==='KeyP')){
      e.preventDefault();pause(!paused);return;
    }
    if(paused||portrait.matches)return;
    if(e.code==='KeyA'){
      e.preventDefault();
      if(!e.repeat&&!game.ended){
        if(game.slot!==0)select(0);
        keys.add(e.code);
        use('auto');
      }
      return;
    }
    if(e.code in spellKeys){
      e.preventDefault();if(!e.repeat)cast(spellKeys[e.code]!);return;
    }
    if(e.code==='Space'||e.code==='Enter'){
      if(e.target instanceof HTMLButtonElement)return;
      e.preventDefault();if(!e.repeat)game.start();
    }
    if(/^Digit[1-6]$/.test(e.code))select(Number(e.code.at(-1))-1);
    if(e.code==='Home'){game.hero.yaw=0;pitch=restPitch;}
    if(e.code.startsWith('Arrow'))e.preventDefault();
    keys.add(e.code);
  },{signal});
  window.addEventListener('keyup',e=>{
    if(keys.delete(e.code)&&e.code==='KeyA'&&held==='auto'&&firePointer===-1){
      held=null;
      if(game.fire>0)once=null;
    }
  },{signal});
  window.addEventListener('wheel',e=>{
    if(!paused&&e.deltaY)select((game.slot+Math.sign(e.deltaY)+tools.length)%tools.length);
  },{signal,passive:true});
  canvas.addEventListener('contextmenu',e=>e.preventDefault(),{signal});
  canvas.addEventListener('pointerdown',e=>{
    if(paused)return;
    if(e.button===2){select(0);return;}
    if(e.button!==0||look.id!==-1)return;
    look.id=e.pointerId;look.x=e.clientX;look.y=e.clientY;
    if(e.pointerType!=='touch'){
      if(!document.pointerLockElement&&canvas.requestPointerLock){
        try{void canvas.requestPointerLock()?.catch(()=>{});}catch{/* Drag aim remains available. */}
      }
      use();
    }else canvas.setPointerCapture(e.pointerId);
  },{signal});
  document.addEventListener('mousemove',e=>{
    if(document.pointerLockElement===canvas)turn(e.movementX*.0026,e.movementY*.0026);
  },{signal});
  canvas.addEventListener('pointermove',e=>{
    if(document.pointerLockElement||e.pointerId!==look.id)return;
    const rate=e.pointerType==='touch'?3.6/innerWidth:.003;
    turn((e.clientX-look.x)*rate,(e.clientY-look.y)*rate);look.x=e.clientX;look.y=e.clientY;
  },{signal});
  document.addEventListener('pointerlockchange',()=>{
    if(!document.pointerLockElement&&!paused){held=once=null;look.id=-1;if(game.phase!=='ready')pause(true);}
  },{signal});
  let firePointer=-1;
  const fire=el('fire');
  fire.onpointerdown=e=>{
    if(e.button!==0||firePointer!==-1||paused||game.ended)return;
    firePointer=e.pointerId;
    fire.setPointerCapture(e.pointerId);
    use('auto');
  };
  fire.onclick=e=>{
    // Native keyboard activation has no preceding pointerdown.
    if(e.detail===0&&firePointer===-1){use('auto');held=null;}
  };
  function release(e:PointerEvent){
    const manual=e.pointerId===look.id&&e.pointerType!=='touch';
    if(e.pointerId===look.id)look.id=-1;
    if(e.pointerId===stick.id)resetStick();
    if(e.pointerId===firePointer||(manual&&firePointer===-1)){
      // A quick tap can precede the next tick. Never queue an auto shot through a cooldown.
      if(e.type!=='pointerup'||(once==='auto'&&game.fire>0))once=null;
      if(!keys.has('KeyA')||held!=='auto')held=null;
      firePointer=-1;
    }
  }
  fire.onlostpointercapture=release;
  window.addEventListener('pointerup',release,{signal});
  window.addEventListener('pointercancel',release,{signal});
  function joystick(e:PointerEvent){
    if(e.pointerId!==stick.id)return;
    const r=el('stick').getBoundingClientRect(),m=r.width*.38;
    const x=(e.clientX-r.left-r.width/2)/m,y=(e.clientY-r.top-r.height/2)/m;
    const len=Math.max(1,Math.hypot(x,y));
    stick.x=x/len;stick.y=y/len;
    el('stick').firstElementChild!.setAttribute('style','transform:translate('+stick.x*m+'px,'+stick.y*m+'px)');
  }
  el('stick').onpointerdown=e=>{stick.id=e.pointerId;el('stick').setPointerCapture(stick.id);joystick(e);};
  el('stick').onpointermove=joystick;
  const key=(code:string)=>Number(keys.has(code));
  function tick(){
    turn((key('KeyL')-key('KeyJ'))*.049,(key('KeyM')-key('KeyI'))*.027);
    const x=stick.x+key('ArrowRight')-key('ArrowLeft'),z=stick.y+key('ArrowDown')-key('ArrowUp');
    if((x||z)&&game.phase==='ready')game.start();
    const c=Math.cos(game.hero.yaw),s=Math.sin(game.hero.yaw);
    shoot();
    game.step(c*x+s*z,c*z-s*x);
    // A held staff can acquire the first orc of the next wave without firing into an empty lane.
    if(game.phase==='break'&&held!=='auto')held=once=null;
  }
  function renderActors(locked:Enemy|undefined){
    for(const [model,unit] of [[mage,game.hero],[ally,game.ally]] as const){
      model.root.position.set(unit.x,0,unit.z);
      // Only the caster turns to fire. Movement, manual spells and camera keep the player's aim.
      model.root.rotation.y=model===mage&&locked?Math.atan2(unit.x-locked.x,unit.z-locked.z):unit.yaw;
      model.animate(time,unit.moving,unit.attack,unit.hurt);
    }
    ally.root.visible=game.ally.hp>0;
    const used={orc:0,heavy:0};
    for(const e of game.enemies){
      const kind=e.heavy?'heavy':'orc',n=used[kind]++;
      let actor=pools[kind][n];
      if(!actor){
        actor=actors.make(kind);pools[kind].push(actor);scene.add(actor.root);
      }
      actor.root.visible=true;
      actor.root.position.set(e.x,0,e.z);
      actor.root.rotation.y=Math.PI;
      actor.animate(e.frozen?0:time+e.id*.348,!e.frozen,e.attack,e.hurt);
    }
    for(const kind of ['orc','heavy'] as const)
      for(let i=used[kind];i<pools[kind].length;i++)pools[kind][i]!.root.visible=false;
  }
  function frame(now:number){
    if(paused)return;
    const delta=Math.max(0,Math.min(.16,(now-last)*.001));
    last=now;acc+=delta*1000;time+=delta;
    while(acc>=STEP_MS){tick();acc-=STEP_MS;}
    frameCamera();hall.update(time);
    const auto=held==='auto'&&!game.ended;
    const enemy=auto?game.nearestEnemy():target();
    renderActors(auto?enemy:undefined);
    for(const cue of game.fx){
      effects.emit(cue,cue.kind==='ally'?ally.muzzle:mage.muzzle);
      ui.number(cue,camera);
      switch(cue.kind){
        case 'bolt':case 'ally':audio.play('swing');break;
        case 'ice':case 'place':case 'trigger':audio.play('counter');break;
        case 'wave':audio.play('wave');break;
        case 'hurt':case 'leak':case 'kill':audio.play('break');break;
        case 'strike':audio.play('hit');break;
      }
    }
    game.fx.length=0;
    const cell=placement();
    effects.update(game,camera,mage.muzzle,time,delta,cell);
    water.update(game,camera,mage.muzzle,time,delta);
    ui.update(game,enemy,cell,auto,camera);
    book.update();
    renderer.render(scene,camera);
    canvas.dataset.draws=String(renderer.info.render.calls);
    canvas.dataset.triangles=String(renderer.info.render.triangles);
    if(game.ended){pause(true);audio.play(game.phase==='won'?'wave':'break');}
    el('loading').hidden=true;
  }
  renderer.setAnimationLoop(frame);
  window.addEventListener('pagehide',e=>{
    if(e.persisted){pause(true);return;}
    renderer.setAnimationLoop(null);life.abort();audio.dispose();effects.dispose();water.dispose();
    actors.dispose();hall.dispose();renderer.dispose();
  },{signal});
}
try{
  if(new URLSearchParams(location.search).has('campaign')){
    import('./campaign-main.js').then(m=>m.bootCampaign()).catch(error=>{
      el('loading').textContent='Không mở được chiến dịch. Hãy kiểm tra WebGL 2 và tải lại.';
      console.error(error);
    });
  }else boot();
}catch(error){
  el('loading').textContent='Không mở được cảnh 3D. Hãy bật WebGL 2 và tải lại trang.';
  console.error(error);
}
