import * as T from 'three';
import {studio} from './hero-surface.js';
import {rosterActor} from './roster-model.js';
import './mode-select.css';
import {bindLabels,languageButton} from './language.js';

const menu=`
  <div class="mode-title">
    <img alt="" src="/siege/emblem.svg">
    <h1>X-HERO</h1><div>THỦ THÀNH 3D</div>
  </div>
  <div class="mode-choices">
    <button class="mode-choice" id="solo">
      <span class="mode-stage" data-podium="Hpal" data-gold></span>
      <strong><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 21 5V11Q20 18 12 22Q4 18 3 11V5Z M12 7V16 M9 10H15"/></svg>Chơi 1 người</strong>
      <small>Chiến dịch cá nhân</small>
    </button>
    <button class="mode-choice" id="online">
      <span class="mode-stage" data-podium="party"></span>
      <strong><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="4"/><path d="M2 21V19Q2 14 9 14T16 19V21M16 4Q23 8 16 12M18 15Q22 16 22 21"/></svg>Chơi Online</strong>
      <small>Phối hợp 2–4 người</small>
    </button>
  </div>
  <div class="mode-tools">
    <button id="mode-audio" class="mode-tool" title="Âm thanh sảnh" aria-label="Âm thanh sảnh" aria-pressed="false">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9H7L13 4V20L7 15H3Z"/><path class="off" d="M17 10L22 15M17 15L22 10"/><path class="on" d="M16 8Q20 12 16 16M19 5Q26 12 19 19"/></svg>
    </button>
    <button id="mode-motion" class="mode-tool" title="Chuyển động trong sảnh" aria-label="Chuyển động trong sảnh">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path class="on" d="M8 5V19M16 5V19" stroke-width="4"/><path class="off" d="M7 4 20 12 7 20Z" fill="currentColor"/></svg>
    </button>
  </div>`;

// A single illuminated dial per pedestal, shared by all its engraved marks.
function dial(color:string){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=1024;
  const pen=canvas.getContext('2d')!;
  pen.translate(512,512);
  const pool=pen.createRadialGradient(0,0,0,0,0,467);
  pool.addColorStop(0,color+'bb');pool.addColorStop(.7,color+'29');pool.addColorStop(1,color+'00');
  pen.fillStyle=pool;pen.fillRect(-512,-512,1024,1024);
  pen.strokeStyle=color;
  pen.shadowColor=color;pen.shadowBlur=9;
  for(const radius of [363,455,474,500]){
    pen.beginPath();pen.arc(0,0,radius,0,2*Math.PI);pen.lineWidth=radius===455?8:4;pen.stroke();
  }
  pen.lineWidth=7;
  for(let i=0;i<48;i++){
    pen.rotate(Math.PI/24);
    const mark=i%6===0?'M0 376 20 408 0 441 -20 408Z M0 393V423':
      i%3===0?'M-11 394 0 425 11 394 M0 397V380':'M0 395V419';
    pen.stroke(new Path2D(mark));
  }
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  return map;
}

function halo(){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=128;
  const pen=canvas.getContext('2d')!;
  const glow=pen.createRadialGradient(64,64,0,64,64,64);
  glow.addColorStop(0,'white');glow.addColorStop(.48,'#ffffff60');glow.addColorStop(1,'#ffffff00');
  pen.fillStyle=glow;pen.fillRect(0,0,128,128);
  return new T.CanvasTexture(canvas);
}

function pedestal(team:boolean,soft:T.Texture,model:string){
  const node=new T.Group();
  const glow=team?0x54eaff:0xffb03a;
  const brass=new T.MeshStandardMaterial({color:team?0x94c9e5:0xe59c42,metalness:.46,roughness:.32});
  const slate=new T.MeshStandardMaterial({color:0x28314a,metalness:.28,roughness:.56});
  const band=new T.MeshBasicMaterial({color:glow});
  function layer(y:number,top:number,bottom:number,height:number,mat:T.Material){
    const mesh=new T.Mesh(new T.CylinderGeometry(top,bottom,height,64),mat);
    mesh.position.y=y;node.add(mesh);
  }
  layer(-.42,2.25,2.07,.14,slate);
  layer(-.34,2.36,2.28,.05,brass);
  layer(-.25,2.4,2.36,.14,slate);
  layer(-.17,2.4,2.4,.042,band);
  layer(-.1,2.32,2.41,.11,slate);
  layer(-.04,2.35,2.35,.06,brass);
  layer(-.008,2.3,2.32,.03,slate);
  const map=dial(team?'#79faff':'#ffcb65');
  const ring=new T.Mesh(new T.CircleGeometry(2.31,80).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
  ring.position.y=.012;node.add(ring);

  const aura=new T.Sprite(new T.SpriteMaterial({
    map:soft,color:team?0x0aa9ff:0xff922a,opacity:.62,transparent:true,depthWrite:false
  }));
  aura.scale.set(6.5,5.6,1);aura.position.set(0,.9,-1.8);node.add(aura);
  const particles=new T.BufferGeometry();
  const sparks=new T.Points(particles,new T.PointsMaterial({
    map:soft,color:team?0x90faff:0xffc449,transparent:true,depthWrite:false,sizeAttenuation:false
  }));
  const pos=new T.Float32BufferAttribute(new Float32Array(64*3),3);
  particles.setAttribute('position',pos);
  sparks.frustumCulled=false;
  node.add(sparks);
  const actors:ReturnType<typeof rosterActor>[]=[];
  function hero(id:string,x:number,z:number,scale:number,yaw:number){
    const actor=rosterActor(id);
    actor.node.scale.setScalar(scale);
    node.add(actor.node);
    actors.push(actor);
    const pose={x,z,yaw:yaw-Math.PI,hp:1,moving:false,hurt:0,attack:0};
    return (time:number)=>actor.pose(pose,time,id);
  }
  const poses=model==='party'?[
    hero('Obla',-1.3,-.35,1.1,.32),hero('Hvwd',1.3,-.35,1.1,-.32),
    hero('Hamg',0,.56,1.34,-.06)
  ]:[hero(model,0,0,model==='Hamg'?1.35:1.62,.06)];
  function animate(time:number){
    poses.forEach((pose,i)=>pose(time+i*1.7));
    ring.rotation.y=time*(team?-.064:.064);
    for(let i=0;i<pos.count;i++){
      const angle=i*2.4+time*.12;
      const y=(i*.79+time*(.17+i%5*.045))%3.15;
      const r=2.3-.14*y;
      pos.setXYZ(i,r*Math.cos(angle),y,r*Math.sin(angle)-1);
    }
    pos.needsUpdate=true;
  }
  function dispose(){
    actors.forEach(actor=>actor.dispose());
    node.traverse(m=>{if(m instanceof T.Mesh)m.geometry.dispose()});
    for(const resource of [map,ring.material,brass,slate,band,aura.material,particles,sparks.material])resource.dispose();
  }
  return {node,animate,dispose,sparks};
}

export function mountModeSelect(root:HTMLElement,renderer:T.WebGLRenderer){
  root.className='mode-select';
  root.innerHTML=menu;
  root.querySelector('.mode-tools')!.prepend(languageButton());
  const releaseLabels=bindLabels(root,{
    'THỦ THÀNH 3D':'3D CASTLE DEFENSE',
    'Chơi 1 người':'Single Player','Chiến dịch cá nhân':'Solo campaign',
    'Chơi Online':'Play Online','Phối hợp 2–4 người':'2–4 player co-op',
    'Âm thanh sảnh':'Lobby sound','Chuyển động trong sảnh':'Lobby animation'
  });
  const audio=root.querySelector<HTMLButtonElement>('#mode-audio')!;
  const motion=root.querySelector<HTMLButtonElement>('#mode-motion')!;
  let context:AudioContext|undefined;
  function chime(){
    if(!context||audio.ariaPressed!=='true')return;
    const tone=context.createOscillator(),volume=context.createGain(),now=context.currentTime;
    tone.frequency.value=660;
    tone.frequency.setValueAtTime(880,now+.075);
    volume.gain.setValueAtTime(.045,now);
    volume.gain.exponentialRampToValueAtTime(.0001,now+.36);
    tone.connect(volume).connect(context.destination);
    tone.start(now);tone.stop(now+.36);
  }
  audio.disabled=!window.AudioContext;
  audio.onclick=()=>{
    try{context??=new AudioContext()}catch{audio.disabled=true;return}
    audio.ariaPressed=String(audio.ariaPressed!=='true');
    chime();
  };
  const podiums=mountPodiums(root,renderer);
  motion.ariaPressed=String(moving);
  motion.onclick=()=>{
    moving=!moving;
    motion.ariaPressed=String(moving);
    podiums.setMotion();chime();
  };
  for(const button of root.querySelectorAll<HTMLButtonElement>('.mode-choice')){
    button.onpointerenter=chime;
    button.onfocus=()=>{if(button.matches(':focus-visible'))chime()};
  }
  return ()=>{releaseLabels();podiums.dispose();void context?.close()};
}

let moving=!matchMedia('(prefers-reduced-motion: reduce)').matches;

// The entrance, lobby and team all share the same renderer and presentation.
export function mountPodiums(root:HTMLElement,renderer:T.WebGLRenderer){
  const canvas=renderer.domElement;
  const previousAlpha=renderer.getClearAlpha(),previousRatio=renderer.getPixelRatio();
  canvas.classList.add('mode-sky');
  renderer.setClearAlpha(0);
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,4000);
  const releaseStudio=studio(renderer,scene,.56);
  camera.position.z=2000;
  const key=new T.DirectionalLight(0xffe3bd,2.55),rim=new T.DirectionalLight(0x91dfff,3.1);
  key.position.set(-3,5,5);rim.position.set(3,4,-4);
  scene.add(key,rim,new T.HemisphereLight(0xfffaff,0x8e9cdb,1.65));
  const soft=halo();
  const stages=Array.from(root.querySelectorAll<HTMLElement>('[data-podium]'),slot=>{
    const button=slot.closest('button');
    const model=slot.dataset.podium!;
    const stage=pedestal(!slot.hasAttribute('data-gold'),soft,model);
    const pivot=new T.Group();
    scene.add(pivot);pivot.add(stage.node);pivot.rotation.x=.24;
    return {...stage,button,slot,pivot};
  });
  let time=0,last=0,turn=0;
  const hover=matchMedia('(hover:hover)');
  root.onpointermove=e=>{if(hover.matches)turn=(e.clientX/innerWidth-.5)*.18};
  root.onpointerleave=()=>{turn=0};
  function draw(now:number){
    if(now&&now-last<31)return;
    if(now){time+=Math.min(.07,(now-last)/1000);last=now}
    for(const s of stages){
      const active=s.button?.matches(':focus-visible')||hover.matches&&s.button?.matches(':hover');
      if(moving){
        s.node.position.y+=((active ? .105 : 0)-s.node.position.y)*.2;
        s.node.rotation.y+=(turn+.045*Math.sin(time*.8)-s.node.rotation.y)*.13;
      }
      s.animate(time);
    }
    renderer.render(scene,camera);
  }
  function setMotion(){renderer.setAnimationLoop(moving?draw:null)}

  // Keep the 3D centres in CSS pixels, including the safe insets after rotation.
  let lastWidth=0,lastHeight=0;
  function layout(){
    const w=root.clientWidth,h=root.clientHeight;
    if(!w||!h)return;
    const ratio=Math.min(devicePixelRatio,1.75,Math.sqrt(2350000/(w*h)));
    if(w!==lastWidth||h!==lastHeight||ratio!==renderer.getPixelRatio()){
      renderer.setDrawingBufferSize(w,h,ratio);
      lastWidth=w;lastHeight=h;
    }
    camera.left=-w/2;camera.right=w/2;camera.top=h/2;camera.bottom=-h/2;
    camera.updateProjectionMatrix();
    for(const {slot,pivot,sparks} of stages){
      const rect=slot.getBoundingClientRect();
      const scale=Math.min(rect.width/5.2,rect.height/4.68);
      sparks.material.size=Math.max(2.5,scale*.068);
      pivot.scale.setScalar(scale);
      pivot.position.set(rect.left+rect.width/2-w/2,h/2-rect.top-rect.height/2-scale*1.12,0);
    }
    draw(0);
  }
  const observer=new ResizeObserver(layout);
  for(const {slot} of stages)observer.observe(slot);
  // A wrapped difficulty form can move the pedestals without resizing them.
  root.querySelectorAll('.hall-heading,.hall-settings,.hall-hint').forEach(el=>observer.observe(el));
  window.addEventListener('resize',layout);
  root.addEventListener('scroll',layout);
  layout();setMotion();
  function dispose(){
    releaseStudio();
    observer.disconnect();
    root.onpointermove=root.onpointerleave=null;
    window.removeEventListener('resize',layout);
    root.removeEventListener('scroll',layout);
    renderer.setAnimationLoop(null);
    soft.dispose();
    stages.forEach(stage=>stage.dispose());
    canvas.classList.remove('mode-sky');
    renderer.setClearAlpha(previousAlpha);
    renderer.setPixelRatio(previousRatio);
  }
  return {dispose,setMotion};
}
