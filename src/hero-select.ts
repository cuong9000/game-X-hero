import {amount as gold,tr} from './language.js';
import type {WebGLRenderer} from 'three';
import {Champion,names,type Id,type Pair} from './dual.js';
import {abilities,heroRows,properNames,roster} from './hero-skills.js';
import {desktopHint,escapeText,skillSummary} from './campaign-skill-icon.js';
import {heroFigure,heroIcon} from './hero-icon.js';
import {heroCourt} from './hero-court.js';
import {difficulties,difficultyRules,type Difficulty,type Preset} from './difficulty.js';
import './hero-select.css';

export function selectPair(renderer:WebGLRenderer):Promise<{pair:Pair,difficulty:Difficulty,random:boolean}>{
  let difficulty:Difficulty='normal';
  let random=false;
  const crests={
    easy:'M32 7 53 16 50 35Q46 48 32 57Q18 48 14 35L11 16Z M32 15V48 M20 28H44',
    normal:'M12 6 20 9 49 40 42 47 12 15Z M34 47 49 32 M46 45 55 54 M51 7 53 16 39 30 33 23Z M12 54 24 42 M15 32 30 47 M18 36 25 29 32 36 25 43Z',
    hard:'M16 29Q6 23 7 6L24 18Q32 14 40 18L57 6Q58 23 48 29L46 46 39 49 37 56H27L25 49 18 46Z M22 31 28 36 22 37Z M42 31 36 36 42 37Z M32 44V55'
  };
  const screen=document.createElement('main');
  screen.id='draft';
  screen.innerHTML=`
    <header>
      <a href="./" aria-label="${tr('Chọn lại độ khó','Change difficulty')}">‹ <span>${tr('Trở về','Back')}</span></a>
      <div><button id="draft-mode" aria-haspopup="dialog"></button><h1>${tr('Chọn tướng','Select Heroes')}</h1></div>
      <button id="draft-view" aria-label="${tr('Danh sách tướng','Hero roster')}" aria-pressed="false"><svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true"><path d="M0 0h7v7H0zm11 0h7v7h-7zM0 11h7v7H0zm11 0h7v7h-7z"/></svg><span>${tr('Danh sách','Roster')}</span></button>
    </header>
    <dialog id="draft-difficulty" aria-labelledby="difficulty-title">
      <small>X-Hero</small>
      <h2 id="difficulty-title">${tr('Chọn độ khó','Choose Difficulty')}</h2>
      <div class="difficulty-list">${(Object.keys(difficulties) as Preset[]).map(key=>{
        const {name,color}=difficulties[key],r=difficultyRules(key);
        return `<button data-difficulty="${key}" style="--tone:${color}" ${key==='normal'?'autofocus':''}>
          <svg viewBox="0 0 64 64" aria-hidden="true"><path d="${crests[r.extreme?'hard':r.easy?'easy':'normal']}"/></svg>
          <b>${name}</b><span>+${r.bonus} ${tr('chỉ số ·','stats ·')} ${gold(r.gold)} ${tr('vàng','gold')}</span>
          <span>${tr('Lính ','Troops ')}${r.laneSeconds}s${r.heroSeconds?tr(' · Tướng ',' · Heroes ')+r.heroSeconds+'s':tr(' · Chuẩn bị 20s',' · Prep 20s')}</span>
        </button>`;
      }).join('')}</div>
      <form id="draft-custom">
        <label for="extreme-level">${tr('Extreme tùy chỉnh','Custom Extreme')}</label>
        <input id="extreme-level" type="number" inputmode="numeric" min="5" max="999" step="1" required placeholder="5–999">
        <button type="submit">${tr('Chọn','Select')}</button>
      </form>
      <p>${tr('Từ Extreme có thêm rồng, sát thủ và sét. Cấp 5–999 giữ nhịp của Impossible 4.','Extreme and above add dragons, assassins and lightning. Levels 5–999 use the same timers as Impossible 4.')}</p>
    </dialog>
    <section id="draft-field" aria-label="${tr('Sân chọn tướng','Hero selection')}"></section>
    <section id="draft-list" aria-label="${tr('Danh sách tướng','Hero roster')}" hidden></section>
    <footer>
      <button id="draft-details" aria-haspopup="dialog" aria-controls="draft-book" aria-keyshortcuts="K"></button>
      <section id="draft-team">
        <button aria-label="${tr('Tướng chính','Main hero')}"></button>
        <button id="draft-swap" aria-label="${tr('Đảo vị trí','Swap positions')}" title="${tr('Đảo vị trí','Swap positions')}"><svg width="26" height="26" viewBox="0 0 26 26" stroke="currentColor" fill="none" stroke-width="2"><path d="M3 8H22L17 3M23 18H4L9 23"/></svg></button>
        <button aria-label="${tr('Tướng dự bị','Reserve hero')}"></button>
      </section>
      <div id="draft-action"><span role="status"></span><button disabled>${tr('Vào trận','Start Battle')}</button><button id="draft-random">${tr('Ngẫu nhiên','Random')}</button></div>
    </footer>
    <dialog id="draft-book" aria-labelledby="draft-title">
      <div><h2 id="draft-title"></h2><button aria-label="${tr('Đóng','Close')}">×</button></div>
      <div class="draft-profile"><section></section></div>
    </dialog>`;
  document.body.append(screen);
  const get=(id:string)=>screen.querySelector<HTMLElement>('#draft-'+id)!;
  const modes=get('difficulty') as HTMLDialogElement;
  const mode=get('mode');
  mode.onclick=()=>modes.showModal();
  modes.oncancel=e=>{if(!mode.textContent)e.preventDefault();};
  function chooseMode(value:Difficulty){
    difficulty=value;
    mode.textContent=tr('Độ khó · ','Difficulty · ')+difficultyRules(value).name+' ▾';
    modes.close();
    inspect(focus);update();
  }
  const custom=get('custom') as HTMLFormElement;
  custom.onsubmit=e=>{
    e.preventDefault();
    if(custom.reportValidity())chooseMode(custom.querySelector('input')!.valueAsNumber);
  };
  for(const option of modes.querySelectorAll<HTMLButtonElement>('[data-difficulty]')){
    option.onclick=()=>chooseMode(option.dataset.difficulty as Preset);
  }
  const field=get('field'),list=get('list'),view=get('view');
  const [first,swap,second]=Array.from(get('team').querySelectorAll('button')) as [HTMLButtonElement,HTMLButtonElement,HTMLButtonElement];
  const start=get('action').querySelector('button')!;
  const roll=get('random');
  const status=get('action').querySelector('span')!;
  const details=get('details'),book=get('book') as HTMLDialogElement;
  const pair:Id[]=[];
  let focus:Id='Hpal';
  function preview(){
    const name=names[focus],proper=properNames[focus];
    get('title').textContent=(proper&&!name.includes(proper)?name+' · '+proper:name)+tr(' · Kỹ năng',' · Skills');
    const profile=book.querySelector('.draft-profile')!;
    profile.querySelector('.hero-figure')?.remove();
    profile.insertAdjacentHTML('afterbegin',heroFigure(focus));
    book.querySelector('section')!.innerHTML=abilities[focus].map((skill,i)=>
      `<article data-skill="${escapeText(skill.code)}">${skillSummary(skill,i)}</article>`
    ).join('');
    book.showModal();
    profile.scrollTop=0;
    book.querySelector('section')!.scrollTop=0;
  }
  details.onclick=preview;
  book.querySelector('button')!.onclick=()=>book.close();
  const shortcut=(event:KeyboardEvent)=>{
    if(modes.open||!mode.textContent||event.code!=='KeyK'||event.repeat||event.altKey||event.metaKey||event.ctrlKey)return;
    if(book.open)book.close();else preview();
  };
  window.addEventListener('keydown',shortcut);
  function inspect(id:Id){
    focus=id;
    const {STR,AGI,INT}=new Champion(id,difficultyRules(difficulty).bonus).stats;
    const range=heroRows[id].rangeN1;
    details.title=tr('Xem kỹ năng của ','View skills for ')+names[id]+desktopHint(' · K');
    details.innerHTML=`${heroIcon(id)}<span class="draft-data"><strong>${escapeText(names[id])}</strong>
      <span class="draft-q">${desktopHint('Q · ')}${escapeText(abilities[id][0]!.name)}</span>
      <span class="draft-attrs"><span>STR <b>${STR}</b></span><span>AGI <b>${AGI}</b></span><span>INT <b>${INT}</b></span><span>${tr('Tầm ','Range ')}<b>${range}</b></span></span></span>
      <span class="draft-open"><svg viewBox="0 0 40 40" stroke="currentColor" stroke-width="2.5" fill="none" aria-hidden="true">
      <path d="M20 10Q11 4 3 8V31Q11 27 20 33Q29 27 37 31V8Q29 4 20 10V33"/></svg>${tr('Kỹ năng','Skills')}</span>`;
    for(const b of list.children)b.classList.toggle('preview',(b as HTMLElement).dataset.id===id);
  }
  function toggle(id:Id){
    random=false;
    const index=pair.indexOf(id);
    if(index>=0)pair.splice(index,1);
    else pair.splice(Math.min(1,pair.length),1,id);
    inspect(id);update();
  }
  function choices(container:HTMLElement){
    return roster.map(id=>{
      const button=document.createElement('button');
      button.dataset.id=id;
      button.setAttribute('aria-label',names[id]);
      if(container===list)button.innerHTML=heroIcon(id)+'<span>'+escapeText(names[id])+'</span>';
      button.onpointerenter=()=>{if(focus!==id)inspect(id);};
      // While moving to the skill book, crossing another model must not
      // accidentally replace the chosen hero in the preview.
      button.onpointerleave=()=>{
        const picked=pair.at(-1);
        if(!book.open&&focus===id&&picked&&picked!==id)inspect(picked);
      };
      button.onfocus=()=>{if(focus!==id)inspect(id);};
      button.onclick=()=>toggle(id);
      container.append(button);
      return button;
    });
  }
  const models=choices(field),icons=choices(list);
  const court=heroCourt(renderer,models);
  function update(){
    for(const [i,button] of [first,second].entries()){
      const id=pair[i],label=i?tr('Dự bị','Reserve'):tr('Ra trận','Active');
      button.disabled=!id;
      button.innerHTML=(id?heroIcon(id):'<i>+</i>')+'<span>'+label+'</span>';
      button.setAttribute('aria-label',id?tr('Bỏ ','Remove ')+names[id]:label);
      button.title=id?tr('Bỏ ','Remove ')+names[id]:label;
      button.onclick=id?()=>toggle(id):null;
    }
    for(const [i,id] of roster.entries()){
      for(const b of [models[i]!,icons[i]!]){
        const index=pair.indexOf(id);
        b.setAttribute('aria-pressed',String(index>=0));
        b.dataset.slot=String(index+1);
      }
    }
    const r=difficultyRules(difficulty);
    status.textContent=[tr('Chọn 2 tướng','Pick 2 heroes'),tr('Chọn thêm 1 tướng','Pick 1 more hero'),gold(random?r.randomGold:r.gold)+tr(' vàng',' gold')][pair.length]!;
    roll.hidden=pair.length!==0;
    start.hidden=!roll.hidden;
    roll.title=tr('Chọn ngẫu nhiên 2 tướng · ','Pick 2 random heroes · ')+gold(r.randomGold)+tr(' vàng',' gold');
    swap.disabled=start.disabled=pair.length!==2;
  }
  roll.onclick=()=>{
    const pool=[...roster];
    pair.length=0;
    for(let i=0;i<2;i++)pair.push(pool.splice(Math.floor(Math.random()*pool.length),1)[0]!);
    random=true;inspect(pair[0]!);update();
  };
  swap.onclick=()=>{pair.reverse();inspect(pair[0]!);update();};
  view.onclick=()=>{
    list.hidden=!list.hidden;field.hidden=!list.hidden;
    view.setAttribute('aria-pressed',String(!list.hidden));
    view.setAttribute('aria-label',list.hidden?tr('Danh sách tướng','Hero roster'):tr('Sân 3D','3D View'));
    view.querySelector('span')!.textContent=list.hidden?tr('Danh sách','Roster'):tr('Sân 3D','3D View');
    if(list.hidden)court.resize();
  };
  inspect(focus);update();
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const resize=()=>{if(list.hidden)court.resize();};
  window.addEventListener('resize',resize);
  resize();
  const frame=(now:number)=>{
    if(list.hidden&&!document.hidden)court.draw(reduced.matches?0:now/1000,focus,pair);
  };
  frame(0);
  renderer.setAnimationLoop(frame);
  document.getElementById('loading')!.hidden=true;
  modes.showModal();
  function cleanup(){
    window.removeEventListener('keydown',shortcut);
    window.removeEventListener('resize',resize);window.removeEventListener('pagehide',leave);
    renderer.setAnimationLoop(null);court.dispose();screen.remove();
  }
  function leave(e:PageTransitionEvent){
    if(!e.persisted){cleanup();renderer.dispose();}
  }
  window.addEventListener('pagehide',leave);
  return new Promise(resolve=>{
    start.onclick=()=>{
      const [a,b]=pair;
      if(!a||!b)return;
      cleanup();resolve({pair:[a,b],difficulty,random});
    };
  });
}
