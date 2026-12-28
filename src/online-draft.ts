import {tr} from './language.js';
import * as T from 'three';
import {studio} from './hero-surface.js';
import type {Room} from './online.js';
import {names,type Id} from './dual.js';
import {abilities,roster} from './hero-skills.js';
import {difficultyRules} from './difficulty.js';
import {escapeText as esc} from './campaign-skill-icon.js';
import {rosterModel} from './roster-model.js';
import './online-draft.css';

const colors=['#80ceff','#ff9888','#85f2b9','#ffda84'];

export function createOnlineDraft(root:HTMLElement,renderer:T.WebGLRenderer,send:(m:object)=>void,quit:()=>void){
  root.hidden=false;
  root.className='net-draft';
  root.innerHTML=`
    <header>
      <button id="net-back" aria-label="${tr('Rời phòng','Leave room')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 5 7 12 14 19M7 12H22"/></svg><span>${tr('Rời phòng','Leave room')}</span></button>
      <div class="draft-clock"><img src="/siege/emblem.svg" alt=""><h2></h2><strong id="timer" role="timer"></strong></div>
      <span class="draft-difficulty"></span>
    </header>
    <div id="court" role="group" aria-label="${tr('Đội hình tướng','Hero lineup')}"></div>
    <footer>
      <div id="picks"></div>
      <div id="choice" aria-live="polite"><strong></strong><small></small></div>
      <button class="net-cta gold" id="pick" disabled>${tr('Chọn tướng','Pick Hero')}</button>
    </footer>`;
  const court=root.querySelector<HTMLElement>('#court')!;
  const timer=root.querySelector<HTMLElement>('#timer')!;
  const pick=root.querySelector<HTMLButtonElement>('#pick')!;
  const title=root.querySelector('h2')!;
  const choice=root.querySelector('#choice strong')!;
  const hint=root.querySelector('#choice small')!;
  root.querySelector<HTMLButtonElement>('#net-back')!.onclick=quit;

  const canvas=renderer.domElement,alpha=renderer.getClearAlpha(),ratio=renderer.getPixelRatio();
  canvas.classList.add('mode-sky','draft-sky');
  renderer.setClearAlpha(0);
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,4000);
  const releaseStudio=studio(renderer,scene,.56);
  camera.position.z=2000;
  const key=new T.DirectionalLight(0xffe4c7,2.6),rim=new T.DirectionalLight(0x91dfff,3.2);
  key.position.set(-3,5,5);rim.position.set(3,4,-4);
  scene.add(key,rim,new T.HemisphereLight(0xfffaff,0x8e9cdb,1.65));

  const stone=new T.CylinderGeometry(.425,.46,.065,32);
  const ring=new T.RingGeometry(.365,.395,40).rotateX(-Math.PI/2);
  const slate=new T.MeshStandardMaterial({color:0x254361,metalness:.35,roughness:.6});
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let selected:Id|undefined,room:Room,deadline=0;
  const figures=roster.map(id=>{
    const button=document.createElement('button');
    button.dataset.hero=id;
    button.onclick=()=>{selected=id;inspect();paint(0)};
    court.append(button);

    const pivot=new T.Group(),model=rosterModel(id,true);
    const trim=new T.MeshBasicMaterial({color:0x67d2ff});
    const base=new T.Mesh(stone,slate),edge=new T.Mesh(ring,trim);
    edge.position.y=.035;
    const bounds=new T.Box3().setFromObject(model);
    const size=bounds.getSize(new T.Vector3());
    const scale=Math.min(.74/size.y,.88/size.x);
    model.scale.setScalar(scale);
    model.position.y=.04-bounds.min.y*scale;
    pivot.rotation.x=.22;
    pivot.add(base,edge,model);scene.add(pivot);
    return {id,button,pivot,model,trim};
  });

  function inspect(){
    for(const {button,model,trim,id} of figures){
      const active=selected===id;
      button.setAttribute('aria-pressed',String(active));
      model.material.emissive.setHex(active?0x49301a:0);
      trim.color.set(active?'#ffda71':button.style.color||'#69d4ff');
    }
    const mine=room.players[room.me]!.picks;
    pick.disabled=!selected;
    if(selected){
      choice.textContent=names[selected];
      hint.textContent=abilities[selected].slice(0,2).map(s=>s.name).join(' · ');
    }else if(mine.length===2){
      choice.textContent=mine.map(id=>names[id]).join(' + ');
      hint.textContent=room.phase==='count'?tr('Đội hình đã sẵn sàng','Team ready'):tr('Đang chờ đồng đội','Waiting for teammates');
    }else{
      choice.textContent=mine.length?tr('Chọn tướng dự bị','Pick a reserve hero'):tr('Chọn tướng chính','Pick a main hero');
      hint.textContent=mine.length?tr('Tướng chính · ','Main hero · ')+names[mine[0]!]:tr('Chọn một tướng trên bệ để xem kỹ năng','Select a hero on a pedestal to see their skills');
    }
  }
  pick.onclick=()=>{if(selected)send({type:'pick',id:selected})};

  // Fit the 27 miniatures to the actual clickable area, including phone safe insets.
  function layout(){
    const w=root.clientWidth,h=root.clientHeight,rect=court.getBoundingClientRect();
    if(!rect.width||!rect.height)return;
    renderer.setDrawingBufferSize(w,h,Math.min(devicePixelRatio,1.5,Math.sqrt(2350000/(w*h))));
    camera.left=-w/2;camera.right=w/2;camera.top=h/2;camera.bottom=-h/2;
    camera.updateProjectionMatrix();
    const options=[9,7,6,5,4];
    const cell=(n:number)=>Math.min(rect.width/n,rect.height/Math.ceil(roster.length/n));
    const cols=options.reduce((a,b)=>cell(b)>cell(a)*1.06?b:a);
    const rows=Math.ceil(roster.length/cols),side=cell(cols);
    const stepX=Math.min(rect.width/cols,side*1.14),stepY=Math.min(rect.height/rows,side*1.1);
    figures.forEach(({button,pivot},i)=>{
      const row=Math.floor(i/cols),count=Math.min(cols,roster.length-row*cols);
      const x=rect.width/2+(i%cols-(count-1)/2)*stepX;
      const y=rect.height/2+(row-(rows-1)/2)*stepY;
      Object.assign(button.style,{left:x+'px',top:y+'px',width:stepX+'px',height:stepY+'px'});
      pivot.scale.setScalar(side*.98);
      pivot.position.set(rect.left+x-w/2,h/2-rect.top-y-side*.324,0);
    });
  }
  let last=0;
  function paint(now:number){
    if(!room)return;
    const seconds=Math.max(0,Math.ceil((deadline-Date.now())/1000));
    const label=seconds+'s';
    if(timer.textContent!==label){
      timer.textContent=label;
      timer.classList.toggle('urgent',seconds<=10);
    }
    if(now&&(reduced.matches||now-last<32))return;
    if(now)last=now;
    figures.forEach(({id,model},i)=>{
      const angle=id===selected ? .34 : .15;
      model.rotation.y=reduced.matches?0:angle*Math.sin(last*.0014+i);
    });
    renderer.render(scene,camera);
  }
  function resize(){layout();paint(0)}
  const observer=new ResizeObserver(resize);
  observer.observe(court);
  window.addEventListener('resize',resize);
  layout();
  renderer.setAnimationLoop(paint);

  function update(r:Room){
    room=r;deadline=Date.now()+r.remaining;
    const mine=r.players[r.me]!;
    title.textContent=r.phase==='load'?tr('Đang tải','Loading'):r.phase==='count'?tr('Vào trận','Start Battle'):tr('Chọn 2 tướng','Pick 2 heroes');
    root.querySelector('.draft-difficulty')!.textContent=difficultyRules(r.difficulty).name;
    root.querySelector('#picks')!.innerHTML=r.players.map((p,i)=>
      `<div style="color:${colors[i]}"><b>P${i+1}</b><span>${esc(p.name)}</span><b>${p.picks.length}/2</b></div>`).join('');
    for(const {id,button} of figures){
      const owner=r.players.findIndex(p=>p.picks.includes(id));
      button.disabled=owner>=0||r.phase!=='draft'||mine.picks.length===2;
      if(button.disabled&&selected===id)selected=undefined;
      button.textContent=owner>=0?'P'+(owner+1):'';
      button.style.color=owner>=0?colors[owner]!:'';
      button.setAttribute('aria-label',names[id]+(owner>=0?' · '+r.players[owner]!.name:''));
    }
    inspect();paint(0);
    if(r.phase==='load')send({type:'loaded'});
  }
  function dispose(){
    releaseStudio();
    observer.disconnect();
    window.removeEventListener('resize',resize);
    renderer.setAnimationLoop(null);
    canvas.classList.remove('mode-sky','draft-sky');
    renderer.setClearAlpha(alpha);renderer.setPixelRatio(ratio);
    for(const {model,trim} of figures){model.geometry.dispose();model.material.dispose();trim.dispose()}
    stone.dispose();ring.dispose();slate.dispose();scene.clear();
    root.replaceChildren();root.className='';
  }
  return {update,dispose};
}
