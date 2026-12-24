import {mapTable,paths} from './map-table.js';
import './map-table.css';
import {Battle,unitName} from './battle.js';
import {fieldTools} from './field-tools.js';
import {holdToAutoSeconds} from './campaign-attack.js';
import {isMelee} from './range.js';
import {targetEffects} from './target-effects.js';
import {challenges,directions,stamp} from './campaign.js';
import {threshold} from './combat-rules.js';
import {arenaPanel} from './arena-panel.js';
import {missionPanel,route,routeIndex} from './mission-panel.js';
import {names} from './dual.js';
import {abilities,heroRows,palette,type Skill} from './hero-skills.js';
import {desktopHint,escapeText,ink,skillIcon,skillSummary,spellKeys,touchUI} from './campaign-skill-icon.js';
import {rosterWeapon,rosterModel} from './roster-model.js';
import {Group} from 'three';
import {preview} from './mission-preview.js';
import './hero-panel.css';
import {citadel} from './map-miniatures.js';
import './pause-panel.css';
import {spellArt} from './spell-art.js';
import {emblem,renderGear} from './gear-ui.js';
import {sound} from './sound.js';
import {heroIcon} from './hero-icon.js';
import {setToolArt} from './attack-art.js';
import './campaign-profile.css';
import './campaign.css';

const icons={
  shield:'M5 8 24 2 43 8V23Q40 38 24 46Q8 38 5 23Z M24 9V37M12 19H36',
  staff:'M6 43 28 21M22 16 25 6 42 3 40 20 31 23Z M17 12 36 31 M31 9 36 14',
  hammer:'M8 42 29 21M16 8 23 3 45 25 39 33 32 30 18 16Z M4 37 13 46',
  blade:'M16 28 35 7 43 5 41 13 20 32Z M10 22L26 38 M5 43 17 31 M4 39 9 44',
  totem:'M22 27V43H27V27 M8 7 40 7 37 23 24 30 11 23Z M15 14 21 17 M33 14 27 17 M21 22H27',
  axe:'M7 42 40 8 M16 6Q16 17 7 21L13 30 32 13ZM42 32Q32 32 27 41L18 35 35 16Z',
  bow:'M6 8Q40 8 40 42L6 8Z M8 40 41 7 M31 7H41V17 M9 34 5 39 9 43 14 38',
  claws:'M5 28Q13 14 32 5L13 29 M13 36Q21 22 40 13L21 37 M23 42Q30 29 44 24L31 43',
  wand:'M7 41 27 21 M31 4 34 12 42 15 34 18 31 26 28 18 20 15 28 12Z M10 9V17M6 13H14M36 32V40M32 36H40',
  glaive:'M5 6 Q40 12 42 43 Q37 24 25 25 Q19 13 5 6Z M14 33 27 20 M9 39 16 36 12 31Z',
  ring:'M24 5a19 19 0 1 1 0 38a19 19 0 1 1 0-38 M24 13a11 11 0 1 1 0 22a11 11 0 1 1 0-22 M9 9 16 16 M32 32 39 39',
  gun:'M6 12H42V22H23L17 42H7L12 22H6Z M20 30H29V22 M35 12V22 M13 7H21',
  bag:'M8 44V21Q8 12 16 12H32Q40 12 40 21V44Z M16 12Q16 -1 32 12 M9 23Q24 32 39 23 M22 26V32H26V26',
  fullscreen:'M5 18V5H18 M30 5H43V18 M43 30V43H30 M18 43H5V30',
  map:'M4 10 17 5 31 11 44 6V37L31 42 17 36 4 41Z M17 5V36M31 11V42',
  book:'M24 13Q15 6 4 8V37Q15 35 24 41Q34 35 44 37V8Q33 6 24 13V41',
  arena:'M5 4 13 6 39 33 33 39 6 12Z M33 40 41 32M37 37 44 44 M29 13 37 5 44 4 42 12 34 20M16 28 4 42 M6 33 16 43',
  swap:'M4 16H42L31 5 M44 32H6L17 43',
  pause:'M14 7V41H18V7Z M30 7V41H34V7Z'
};
const icon=(key:keyof typeof icons)=>`<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${icons[key]}"/></svg>`;
const tabs=['Bản đồ','Nhiệm vụ','Trang bị','Thử thách','Tướng','Tạm dừng'];
const commands=['M','J','B','C','K','P'];
const attackHint=`Tấn công, giữ ${holdToAutoSeconds} giây để bật tự đánh`;
const shortcuts=[[2,'bag'],[5,'pause']] as const;
const playerKey='xhero.campaign.playerName';
const defaultName='Player 1';
const money=(n:number)=>Math.round(n).toLocaleString('vi-VN');
const stat=money;
const button=(key:string,text:string,disabled=false)=>`<button class="cp-btn" data-act="${key}" ${disabled?'disabled':''}>${text}</button>`;
const bar=(key:string)=>`<div class="cp-meter ${key}"><i></i><span></span></div>`;

export function campaignUI(b:Battle,clear:()=>void){
  const g=b.game;
  const el=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
  const hud=el('hud');
  let playerName=defaultName;
  try{playerName=localStorage.getItem(playerKey)?.trim().slice(0,18)||defaultName;}catch{/* Storage may be disabled. */}
  hud.id='cp';
  hud.innerHTML=`
    <div class="cp-profile">
      <button id="cp-hero" title="Thông số tướng${desktopHint(' · K')}" data-tab="4" aria-label="Thông số tướng">
        <span id="cp-face"></span>${bar('life')}${bar('mana')}
      </button>
      <button id="cp-stats" data-tab="4" title="Thông số và kỹ năng${desktopHint(' · K')}">
        <strong id="cp-name"></strong>${bar('exp')}
        <span class="cp-values">
          <span class="cp-combat">
            <span><i id="cp-weapon"></i><span>Công<b id="cp-damage"></b></span></span>
            <span><i>${spellArt(6)}</i><span>Phòng thủ<b id="cp-defense"></b></span></span>
          </span>
          <span class="cp-attributes">
            <span>Sức mạnh<b id="cp-str"></b></span>
            <span>Nhanh nhẹn<b id="cp-agi"></b></span>
            <span>Trí tuệ<b id="cp-int"></b></span>
          </span>
        </span>
      </button>
      <div id="cp-buffs" role="group" aria-label="Hiệu ứng đang có"></div>
    </div>
    <div id="cp-party">
      <button id="cp-swap" aria-keyshortcuts="Tab">
        <span id="cp-reserve"></span><i class="cp-swap-mark">${icon('swap')}</i>
        <b class="cp-count"></b><span class="cp-lock"></span>
        ${bar('reserve-life')}${bar('reserve-mana')}
      </button>
      <section id="cp-orders" hidden></section>
    </div>
    <div id="cp-right">
      <button id="cp-kills" data-tab="1" title="Số quái đã hạ · Xem nhiệm vụ">
        <strong id="cp-player"></strong>
        <span>Hạ gục <b id="cp-total-kills"></b></span>
      </button>
      <button id="cp-castle" data-tab="0" title="Nhà chính · Bản đồ${desktopHint(' (M)')}"><b></b>${bar('wall')}</button>
      <div id="cp-tabs">${shortcuts.map(([i,key])=>`<button title="${tabs[i]}${desktopHint(' · '+commands[i])}" aria-label="${tabs[i]}" data-tab="${i}">${icon(key)}</button>${touchUI&&key==='bag'?`<button id="cp-fullscreen" type="button" title="Xoay ngang và toàn màn hình" aria-label="Xoay ngang và toàn màn hình">${icon('fullscreen')}</button>`:''}`).join('')}</div>
      <button id="cp-goal" data-tab="1" aria-label="Nhiệm vụ${desktopHint(' (J)')}">
        <span id="cp-phase"></span><span id="cp-lane"></span><span id="cp-wave"></span>
      </button>
    </div>
    ${touchUI?'<button id="cp-vitals" data-tab="4" aria-label="Máu và mana · Thông số tướng">'+bar('active-hp')+bar('active-mp')+'</button>':''}
    <div id="cp-target" hidden>
      <strong></strong>${bar('enemy-hp')}
      <button id="cp-unselect" aria-label="Bỏ chọn mục tiêu" title="Bỏ chọn mục tiêu" hidden>×</button>
      <div id="cp-target-effects" role="group" aria-label="Hiệu ứng trên mục tiêu"></div>
      <div id="cp-effect-tip" role="tooltip" hidden><b></b><span></span><small></small></div>
    </div>
    <div id="cp-msg" role="status"></div>
    <button id="cp-enter" hidden></button>
    <div id="cp-stick"><i></i></div>
    <div id="cp-wallet"></div>
    <div id="cp-controls">
      <div id="cp-spells"></div>
      <button id="cp-learn" aria-pressed="false"><span aria-hidden="true"></span><b class="cp-count"></b></button>
      <button id="cp-fire" aria-label="${attackHint}" aria-pressed="false" aria-keyshortcuts="A"></button>
    </div>
    <dialog id="cp-panel">
      <header><div><small>X-Hero &nbsp; / &nbsp; ${g.rules.name.toUpperCase()}</small><h1></h1></div><button id="cp-close" aria-label="Tiếp tục">×</button></header>
      <nav>${tabs.map((t,i)=>`<button data-tab="${i}">${t}</button>`).join('')}</nav>
      <section id="cp-body"></section><div id="cp-sound"></div>
    </dialog>`;
  const panel=el<HTMLDialogElement>('cp-panel'),body=el('cp-body'),audio=sound(el('cp-sound'));
  const fire=el('cp-fire');
  const scores=g.online?.scoreboard;
  if(g.online)playerName=g.online.name;
  if(scores){
    const board=el('cp-kills');
    board.classList.add('team-kills');
    board.innerHTML='<span class="score-title">Người chơi<b>Hạ gục</b></span>'+scores.map((p,i)=>
      `<span class="score-row" style="color:${p.color}"><small>P${i+1}</small><strong>${escapeText(p.name)}</strong>${p.me?'<em>Bạn</em>':''}<b>–</b></span>`
    ).join('');
    board.title=scores.map(p=>p.name).join(' · ')+' · Xem nhiệm vụ';
  }else el('cp-player').textContent=playerName;
  const counters=el('cp-kills').querySelectorAll('.score-row b');
  body.addEventListener('input',e=>{
    if(!(e.target instanceof HTMLInputElement)||e.target.id!=='cp-player-name')return;
    if(g.online)return;
    playerName=e.target.value.trim()||defaultName;
    el('cp-player').textContent=playerName;
    try{localStorage.setItem(playerKey,playerName);}catch{/* Retain the name for this match. */}
  });
  function attackState(held:boolean,progress:number){
    fire.classList.toggle('held',held);
    const automatic=progress===1;
    if(fire.getAttribute('aria-pressed')!==String(automatic)){
      fire.setAttribute('aria-pressed',String(automatic));
      fire.setAttribute('aria-label',automatic?'Tự đánh đang bật, bấm để tắt':attackHint);
    }
    const label=automatic?'TỰ ĐÁNH':progress>0?Math.ceil((1-progress)*holdToAutoSeconds)+'s':'';
    if(fire.dataset.hold!==label)fire.dataset.hold=label;
    if(progress>0&&progress<1)fire.style.setProperty('--hold',progress*100+'%');
    else if(fire.style.length)fire.style.removeProperty('--hold');
  }
  el('sound').removeAttribute('style');
  let current=-1,hero='',lastMessage='',until=0,previousEvent='',ended=false;
  let displayedSkills:readonly Skill[]|undefined;
  const set=(selector:string,text:string)=>{
    const node=hud.querySelector<HTMLElement>(selector)!;
    if(node.textContent!==text)node.textContent=text;
  };
  function meter(key:string,n:number,total:number,label?:string){
    const meter=hud.querySelector<HTMLElement>('.cp-meter.'+key)!;
    meter.style.setProperty('--progress',(total>0?Math.max(0,Math.min(100,n/total*100)):0)+'%');
    const compact=key==='life'||key==='mana';
    set('.'+key+' span',label??(compact?Math.round(n)+'/'+Math.round(total):money(n)+' / '+money(total)));
  }
  let table:ReturnType<typeof mapTable>|undefined;
  let mapKey='';
  function clearTable(){
    table?.dispose();table=undefined;mapKey='';
  }
  panel.addEventListener('close',()=>{if(!panel.open)clearTable()});
  function laneKey(){
    return [g.lane,g.stage,g.locked,!!g.side,g.online?.host,g.portal,
      ...g.lanes.map(l=>[l.active,l.alive,l.gates,l.towers,l.level].join('/'))].join('|');
  }
  function map(){
    const blocked=g.stage!=='lane'||!!g.side||g.locked;
    const guest=g.online?.host===false;
    const next=g.lanes.findIndex(l=>!l.active&&l.alive);
    const stop=g.lanes.reduce((last,l,i)=>i>0&&l.active?i:last,-1);
    const nodes=paths.map(({left,top},i)=>{
      const l=g.lanes[i]!,state=!l.alive?'Đã phá':l.active?'Đang sinh quân':l.gates?'Đã ngừng sinh quân':'Chưa mở cổng';
      const label='Đường '+(i+1)+' · '+state+(i===g.lane?' · Đang chọn':'');
      return `<button class="${i===g.lane?'here':''} ${l.active?'lit':''}" data-act="lane${i}"
        aria-label="${label}" title="${label}" style="left:${left}%;top:${top}%" ${l.gates&&!blocked?'':'disabled'}>${i+1}${l.alive?'':'<i>✓</i>'}</button>`;
    }).join('');
    return `<div class="mt-room"><div class="mt-board">
      <div class="cp-map" role="group" aria-label="Tám đường về thành">
        ${nodes}${directions.map((d,i)=>`<span data-direction="${i}">${d}</span>`).join('')}
      </div>
      <div class="mt-legend"><span>Vị trí của bạn</span><span>Sinh quân</span><span>Chưa mở</span></div>
    </div><div class="mt-info">
      <div class="mt-hp"><div><b>Thành chính</b><span></span></div><meter min="0" max="1" aria-label="Máu thành"></meter></div>
      <div class="mt-lane"><h2>Đường ${g.lane+1}</h2><strong>Cấp ${g.here.level}</strong></div>
      <div class="mt-stat">Necropolis <b>${g.here.alive?'Còn đứng':'Đã phá'}</b></div>
      <div class="mt-stat">Tháp hồn đã phá <b>${g.here.towers} / 3</b></div>
      <div class="mt-wave"></div>
      <div class="mt-objective"><small>MỤC TIÊU</small><div></div></div>
      <div class="mt-controls">${button('open',next<0?'Đã mở hết':'Mở đường '+(next+1),guest||next<0||blocked)}${button('stop',stop<0?'Đóng đường':'Đóng đường '+(stop+1),guest||stop<0||blocked)}</div>
      <p class="mt-hint">${blocked?'Tạm thời không thể đổi đường.':guest?'Chọn số để đổi đường. Chỉ chủ phòng được mở hoặc đóng đường.':'Chọn số để đổi đường. Đường 1 luôn mở. Đóng đường chỉ ngừng sinh quân, cổng vẫn đi được.'}</p>
      ${g.online?'<div class="mt-controls">'+button('repair','Sửa 10% · 500 vàng')+button('upgrade','+1.000 HP · 2.000 vàng')+'</div>':''}
      ${g.portal?button('cross','Đi qua cổng',g.locked):button('back','Trở lại chiến trường')}
    </div></div>`;
  }
  function drawTable(){
    mapKey=laneKey();
    const target=body.querySelector<HTMLElement>('.cp-map')!;
    try{
      table??=mapTable();
      table.paint(target,g);
    }catch(error){
      target.classList.add('mt-flat');
      console.warn('Map preview unavailable',error);
    }
    refreshMap();
  }
  function refreshMap(){
    const hp=body.querySelector<HTMLMeterElement>('.mt-hp meter')!;
    hp.value=b.castle.hp/b.castle.max;
    set('.mt-hp span',money(b.castle.hp)+' / '+money(b.castle.max));
    set('.mt-objective div',g.goal);
    const incoming=g.spawnIn!==null?g.wave-1:g.wave;
    const wave=g.field&&incoming>=0&&incoming<12;
    set('.mt-wave',wave?'Đợt '+(incoming+1)+' · '+directions[incoming%4]+' · '+stamp(g.spawnIn??g.waveIn):'');
    body.querySelectorAll('[data-direction]').forEach((n,i)=>n.classList.toggle('incoming',wave&&i===incoming%4));
    if(g.online){
      body.querySelector<HTMLButtonElement>('[data-act=repair]')!.disabled=g.gear.gold<500||b.castle.hp>=b.castle.max;
      body.querySelector<HTMLButtonElement>('[data-act=upgrade]')!.disabled=g.gear.gold<2000;
    }
  }
  let previewPanel:ReturnType<typeof missionPanel>|undefined;
  function clearPreviewPanel(){previewPanel?.dispose();previewPanel=undefined}
  panel.addEventListener('close',()=>{if(!panel.open)clearPreviewPanel()});

  function stats(){
    body.innerHTML=`<div class="mq-wrap hero-sheet">
      <div class="mq-story">
        <div class="mq-scene" data-zone="1"><span>↔ Kéo để xoay</span><div class="hs-name"></div></div>
        <div class="hs-stats"></div>
      </div>
      <div class="mq-report">
        <div class="hs-head">Kỹ năng <b></b></div>
        <div class="mq-page" tabindex="0"></div>
      </div>
    </div>`;
    const scene=body.querySelector<HTMLElement>('.mq-scene')!;
    const page=body.querySelector<HTMLElement>('.mq-page')!;
    const info=body.querySelector<HTMLElement>('.hs-stats')!;
    let art:ReturnType<typeof preview>|undefined;
    try{art=preview(scene,()=>new Group().add(rosterModel(b.hero.id)),1.55)}
    catch{scene.querySelector('span')!.remove()}
    let last='',model='',details='';
    function refresh(){
      const h=b.hero,p=b.power,row=heroRows[h.id],w=b.weapon;
      if(model!==h.id){
        model=h.id;art?.show(0);page.scrollTop=0;
        scene.querySelector('.hs-name')!.textContent=names[h.id]!;
      }
      const key=[model,h.level,h.points,...h.skills.map((s,i)=>s.code+h.rank(i))].join('/');
      if(key!==last){
        last=key;
        body.querySelector('.hs-head b')!.textContent=h.points+' điểm khả dụng';
        const top=page.scrollTop;
        page.innerHTML=h.skills.map((skill,i)=>{
          const req=h.required(i),rank=h.rank(i);
          const upgrade=i===5||!Number.isFinite(req)?'':button('learn'+i,h.level<req?'Cần cấp '+req:rank?'Nâng bậc':'Học',!h.points||h.level<req);
          return `<article data-skill="${escapeText(skill.code)}">${skillSummary(skill,i,rank)}${upgrade}</article>`;
        }).join('')+'<p>Mỗi tướng có điểm học riêng. Kỹ năng cuối mở ở cấp 20.</p>';
        page.scrollTop=top;
      }
      const values=[key,h.xp,p.str,p.agi,p.int,p.damage,p.armor,w.type,w.attack,w.acquire,g.dual.reserve.id].join('/');
      if(values===details)return;
      details=values;
      info.innerHTML=`<div class="hs-level"><b>Cấp ${h.level}/30</b> ${h.level===30?'Tối đa':'XP '+stat(h.xp)+' / '+money(threshold(h.level+1))}</div>
        <div class="hs-values">${['Sức mạnh','Nhanh nhẹn','Trí tuệ'].map((name,i)=>`<div>${name}<b>${stat([p.str,p.agi,p.int][i]!)}</b></div>`).join('')}</div>
        <div>Tấn công <b>${stat(p.damage+row.mindmg1)}–${stat(p.damage+row.maxdmg1)}</b> · Phòng thủ <b>${stat(p.armor)}</b></div>
        <div class="cp-weapon-stats">${isMelee(w)?'Cận chiến':'Đánh xa'} (${w.type[0]!.toUpperCase()+w.type.slice(1)}) · Tầm đánh ${w.attack} · Tự nhận mục tiêu ${w.acquire}</div>
        <div class="hs-spare">Dự bị · <b>${escapeText(names[g.dual.reserve.id])}</b> · Cùng cấp, máu và mana riêng</div>`;
    }
    refresh();
    return {refresh,dispose(){art?.dispose()}};
  }
  function pause(){
    const audioSlot=el('cp-sound');
    body.innerHTML=`<div class="mq-wrap rest-panel">
      <div class="mq-story">
        <div class="mq-scene" data-zone="4"><span>↔ Kéo để xoay</span></div>
        <div class="rest-summary">
          <small>${g.online?'Online · Trận đấu vẫn tiếp diễn':'Chơi đơn · Đã tạm dừng'}</small>
          <h2>Phòng thủ căn cứ</h2>
          <div>Độ khó <b>${escapeText(g.rules.name)}</b> · <time></time> · <b class="rest-score"></b> điểm</div>
        </div>
        ${button('back',g.online?'Trở lại trận':'Tiếp tục')}
      </div>
      <div class="mq-report"><div class="mq-page">
        <div class="rest-settings">
          <label>Tên người chơi <input id="cp-player-name" ${g.online?'disabled':''} maxlength="18" autocomplete="nickname" placeholder="${defaultName}" value="${escapeText(playerName)}"></label>
        </div>
        <h2>Hướng dẫn chơi</h2>
        <details open><summary>Di chuyển và góc nhìn</summary><p>${touchUI?'Chạm và kéo trong 1/4 màn hình bên trái để di chuyển. Thả tay để dừng. Kéo ở phần còn lại để xoay góc nhìn hoặc dùng hai ngón để thu phóng. Chạm ⛶ trên bản đồ nhỏ để xem toàn cảnh.':'Di chuyển bằng phím mũi tên. Kéo để xoay, cuộn chuột để thu phóng. Home đặt lại góc nhìn sau vai. Nhấn V để xem toàn cảnh.'}</p></details>
        <details><summary>Chiến đấu và chọn mục tiêu</summary><p>Giữ ${desktopHint('A hoặc ')}nút vũ khí để áp sát và đánh mục tiêu đã chọn hoặc địch gần nhất. Giữ đủ ${holdToAutoSeconds} giây để bật tự đánh. Bấm lần nữa để tắt.</p><p>Chọn kẻ địch hoặc thanh máu của chúng để xem lượng máu và đánh một lần nếu mục tiêu ở trong tầm. Kỹ năng sẽ nhắm vào mục tiêu đã chọn.${desktopHint(' Bấm × cạnh thanh máu để bỏ chọn.')} Di chuyển tướng để ngừng áp sát.</p><p>Khoảng cách tính từ mép va chạm của hai bên. Đòn cận chiến thường có tầm 90–128, tầm ngắn 225–300 và tầm trung 400–500. Vũ khí Normal luôn là cận chiến, kể cả ở tầm 250.</p></details>
        <details><summary>Đổi tướng và dùng kỹ năng</summary><p>Bấm ${desktopHint('Tab hoặc ')}nút đổi tướng để chuyển giữa ${escapeText(names[b.hero.id])} và ${escapeText(names[g.dual.reserve.id])}.${desktopHint(' Dùng Q W E R S D cho kỹ năng.')}</p><p>Quân triệu hồi tự dùng kỹ năng khi đủ mana, hết hồi chiêu và có mục tiêu phù hợp. Lệnh Giữ cho phép dùng chiêu tại chỗ.</p></details>
        <details><summary>Khởi đầu và hồi sinh</summary><p>Khởi đầu với ${money(g.startingGold)} vàng, +${g.rules.bonus} STR/AGI/INT cho mỗi tướng, ba lượt Ankh và một bình máu. Nếu hết Ankh, hồi sinh miễn phí tại thành sau 15 giây.</p></details>
        ${desktopHint('<details><summary>Phím tắt</summary><p>M · Bản đồ &nbsp; J · Nhiệm vụ &nbsp; B · Trang bị &nbsp; C · Thử thách &nbsp; K · Tướng &nbsp; P · Tạm dừng &nbsp; Esc · Đóng bảng</p></details>')}
        <details class="rest-exit"><summary>${g.online?'Rời trận':'Chơi lại'}</summary>
          <p>${g.online?'Bạn muốn rời trận đang diễn ra?':'Tiến trình trận này sẽ mất khi bạn chơi lại.'}</p>
          ${g.online?button('quit','Xác nhận rời trận'):'<a class="cp-btn" href="./">Xác nhận chơi lại</a>'}
        </details>
      </div></div>
    </div>`;
    body.querySelector('.rest-settings')!.append(audioSlot);
    const stage=body.querySelector<HTMLElement>('.mq-scene')!;
    let art:ReturnType<typeof preview>|undefined;
    try{art=preview(stage,citadel);art.show(0)}
    catch{stage.querySelector('span')?.remove()}
    function refresh(){
      set('.rest-summary time',stamp(g.time));
      set('.rest-score',money(g.score));
    }
    refresh();
    return {refresh,dispose(){panel.append(audioSlot);art?.dispose()}};
  }
  function open(i:number){
    upgrading=false;
    clear();audio.quiet();
    clearPreviewPanel();
    if(i!==0||g.ended)clearTable();
    current=i;
    set('#cp-panel h1',g.ended?g.goal:tabs[i]!);
    panel.querySelectorAll('nav button').forEach((n,k)=>n.classList.toggle('sel',i===k));
    el('cp-sound').hidden=i!==5||g.ended;
    if(g.ended){
      panel.classList.add('cp-end');
      body.innerHTML=`<h2>${g.stage==='lost'?'Nhà chính đã bị phá hủy':'Magtheridon đã ngã xuống · +750 điểm'}</h2><p>${g.stage==='survival2'?'Cổng Survival 2 đã mở. Chặng chơi này dừng tại đây.':''}</p><p>${stamp(g.time)} · ${g.kills} mạng · ${g.score} điểm</p><div class="cp-row">${g.online?button('quit','Rời trận'):'<a class="cp-btn" href="./">Chơi lại</a>'}</div>`;
    }else if(i===2)renderGear(body,g);
    else if(i===1)previewPanel=missionPanel(body,b,playerName);
    else if(i===3)previewPanel=arenaPanel(body,g);
    else if(i===4)previewPanel=stats();
    else if(i===5)previewPanel=pause();
    else body.innerHTML=map();
    body.scrollTop=0;
    if(!panel.open)panel.showModal();
    if(i===0&&!g.ended)drawTable();
  }
  function close(){
    if(g.ended)return;
    clear();panel.close();current=-1;
  }
  function swap(){if(g.online?.act('swap')??g.swap())audio.play('counter');}
  panel.oncancel=e=>{e.preventDefault();close();};
  el('cp-close').onclick=close;
  el('cp-swap').onclick=swap;
  el('cp-unselect').onclick=()=>b.selectTarget();
  el('cp-enter').onclick=()=>{
    if(g.side){
      if(g.side.id===2||g.side.id===3)open(2);else g.online?g.online.act('leave'):g.leave();
    }else if(g.portal)g.online?g.online.act('cross'):g.cross();else g.online?g.online.act('takeRune'):g.takeRune();
  };
  hud.onclick=e=>{
    const node=(e.target as Element).closest<HTMLElement>('[data-tab],[data-act]');
    if(!node||g.ended)return;
    if(node.dataset.tab!==undefined){open(+node.dataset.tab);return;}
    const key=node.dataset.act!;
    if(g.online&&['repair','upgrade','quit'].includes(key)){g.online.act(key);close();return}
    if(key.startsWith('learn')){if(g.online?.act('learn',+key.slice(5))??b.hero.learn(+key.slice(5)))audio.play('counter');previewPanel?.refresh();return;}
    if(key.startsWith('lane'))g.online?g.online.act('travel',+key.slice(4)):g.travel(+key.slice(4));
    if(key.startsWith('side'))g.online?g.online.act('challenge',+key.slice(4)):g.challenge(+key.slice(4) as 4|5|6|7);
    if(key==='cross')g.online?g.online.act('cross'):g.cross();
    if(key==='open'||key==='stop'){if(g.online){g.online.act('way',key==='open');close()}else{g.way(key==='open');open(0)}return;}
    close();
  };
  const tools=fieldTools(hud,b);
  const updateTargetEffects=targetEffects(b,el('cp-target-effects'),el('cp-effect-tip'));
  const learn=el<HTMLButtonElement>('cp-learn'),reserve=el<HTMLButtonElement>('cp-swap');
  let upgrading=false;
  learn.onclick=()=>{
    if(!b.hero.points){open(4);return;}
    upgrading=!upgrading;
  };
  const buffTray=el('cp-buffs');
  const buffNodes=new Map<string,HTMLElement>();
  const owlBuff=abilities.Hvwd.find(s=>s.code==='A02N')!;
  function updateBuffs(){
    const h=b.hero;
    const visible=new Set<string>();
    function show(source:Skill|string,seconds:number,label?:string){
      if(!(seconds>0))return;
      const key=typeof source==='string'?source:source.code;
      const name=typeof source==='string'?label!:source.name;
      if(visible.has(key))return;
      visible.add(key);
      let node=buffNodes.get(key);
      if(!node){
        node=document.createElement('span');
        node.className='cp-buff';node.dataset.buff=key;
        node.setAttribute('role','img');
        node.innerHTML=(typeof source==='string'?emblem(source):skillIcon(source))+'<b></b>';
        buffTray.append(node);buffNodes.set(key,node);
      }
      const time=Number.isFinite(seconds)?Math.ceil(seconds)+'s':'∞';
      if(node.lastElementChild!.textContent!==time){
        node.lastElementChild!.textContent=time;
        node.title=name+' · '+time;
        node.setAttribute('aria-label',node.title);
      }
    }
    for(const s of h.skills){
      const time=h.form?.code===s.code?h.form.left:h.immolation===s.code?Infinity:
        s.code==='AOwk'?h.wind:s.code==='A010'?h.frenzy:s.code==='A026'?h.regenTime:
        s.code==='A02J'||s.code==='A03K'?h.guard:
        s.code==='AUfu'||s.code==='A02Y'||s.code==='A03Q'||s.code==='A02N'||s.code==='A012'?h.shield:0;
      show(s,s===owlBuff?Math.max(time,h.innerFire):time);
    }
    show(owlBuff,h.innerFire);
    show('I00A',g.armor/10,'Giáp');
    show('pnvu',g.invulnerable/10,'Bất tử');
    show('pams',g.antiMagic/10,'Kháng phép');
    for(const [key,node] of buffNodes)if(!visible.has(key)){node.remove();buffNodes.delete(key);}
  }
  function updateParty(){
    const other=g.dual.reserve,p=b.powerFor(other);
    const hp=other.alive?Math.max(0,p.hp-other.wounds):0,mp=Math.max(0,p.mana-other.spent);
    meter('reserve-life',hp,p.hp,'');meter('reserve-mana',mp,p.mana,'');
    const points=b.hero.points,spare=other.points;
    set('#cp-learn b',points?String(points):'');
    set('#cp-swap b',spare?String(spare):'');
    set('#cp-swap .cp-lock',g.dual.lock?String(Math.ceil(g.dual.lock/10)):'');
    const hint=(upgrading?'Hủy nâng kỹ năng':points?'Nâng kỹ năng':'Thông tin kỹ năng')+' · '+points+' điểm chưa dùng';
    const swapHint='Đổi sang '+names[other.id]+desktopHint(' · Tab')+' · '+Math.ceil(hp)+'/'+Math.ceil(p.hp)+' HP · '+
      Math.ceil(mp)+'/'+Math.ceil(p.mana)+' MP · '+spare+' điểm kỹ năng';
    if(learn.title!==hint){learn.title=hint;learn.setAttribute('aria-label',hint);}
    if(reserve.title!==swapHint){reserve.title=swapHint;reserve.setAttribute('aria-label',swapHint);}
    reserve.disabled=g.locked||g.dual.lock>0;
    if(scores){
      scores.forEach(({kills},i)=>{
        const counter=counters[i]!,value=kills===null?'–':money(kills);
        if(counter.textContent!==value)counter.textContent=value;
      });
    }else set('#cp-total-kills',money(b.monstersKilled));
  }
  function selectSkill(i:number){
    const h=b.hero;
    if(hero!==h.id||displayedSkills!==h.skills)return;
    if(upgrading){
      if(g.online?.act('learn',i)??h.learn(i)){
        upgrading=false;
        audio.play('counter');
      }
      return;
    }
    if(h.rank(i))g.online?g.online.act('cast',i):b.cast(i);else open(4);
  }
  function keydown(code:string){
    if(g.ended)return;
    if(code==='Escape'&&upgrading){upgrading=false;return;}
    if(code==='Escape'){panel.open?close():open(5);return;}
    const i=commands.indexOf(code);
    if(i!==-1){current===i?close():open(i);return;}
    if(panel.open)return;
    if(/^(Digit|Numpad)[1-6]$/.test(code))tools.use(Number(code.slice(-1))-1);
    if(code==='Tab')swap();
    const index=spellKeys.indexOf(code);
    if(index>=0)selectSkill(index);
  }
  function update(){
    tools.update();
    if(panel.open&&g.online&&!g.ended)previewPanel?.refresh();
    if(current===0&&panel.open&&g.online&&!g.ended){
      if(mapKey!==laneKey()){body.innerHTML=map();drawTable()}
      else refreshMap();
    }
    const h=b.hero,p=b.power;
    // Rifleman's weapon upgrade replaces his spell list without a hero swap.
    if(hero!==h.id||displayedSkills!==h.skills){
      upgrading=false;
      hero=h.id;
      displayedSkills=h.skills;
      const weaponArt=icon(rosterWeapon(h.id));
      hud.dataset.hero=hero;
      hud.style.setProperty('--hero-tint',ink(palette[h.id]));
      el('cp-fire').innerHTML=weaponArt+desktopHint('<kbd>A</kbd>');
      el('cp-face').innerHTML=heroIcon(h.id);
      el('cp-reserve').innerHTML=heroIcon(g.dual.reserve.id);
      set('#cp-name',names[h.id]);
      const weapon=el('cp-weapon');
      weapon.classList.remove('tool-art');
      weapon.removeAttribute('style');
      weapon.innerHTML=h.id==='Hamg'?'':weaponArt;
      if(h.id==='Hamg')setToolArt(weapon,0);
      el('cp-spells').innerHTML=h.skills.map((skill,i)=>{
        const name=escapeText(skill.name);
        return `<button data-skill="${escapeText(skill.code)}" title="${name}" aria-label="${name}" aria-keyshortcuts="${spellKeys[i]}">${skillIcon(skill)}${desktopHint('<kbd>'+spellKeys[i]+'</kbd>')}<b></b><i></i></button>`;
      }).join('');
      el('cp-spells').querySelectorAll('button').forEach((btn,i)=>btn.onclick=()=>selectSkill(i));
    }
    const row=heroRows[h.id];
    const factor=h.frenzy?3:1;
    const damage=(n:number)=>n>=1000?String(Math.round(n)):stat(n);
    set('#cp-damage',damage((p.damage+row.mindmg1)*factor)+'–'+damage((p.damage+row.maxdmg1)*factor));
    el('cp-damage').classList.toggle('wide',el('cp-damage').textContent!.length>9);
    set('#cp-defense',stat(p.armor));
    set('#cp-str',stat(p.str));set('#cp-agi',stat(p.agi));set('#cp-int',stat(p.int));
    updateParty();
    meter('life',b.hp,p.hp);meter('mana',b.mp,p.mana);
    if(touchUI){
      meter('active-hp',b.hp,p.hp,'HP  '+Math.round(b.hp)+' / '+Math.round(p.hp));
      meter('active-mp',b.mp,p.mana,'MP  '+Math.round(b.mp)+' / '+Math.round(p.mana));
    }
    if(!h.points)upgrading=false;
    learn.setAttribute('aria-pressed',String(upgrading));
    el('cp-spells').classList.toggle('upgrading',upgrading);
    const xp=threshold(h.level);
    const cap=h.level===30,earned=h.xp-xp,needed=threshold(h.level+1)-xp;
    meter('exp',cap?1:earned,cap?1:needed,'Cấp '+h.level+' · '+(cap?'Tối đa':stat(earned)+' / '+money(needed)+' XP'));
    meter('wall',b.castle.hp,b.castle.max);
    el('cp-castle').querySelector('.wall')!.classList.toggle('critical',b.castle.hp<=b.castle.max*.3);
    set('#cp-castle b','Thành  ·  '+stamp(Math.floor(g.time/10)*10));
    set('#field-stage',g.side?challenges[g.side.id]:route[routeIndex[g.stage]]??g.goal);
    const goal=g.goal;
    if(el('cp-goal').title!==goal)el('cp-goal').title=goal;
    set('#cp-phase',/\d+:\d{2}$/.test(goal)?goal:'');
    set('#cp-lane',g.stage==='lane'?'Lính · '+stamp(g.laneIn):'');
    const wave=g.spawnIn!==null?'Đợt '+g.wave+' · '+directions[(g.wave-1)%4]+' · '+stamp(g.spawnIn):
      g.waveIn?'Đợt '+(g.wave+1)+' · '+directions[g.wave%4]+' · '+stamp(g.waveIn):'Đợt đặc biệt · '+g.wave+'/12';
    set('#cp-wave',wave);
    set('#cp-wallet','◆  '+money(g.gear.gold)+'   ·   '+g.gear.slots.filter(Boolean).length+'/6');
    updateBuffs();
    el('cp-spells').querySelectorAll('button').forEach((btn,i)=>{
      const skill=h.skills[i]!,cd=h.cooldowns.get(skill.code)??0;
      const casting=b.casts.some(c=>c.caster===h.id&&c.skill===skill);
      const readyAgain=btn.dataset.cooling==='yes'&&cd<=0;
      btn.dataset.cooling=cd>0?'yes':'no';
      btn.classList.toggle('channeling',b.areas.some(p=>p.skill===skill&&p.left>0)||h.immolation===skill.code||h.form?.code===skill.code);
      if(casting||readyAgain){
        const glow=casting?'#ffcc50':'#5dffcb';
        btn.animate([{boxShadow:'0 0 0 3px '+glow+',0 0 25px '+glow,filter:'brightness(2)'},{boxShadow:'0 0 0 10px transparent',filter:'brightness(1)'}],
          {duration:casting?480:800,easing:'ease-out'});
      }
      const locked=h.level<skill.reqLevel;
      const ready=i<5&&h.points>0&&h.level>=h.required(i);
      btn.classList.toggle('dim',!h.rank(i)||cd>0);
      btn.classList.toggle('cp-learn',ready);
      const dots='●'.repeat(h.rank(i))+'○'.repeat(skill.levels-h.rank(i));
      if(btn.querySelector('i')!.textContent!==dots)btn.querySelector('i')!.textContent=dots;
      const rank=h.rank(i),req=i===5?skill.reqLevel:h.required(i);
      const status=ready?'+':rank>=skill.levels?'MAX':'C'+req;
      const val=upgrading?status:locked?'C'+skill.reqLevel:!rank?'+':cd>0?String(Math.ceil(cd)):skill.passive?'∞':'';
      btn.classList.toggle('learned',rank>0);
      btn.disabled=upgrading&&!ready;
      const label=skill.name+' · '+(rank?'Bậc '+rank+'/'+skill.levels:'Chưa học')+(upgrading?' · '+(ready?'Nâng cấp':status):'');
      if(btn.title!==label){btn.title=label;btn.setAttribute('aria-label',label);}
      const node=btn.querySelector('b')!;
      if(node.textContent!==val)node.textContent=val;
    });
    const target=b.displayTarget();
    el('cp-target').hidden=!target;
    el('cp-unselect').hidden=!b.selectedTarget;
    updateTargetEffects(target);
    if(target){
      set('#cp-target strong',unitName[target.code]??target.code);
      const health=target.code==='Nmag'?money(Math.ceil(target.hp))+' / '+money(target.max)+' · Ankh ×'+target.charges:undefined;
      meter('enemy-hp',target.hp,target.max,health);
    }
    const action=g.side?(g.side.won&&(g.side.id===2||g.side.id===3)?'Nhặt đồ':g.side.id>=4&&g.side.id<=7?'Rời đấu trường':''):
      g.portal?'Đi qua cổng':g.rune&&g.room==='lane'?'Nhặt rune giáp':'';
    el('cp-enter').hidden=!action||g.locked;set('#cp-enter',action);
    if(g.message!==lastMessage){
      lastMessage=g.message;until=performance.now()+2800;
      if(g.log[0]!==previousEvent){previousEvent=g.log[0]!;audio.play('wave');}
    }
    const message=performance.now()<until&&!/\d\d:\d\d/.test(lastMessage)?lastMessage:'';
    set('#cp-msg',g.dual.revive?'Hồi sinh · '+stamp(g.dual.revive):message);
    if(!g.online&&g.ended&&!ended){ended=true;open(5);}
  }
  return {audio,keydown,attackState,update,open,get paused(){return panel.open;}};
}
