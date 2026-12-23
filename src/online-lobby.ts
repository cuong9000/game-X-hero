import type {WebGLRenderer} from 'three';
import type {Room} from './online.js';
import {difficulties,difficultyRules,type Difficulty} from './difficulty.js';
import {escapeText as esc} from './campaign-skill-icon.js';
import {heroIcon} from './hero-icon.js';
import {mountPodiums} from './mode-select.js';
import './online-lobby.css';

type Listing={roomCount:number,roomLimit:number,rooms:{code:string,name:string,count:number,difficulty:Difficulty}[]};
const paths={
  back:'M12 5 5 12 12 19M5 12H21',
  enter:'M3 12H16M11 7L16 12 11 17M14 3H21V21H14',
  person:'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21Q4 15 12 15T20 21',
  plus:'M5 12H19M12 5V19',
  shield:'M12 2 21 5V11Q20 18 12 22Q4 18 3 11V5ZM12 7 15 11 12 15 9 11Z',
  castle:'M3 21V4H6V7H10V4H14V7H18V4H21V21ZM9 21V16Q12 11 15 16V21',
  link:'M9 15 15 9M11 6 13 4A5 5 0 0 1 20 11L17 14M7 10 4 13A5 5 0 0 0 11 20L14 17',
  crown:'M3 6 8 10 12 4 16 10 21 6 18 17H6ZM7 20H17',
  check:'M4 12 10 18 21 6',
  swords:'M4 3 9 5 19 16 16 19 5 8ZM14 20 20 14M18 18 21 21M4 14 10 20M3 21 9 15M15 8 20 3 19 9 17 11',
  play:'M7 4 20 12 7 20Z'
};
const icon=(name:keyof typeof paths)=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
const crest='<img class="net-crest" alt="" src="/siege/emblem.svg">';
const avatars=['Hpal','Hamg','Obla','Hvwd'];
const text=(id:string)=>document.getElementById(id)!;
const action=(id:string,label:string,symbol:keyof typeof paths,gold=false)=>
  `<button id="${id}" class="net-cta${gold?' gold':''}">${icon(symbol)}${label}</button>`;

export function createHall(root:HTMLElement,renderer:WebGLRenderer,send:(msg:object)=>void,quit:()=>void,notice:(s:string)=>void){
  let podiums:ReturnType<typeof mountPodiums>|undefined;
  let seats='';
  function clear(){
    seats='';
    podiums?.dispose();podiums=undefined;
  }
  function show(view:string,title:string,content:string,back='Trở về'){
    clear();
    root.hidden=false;
    root.className='net-hall net-'+view;
    root.innerHTML=`<div class="hall-layout">
      <button id="net-back" aria-label="${back}">${icon('back')}<span>${back}</span></button>
      <header class="hall-heading">
        <div>${crest}<span>X-HERO</span></div>
        <h1><span>${esc(title)}</span></h1>
      </header>
      ${content}
    </div>`;
    text('net-back').onclick=quit;
    if(root.querySelector('[data-podium]'))podiums=mountPodiums(root,renderer);
  }
  function message(title:string){
    show('status',title,'<div class="hall-spinner" role="status" aria-label="Đang kết nối"></div>');
  }
  function entry(code?:string){
    show('entry','Chơi Online',`
      <div class="entry-party" data-podium="party"></div>
      <form id="guest" class="hall-form">
        <label class="hall-input">${icon('person')}<input aria-label="Tên người chơi" maxlength="24" placeholder="Nhập tên người chơi" required autocomplete="nickname"></label>
        ${action('enter-hall',code?'Vào phòng':'Vào sảnh','enter')}
      </form>
      <small class="entry-note">${code?'Lời mời vào phòng '+esc(code):'Phối hợp 2–4 người'}</small>`);
    text('guest').onsubmit=e=>{
      e.preventDefault();
      const input=text('guest').querySelector('input')!;
      if(!input.value.trim()){notice('Hãy nhập tên người chơi.');input.focus();return}
      send({type:'login',name:input.value.trim()});
    };
  }
  function lobby(user:string){
    show('lobby','Sảnh Online',`
      <div class="hall-player">${icon('person')}<b>${esc(user)}</b></div>
      <div class="lobby-split">
        <form id="create" class="hall-form">
          <div data-podium="party"></div>
          <label class="hall-input">${icon('shield')}<input aria-label="Tên phòng" maxlength="24" placeholder="Tên phòng (tùy chọn)" autocomplete="off"></label>
          ${action('create-room','Tạo phòng','plus',true)}
        </form>
        <section class="hall-board">
          <div class="board-title">${icon('castle')}<h2>Phòng đang chờ</h2><span id="room-count" role="status"></span></div>
          <div id="rooms"></div>
          <form id="join">
            <label class="hall-input">${icon('link')}<input aria-label="Mã phòng" maxlength="6" placeholder="Mã phòng" autocapitalize="characters" autocomplete="off" required></label>
            ${action('join-room','Tham gia','enter')}
          </form>
        </section>
      </div>`);
    text('create').onsubmit=e=>{e.preventDefault();send({type:'create',name:text('create').querySelector('input')!.value})};
    text('join').onsubmit=e=>{e.preventDefault();send({type:'join',code:text('join').querySelector('input')!.value.trim().toUpperCase()})};
  }
  function list(m:Listing){
    const rooms=text('rooms');
    if(!rooms)return;
    const full=m.roomCount>=m.roomLimit;
    text('room-count').textContent=m.roomCount+'/'+m.roomLimit+' phòng';
    const create=text('create-room') as HTMLButtonElement;
    create.disabled=full;
    create.innerHTML=full?'Đã đủ phòng':icon('plus')+'Tạo phòng';
    if(!m.rooms.length){
      rooms.innerHTML=`<div class="empty-hall">${icon('shield')}<span>${m.roomCount?'Chưa có phòng nào đang chờ.':'Hãy tạo phòng đầu tiên.'}</span></div>`;
      return;
    }
    const active=document.activeElement;
    const focused=active instanceof HTMLButtonElement?active.dataset.room:null;
    rooms.replaceChildren(...m.rooms.map(item=>{
      const btn=document.createElement('button');
      btn.dataset.room=item.code;
      btn.disabled=item.count>=4;
      btn.innerHTML=`${icon('shield')}<span><b>${esc(item.name)}</b><small>${difficultyRules(item.difficulty).name}</small></span>
        <span class="room-size">${icon('person')}${item.count}/4</span>${btn.disabled?'Đầy':icon('enter')}`;
      btn.onclick=()=>send({type:'join',code:item.code});
      if(focused===item.code)queueMicrotask(()=>btn.focus({preventScroll:true}));
      return btn;
    }));
  }
  function waiting(r:Room){
    const me=r.players[r.me]!;
    const signature=JSON.stringify([r.code,r.me,r.players.map(p=>[p.name,p.host])]);
    // Preserve the animated party, keyboard focus and typed custom level on ready updates.
    if(seats!==signature){
      show('wait',r.name,`
        <div class="hall-settings">
          <button id="copy" title="Sao chép link mời" aria-label="Sao chép link mời phòng ${r.code}"><span>Mã phòng</span><b>${r.code}</b>${icon('link')}</button>
          <label class="hall-difficulty">${icon('swords')}<span>Độ khó</span>
            <select id="diff" aria-label="Độ khó" ${me.host?'':'disabled'}>
              ${Object.entries(difficulties).map(([k,v])=>`<option value="${k}">${v.name}</option>`).join('')}
              <option value="custom">Extreme 5–999</option>
            </select>
          </label>
          <form id="level" hidden><input aria-label="Cấp Extreme" type="number" required min="5" max="999"><button>Áp dụng</button></form>
        </div>
        <div class="hall-seats">
          ${avatars.map((id,i)=>{
            const p=r.players[i];
            if(!p)return `<button class="seat empty-seat" aria-label="Sao chép link mời vào vị trí ${i+1}">
              <span class="empty-portal">${icon('plus')}</span><b>Mời bạn</b><small>Vị trí ${i+1}</small></button>`;
            return `<section class="seat${p.host?' host-seat':''}">
              <span class="seat-role">${p.host?icon('crown')+'Chủ phòng':'P'+(i+1)}${i===r.me?' · Bạn':''}</span>
              <div data-podium="${id}" ${p.host?'data-gold':''}></div>
              <b title="${esc(p.name)}">${esc(p.name)}</b>
              <small id="seat-${i}" aria-live="polite"></small>
            </section>`;
          }).join('')}
        </div>
        <footer class="hall-actions">
          ${action('ready','Sẵn sàng','check')}
          ${me.host?action('begin','Bắt đầu','play',true):''}
        </footer>
        <div class="hall-hint" role="status"></div>`, 'Rời phòng');
      seats=signature;
      async function copy(){
        const link=location.origin+location.pathname+'?room='+r.code;
        try{await navigator.clipboard.writeText(link);notice('Đã sao chép link mời')}catch{prompt('Link mời',link)}
      }
      text('copy').onclick=copy;
      root.querySelectorAll<HTMLButtonElement>('.empty-seat').forEach(b=>b.onclick=copy);
      const level=text('level'),input=level.querySelector('input')!;
      input.value='5';
      level.onsubmit=e=>{e.preventDefault();send({type:'difficulty',value:input.valueAsNumber})};
      text('ready').onclick=()=>send({type:'ready'});
      if(me.host)text('begin').onclick=()=>send({type:'start'});
    }
    const diff=text('diff') as HTMLSelectElement;
    if(diff.dataset.value!==String(r.difficulty)){
      const custom=typeof r.difficulty==='number';
      diff.dataset.value=String(r.difficulty);
      diff.value=custom?'custom':String(r.difficulty);
      text('level').hidden=!custom||!me.host;
      if(custom){
        text('level').querySelector('input')!.value=String(r.difficulty);
        if(!me.host)diff.selectedOptions[0]!.textContent=difficultyRules(r.difficulty).name;
      }
    }
    r.players.forEach((p,i)=>{
      const label=text('seat-'+i);
      label.classList.toggle('is-ready',p.ready&&p.connected);
      label.innerHTML=!p.connected?'Mất kết nối':p.ready?icon('check')+'Sẵn sàng':'Chưa sẵn sàng';
    });
    const ready=r.players.filter(p=>p.ready&&p.connected).length;
    const canStart=r.players.length>=2&&ready===r.players.length;
    text('ready').innerHTML=me.ready?'Hủy sẵn sàng':icon('check')+'Sẵn sàng';
    function updateActions(){
      const pending=me.host&&(diff.value==='custom'
        ?text('level').querySelector('input')!.valueAsNumber!==r.difficulty
        :diff.value!==r.difficulty);
      if(me.host)(text('begin') as HTMLButtonElement).disabled=pending||!canStart;
      root.querySelector('.hall-hint')!.textContent=pending?'Áp dụng độ khó trước khi bắt đầu':
        r.players.length<2?'Cần ít nhất 2 người để bắt đầu':
        canStart?(me.host?'Đội hình đã sẵn sàng':'Đang chờ chủ phòng bắt đầu'):ready+'/'+r.players.length+' người sẵn sàng';
    }
    diff.onchange=()=>{
      const level=text('level');
      level.hidden=diff.value!=='custom';
      if(level.hidden)send({type:'difficulty',value:diff.value});
      else level.querySelector('input')!.focus();
      updateActions();
    };
    text('level').oninput=updateActions;
    updateActions();
  }
  function results(r:Room){
    const result=r.result!;
    show('result',result.goal,`
      <section class="hall-board">
        <div class="board-title">${icon('swords')}<h2>Đội hình</h2><span>Hạ gục</span></div>
        ${r.players.map((p,i)=>`<div class="score-line">
          ${p.picks.map(heroIcon).join('')}<span>${esc(p.name)}${i===r.me?' · Bạn':''}</span><b>${result.kills[i]??0}</b>
        </div>`).join('')}
      </section>
      ${r.players[r.me]!.host?action('again','Về phòng chờ','back',true):'<p>Đang chờ chủ phòng</p>'}`);
    if(text('again'))text('again').onclick=()=>send({type:'again'});
  }
  return {clear,message,entry,lobby,list,waiting,results};
}
