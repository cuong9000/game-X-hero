import {Battle,unitName} from './battle.js';
import {holdToAutoMs} from './campaign-attack.js';
import {inReach,isMelee,within} from './range.js';
import {challenges,directions,marks,rewards,stamp,startingGold} from './campaign.js';
import {threshold} from './combat-rules.js';
import {source} from './campaign-source.js';
import {names,spellbook} from './dual.js';
import {spellArt} from './spell-art.js';
import {renderGear} from './gear-ui.js';
import {sound} from './sound.js';
import {portrait} from './campaign-portrait.js';
import {setToolArt} from './attack-art.js';
import './campaign-profile.css';
import './campaign.css';

const icons={
  shield:'M5 8 24 2 43 8V23Q40 38 24 46Q8 38 5 23Z M24 9V37M12 19H36',
  staff:'M6 43 28 21M22 16 25 6 42 3 40 20 31 23Z M17 12 36 31 M31 9 36 14',
  hammer:'M8 42 29 21M16 8 23 3 45 25 39 33 32 30 18 16Z M4 37 13 46',
  bag:'M8 44V21Q8 12 16 12H32Q40 12 40 21V44Z M16 12Q16 -1 32 12 M9 23Q24 32 39 23 M22 26V32H26V26',
  map:'M4 10 17 5 31 11 44 6V37L31 42 17 36 4 41Z M17 5V36M31 11V42',
  book:'M24 13Q15 6 4 8V37Q15 35 24 41Q34 35 44 37V8Q33 6 24 13V41',
  arena:'M5 4 13 6 39 33 33 39 6 12Z M33 40 41 32M37 37 44 44 M29 13 37 5 44 4 42 12 34 20M16 28 4 42 M6 33 16 43',
  swap:'M4 16H42L31 5 M44 32H6L17 43',
  pause:'M14 7V41H18V7Z M30 7V41H34V7Z'
};
const icon=(key:keyof typeof icons)=>`<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${icons[key]}"/></svg>`;
const tabs=['Bản đồ','Nhiệm vụ','Trang bị','Thử thách','Tướng','Tạm dừng'];
const commands=['M','J','B','C','K','P'];
const spellKeys=['Q','W','E','R','S','D'];
const tabsIcon=['map','book','bag','arena','shield','pause'] as const;
const money=(n:number)=>n.toLocaleString('vi-VN');
const stat=(n:number)=>n.toLocaleString('vi-VN',{maximumFractionDigits:1});
const button=(key:string,text:string,disabled=false)=>`<button class="cp-btn" data-act="${key}" ${disabled?'disabled':''}>${text}</button>`;
const bar=(key:string)=>`<div class="cp-meter ${key}"><i></i><span></span></div>`;
const route=['Necropolis','Survival 1','Đợt cuối','Boss 1','Survival 2'];

export function campaignUI(b:Battle,clear:()=>void){
  const g=b.game;
  const el=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
  const hud=el('hud');
  hud.id='cp';
  hud.innerHTML=`
    <div class="cp-profile">
      <button id="cp-hero" title="Thông số tướng · K" data-tab="4" aria-label="Thông số tướng">
        <span id="cp-face"></span>${bar('life')}${bar('mana')}
      </button>
      <button id="cp-stats" data-tab="4" title="Thông số và kỹ năng · K">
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
      <div class="cp-profile-actions">
        <button id="cp-swap" title="Đổi tướng · Tab">${icon('swap')}<b></b></button>
        <button id="cp-learn" data-tab="4"></button>
      </div>
      <div id="cp-buffs"></div>
    </div>
    <button id="cp-goal" data-tab="1"><small></small><strong></strong><span></span></button>
    <button id="cp-castle" data-tab="0"><b></b>${bar('wall')}<span></span></button>
    <div id="cp-tabs">${tabs.map((label,i)=>`<button title="${label} · ${commands[i]}" data-tab="${i}">${icon(tabsIcon[i]!)}<span>${label}</span></button>`).join('')}</div>
    <div id="cp-target" hidden><div class="cp-target-name"><strong></strong><span id="cp-range"></span></div>${bar('enemy-hp')}</div><div id="cp-msg" role="status"></div>
    <button id="cp-enter" hidden></button>
    <div id="cp-stick"><i></i></div>
    <div id="cp-wallet"></div>
    <div id="cp-controls">
      <div id="cp-spells"></div>
      <button id="cp-fire" aria-label="Tấn công, giữ 3 giây để bật tự đánh" aria-pressed="false" aria-keyshortcuts="A"></button>
    </div>
    <dialog id="cp-panel">
      <header><div><small>X-HERO &nbsp; / &nbsp; NORMAL &nbsp; · &nbsp; HERO KÉP</small><h1></h1></div><button id="cp-close" aria-label="Tiếp tục">×</button></header>
      <nav>${tabs.map((t,i)=>`<button data-tab="${i}">${t}</button>`).join('')}</nav>
      <section id="cp-body"></section><div id="cp-sound"></div>
    </dialog>`;
  const panel=el<HTMLDialogElement>('cp-panel'),body=el('cp-body'),audio=sound(el('cp-sound'));
  const fire=el('cp-fire');
  function attackState(held:boolean,progress:number){
    fire.classList.toggle('held',held);
    const automatic=progress===1;
    if(fire.getAttribute('aria-pressed')!==String(automatic)){
      fire.setAttribute('aria-pressed',String(automatic));
      fire.setAttribute('aria-label',automatic?'Tự đánh đang bật, bấm để tắt':'Tấn công, giữ 3 giây để bật tự đánh');
    }
    const label=automatic?'TỰ ĐÁNH':progress>0?Math.ceil((1-progress)*holdToAutoMs/1000)+'s':'';
    if(fire.dataset.hold!==label)fire.dataset.hold=label;
    if(progress>0&&progress<1)fire.style.setProperty('--hold',progress*100+'%');
    else if(fire.style.length)fire.style.removeProperty('--hold');
  }
  el('sound').removeAttribute('style');
  let current=-1,hero='',lastMessage='',until=0,previousEvent='',ended=false;
  const set=(selector:string,text:string)=>{
    const node=hud.querySelector<HTMLElement>(selector)!;
    if(node.textContent!==text)node.textContent=text;
  };
  function meter(key:string,n:number,total:number,label?:string){
    const meter=hud.querySelector<HTMLElement>('.cp-meter.'+key)!;
    meter.style.setProperty('--progress',Math.max(0,n/total*100)+'%');
    set('.'+key+' span',label??money(Math.ceil(n))+' / '+money(Math.ceil(total)));
  }
  function map(){
    const [cx,cy]=source.castle;
    const nodes=source.centers.map(([x,y],i)=>({x:150+(x-cx)/31,y:145-(y-cy)/31,l:g.lanes[i]!,i}));
    const incoming=g.spawnIn!==null?g.wave-1:g.wave;
    return `<div class="cp-columns"><div class="cp-map">
      <svg viewBox="0 0 300 290" aria-label="Tám đường về thành">
        <circle cx="150" cy="145" r="99" fill="none" stroke="#645e4b" stroke-dasharray="2 9"/>
        <circle cx="150" cy="145" r="71" fill="#152425" stroke="#675539"/>
        ${nodes.map(({x,y,l})=>`<path d="M150 145 L${x} ${y}" stroke="${l.active?'#ec8a49':'#625e50'}" stroke-width="${l.active?5:2}"/>`).join('')}
        <path d="M150 105 188 145 150 185 112 145Z" fill="#132a31" stroke="#c29b60" stroke-width="2"/>
        ${source.entrances.map(([x,y],i)=>`<text x="${150+(x-cx)/20}" y="${149-(y-cy)/20}" text-anchor="middle" font-size="12" font-weight="bold" fill="${g.field&&incoming<12&&i===incoming%4?'#ffb059':'#a2b2b7'}">${directions[i]}</text>`).join('')}
        <path d="M133 160V131H140V139H146V131H154V139H160V131H167V160H155V149H145V160Z" fill="#efd699"/>
      </svg>
      ${nodes.map(({x,y,l,i})=>`<button class="${g.lane===i?'here':''} ${l.active?'lit':''}" data-act="lane${i}" style="left:${x/3}%;top:${y/2.9}%" ${l.gates&&g.stage==='lane'&&!g.side&&!g.locked?'':'disabled'}>${l.alive?i+1:'✓'}</button>`).join('')}
    </div><div>
      <h2>Đường ${g.lane+1} · Cấp ${g.here.level}</h2>
      <p>${g.here.alive?'Necropolis còn đứng':'Đã phá Necropolis'} · Tháp hồn ${g.here.towers}/3</p>
      <p>Đường màu cam đang sinh quân. Chọn số để đổi đường. Phá nhà chính địch trên mọi đường đang mở để vào Survival 1.</p>
      <div class="cp-row">${button('open','Mở đường',!g.lanes.some(l=>!l.active&&l.alive)||!!g.side||g.stage!=='lane')}${button('stop','Đóng đường',!g.lanes.slice(4).some(l=>l.active)||!!g.side||g.stage!=='lane')}</div>
      <p>Chỉ đóng được đường 5–8. Cổng đã mở vẫn cho qua.</p>
      <h2>${g.goal}</h2>
      ${g.portal?button('cross','Đi qua cổng',g.locked):button('back','Trở lại chiến trường')}
    </div></div>`;
  }
  function missions(){
    const pos=({lane:0,open:1,survival:1,wait:2,final:2,boss:3,survival2:4,lost:-1})[g.stage];
    return `<div class="cp-route">${route.map((v,i)=>`<b class="${i===pos?'now':i<pos?'done':''}">${i<pos?'✓ ':''}${v}</b>`).join('')}</div>
      <h2>${g.goal}</h2>
      <p>Giữ thành. Hai tháp băng phải đổ để bắt đầu đếm ngược đợt cuối. Qua cổng ngay khi được phép. Hạ Magtheridon và dọn hết quân trong đấu trường để mở Survival 2.</p>
      <div class="cp-columns"><div>
      <h2>Nhịp tấn công</h2>
      ${g.stage==='lane'?`<p>Quân đường sau ${stamp(g.laneIn)} · Chu kỳ 15 giây</p>`:''}
      <p>${g.waveIn?'Đợt đặc biệt sau '+stamp(g.waveIn):'Đã dừng đợt đặc biệt'} · Rune ${g.runes}/5</p>
      ${source.waves.map((code,i)=>`<div class="cp-line ${g.wave===i+1?'active':''}"><span>${i+1}. ${unitName[code]??code}</span><span>${directions[i%4]} · ${12+i*2} quân</span></div>`).join('')}
      </div><div><h2>Chiến tích · ${g.kills} mạng · ${g.waveKills} đặc biệt</h2>
        <p>Thưởng theo tổng mạng / mạng đợt đặc biệt</p>
        ${rewards.map((r,i)=>`<div class="cp-line"><span>${marks[0][i]} / ${marks[1][i]}</span><b>+${money(r)} vàng</b></div>`).join('')}
        <h2>Nhật ký</h2>${g.log.slice(0,9).map(l=>`<p>${l}</p>`).join('')}
      </div></div>`;
  }
  function side(){
    return `<h2>${g.side?g.goal:'Đấu trường tự chọn'}</h2>
      <p>Trong bốn đấu trường tự chọn, quân ngoài thành vẫn tấn công. Ảnh của ta và Tám ảo ảnh chỉ vào được một lần. Nhặt đồ rơi trong Trang bị.</p>
      <div class="cp-grid">${[4,5,6,7].map((n,i)=>`<article><h2>${challenges[n as 4|5|6|7]}</h2><p>${['Ảnh gấp 4 lần chỉ số · Hai tướng +100 mỗi chỉ số','Hạ cả tám để nhận dây chuyền kháng phép','Hạ Linh thú để nhận Khiên bất diệt','Hạ Quỷ băng để nhận Chìa khóa tam nguyệt'][i]}</p>${button('side'+n,g.used.has(n as 4)?'Đã tham gia':'Vào đấu trường',!!g.side||!g.field||g.locked||g.used.has(n as 4))}</article>`).join('')}</div>
      <h2>Thử thách theo thời gian</h2>
      <p>${g.eventIn&&g.field?'Kế tiếp · '+challenges[g.nextEvent]+' sau '+stamp(g.eventIn):g.goal}</p>
      <p>Trụ 120 giây trước Muradin để nhận 50.000 vàng. Sau khi sự kiện kết thúc 750 giây, đợt săn quái kéo dài 180 giây.</p>
      <h2>Đấu trường theo chiến tích</h2>
      <p>${g.kills}/2.000 mạng · Nhẫn tối thượng &nbsp; / &nbsp; ${g.waveKills}/80 quân đặc biệt · Kiếm sét và sách +100. Thời hạn mỗi lượt 180 giây.</p>`;
  }
  function stats(){
    const h=b.hero,p=b.power,row=source.units[h.id],w=b.weapon;
    return `<h2>${names[h.id]} · Cấp ${h.level}/30 · ${h.points} điểm kỹ năng</h2>
      <p>Sức mạnh ${stat(p.str)} &nbsp; · &nbsp; Nhanh nhẹn ${stat(p.agi)} &nbsp; · &nbsp; Trí tuệ ${stat(p.int)}</p>
      <p>Tấn công ${stat(p.damage+row.mindmg1)}–${stat(p.damage+row.maxdmg1)} · Phòng thủ ${stat(p.armor)} · XP ${stat(h.xp)} / ${money(threshold(Math.min(30,h.level+1)))}</p>
      <p class="cp-weapon-stats">${isMelee(w)?'Cận chiến':'Đánh xa'} (${w.type[0]!.toUpperCase()+w.type.slice(1)}) · Tầm đánh ${w.attack} · Tự nhận mục tiêu ${w.acquire}</p>
      <div class="cp-grid">${spellbook[h.id].map((code,i)=>{
        const skill=source.skills[code],v=skill.ranks[Math.max(0,h.rank(i)-1)]!;
        const note=code==='A00H'||code==='A00Y'?'Chờ xác minh W3A':code==='A003'?'Chờ dữ liệu BHtb':
          'Cost' in v?v.Cost+' mana · Hồi '+v.Cool+' giây':'Nội tại';
        const req=h.required(i);
        const upgrade=i===5||!Number.isFinite(req)?'':button('learn'+i,h.level<req?'Cần cấp '+req:h.rank(i)?'Nâng bậc':'Học',!h.points||h.level<req);
        return `<article><h2>${spellKeys[i]} · ${skill.name} · ${h.rank(i)}/${skill.levels}</h2><p>Cấp ${skill.reqLevel} · ${note}</p>${upgrade}</article>`;
      }).join('')}</div>
      <p>Mỗi tướng có điểm học riêng. Kỹ năng D mở ở cấp 20. Tướng dự bị ${names[g.dual.reserve.id]} đồng bộ cấp, giữ máu và mana riêng.</p>`;
  }
  function pause(){
    return `<h2>Phòng thủ căn cứ · Một người</h2>
      <p>Di chuyển bằng các phím mũi tên hoặc cần trái. Kéo để xoay góc nhìn, bấm Home để nhìn về cổng.</p>
      <p>Giữ A hoặc nút vũ khí để tiếp cận và đánh địch gần nhất. Giữ đủ 3 giây để bật tự đánh, sau đó có thể thả tay. Bấm A hoặc nút vũ khí một lần nữa để tắt.</p>
      <p>Tự di chuyển để ngừng áp sát. Bấm hoặc chạm vào địch hay thanh máu của nó để đánh một lần trong tầm vũ khí.</p>
      <p>Khoảng cách tính từ mép va chạm của hai bên. Đòn cận chiến thường có tầm 90–128, tầm ngắn 225–300 và tầm trung 400–500. Vũ khí Normal luôn là cận chiến, kể cả ở tầm 250.</p>
      <p>Bấm Tab hoặc nút đổi tướng để chuyển giữa Paladin và Archmage. Dùng Q W E R S D cho kỹ năng.</p>
      <p>Khởi đầu với ${money(startingGold)} vàng, ba lượt Ankh và một bình máu. Nếu hết Ankh, hồi sinh miễn phí tại thành sau 15 giây.</p>
      <p>Mở bản đồ bằng M, nhiệm vụ bằng J, trang bị bằng B và thử thách bằng C. Đóng bảng bằng Esc. Trận đấu tạm dừng khi mở bảng.</p>
      <div class="cp-row">${button('back','Tiếp tục')}<a class="cp-btn" href="?campaign">Chơi lại</a><a class="cp-btn" href="?">Jaina · 12 đợt</a></div>`;
  }
  function open(i:number){
    clear();audio.quiet();
    current=i;
    set('#cp-panel h1',g.ended?g.goal:tabs[i]!);
    panel.querySelectorAll('nav button').forEach((n,k)=>n.classList.toggle('sel',i===k));
    el('cp-sound').hidden=i!==5||g.ended;
    if(g.ended){
      panel.classList.add('cp-end');
      body.innerHTML=`<h2>${g.stage==='lost'?'Castle đã bị phá hủy':'Magtheridon đã ngã xuống · +750 điểm'}</h2><p>${g.stage==='survival2'?'Cổng Survival 2 đã mở. Chặng chơi này dừng tại đây.':''}</p><p>${stamp(g.time)} · ${g.kills} mạng · ${g.score} điểm</p><div class="cp-row"><a class="cp-btn" href="?campaign">Chơi lại</a><a class="cp-btn" href="?">Jaina · 12 đợt</a></div>`;
    }else if(i===2)renderGear(body,g);
    else body.innerHTML=[map,missions,()=>'',side,stats,pause][i]!();
    body.scrollTop=0;
    if(!panel.open)panel.showModal();
  }
  function close(){
    if(g.ended)return;
    clear();panel.close();current=-1;
  }
  function swap(){if(g.swap())audio.play('counter');}
  panel.oncancel=e=>{e.preventDefault();close();};
  el('cp-close').onclick=close;
  el('cp-swap').onclick=swap;
  el('cp-enter').onclick=()=>{
    if(g.side){
      if(g.side.id===2||g.side.id===3)open(2);else g.leave();
    }else if(g.portal)g.cross();else g.takeRune();
  };
  hud.onclick=e=>{
    const node=(e.target as Element).closest<HTMLElement>('[data-tab],[data-act]');
    if(!node||g.ended)return;
    if(node.dataset.tab!==undefined){open(+node.dataset.tab);return;}
    const key=node.dataset.act!;
    if(key.startsWith('learn')){if(b.hero.learn(+key.slice(5)))audio.play('counter');open(4);return;}
    if(key.startsWith('lane'))g.travel(+key.slice(4));
    if(key.startsWith('side'))g.challenge(+key.slice(4) as 4|5|6|7);
    if(key==='cross')g.cross();
    if(key==='open'||key==='stop'){g.way(key==='open');open(0);return;}
    close();
  };
  function keydown(code:string){
    if(g.ended)return;
    if(code==='Escape'){panel.open?close():open(5);return;}
    const i=commands.indexOf(code);
    if(i!==-1){current===i?close():open(i);return;}
    if(panel.open)return;
    if(code==='Tab')swap();
    const index=spellKeys.indexOf(code);
    if(index>=0){if(b.hero.rank(index))b.cast(index);else open(4);}
  }
  function update(){
    const h=b.hero,p=b.power;
    if(hero!==h.id){
      hero=h.id;
      const pal=hero==='Hpal';
      hud.dataset.hero=hero;
      el('cp-fire').innerHTML=icon(pal?'hammer':'staff')+'<kbd>A</kbd>';
      el('cp-face').innerHTML=portrait(h.id);
      set('#cp-name',pal?'Uther · Thánh kỵ sĩ':'Antonidas · Đại pháp sư');
      const weapon=el('cp-weapon');
      weapon.classList.remove('tool-art');
      weapon.removeAttribute('style');
      weapon.innerHTML=pal?icon('hammer'):'';
      if(!pal)setToolArt(weapon,0);
      el('cp-spells').innerHTML=spellbook[h.id].map((code,i)=>`<button title="${source.skills[code].name}" aria-label="${source.skills[code].name}">${spellArt((pal?[1,2,4,3,6,5]:[0,1,2,3,4,6])[i]!)}<kbd>${spellKeys[i]}</kbd><b></b><i></i></button>`).join('');
      el('cp-spells').querySelectorAll('button').forEach((btn,i)=>btn.onclick=()=>h.rank(i)?b.cast(i):open(4));
    }
    const row=source.units[h.id];
    const factor=h.frenzy?3:1;
    set('#cp-damage',stat((p.damage+row.mindmg1)*factor)+'–'+stat((p.damage+row.maxdmg1)*factor));
    el('cp-damage').classList.toggle('wide',el('cp-damage').textContent!.length>9);
    set('#cp-defense',stat(p.armor));
    set('#cp-str',stat(p.str));set('#cp-agi',stat(p.agi));set('#cp-int',stat(p.int));
    set('#cp-learn','Kỹ năng · K'+(h.points?' +'+h.points:''));
    set('#cp-swap b',g.dual.lock?String(Math.ceil(g.dual.lock/10)):names[g.dual.reserve.id]);
    meter('life',b.hp,p.hp);meter('mana',b.mp,p.mana);
    const xp=threshold(h.level);
    const cap=h.level===30,earned=h.xp-xp,needed=threshold(h.level+1)-xp;
    meter('exp',cap?1:earned,cap?1:needed,'Cấp '+h.level+' · '+(cap?'Tối đa':stat(earned)+' / '+money(needed)+' XP'));
    meter('wall',b.castle.hp,b.castle.max);
    set('#cp-castle b','Thành  ·  '+stamp(Math.floor(g.time/10)*10));
    set('#cp-castle>span',g.stage==='lane'?'Quân đường  '+stamp(g.laneIn):'Hạ gục  '+g.kills);
    set('#cp-goal small',g.side?'ĐẤU TRƯỜNG':'NORMAL   ·   HERO KÉP');
    set('#cp-goal strong',g.goal);
    set('#cp-goal>span',g.spawnIn!==null?'Đợt '+g.wave+' · '+directions[(g.wave-1)%4]+' · '+stamp(g.spawnIn):
      g.waveIn?'Đợt '+(g.wave+1)+' · '+directions[g.wave%4]+' · '+stamp(g.waveIn):'Đợt đặc biệt · '+g.wave+'/12');
    set('#cp-wallet','◆  '+money(g.gear.gold)+'   ·   '+g.gear.slots.filter(Boolean).length+'/6');
    set('#cp-buffs',[g.armor?'Giáp '+stamp(g.armor):'',h.shield?'Khiên '+Math.ceil(h.shield)+'s':'',h.frenzy?'Cuồng nộ '+Math.ceil(h.frenzy)+'s':'',g.invulnerable?'Bất tử '+stamp(g.invulnerable):'',g.antiMagic?'Kháng phép '+stamp(g.antiMagic):''].filter(Boolean).join(' · '));
    el('cp-spells').querySelectorAll('button').forEach((btn,i)=>{
      const code=spellbook[h.id][i]!,skill=source.skills[code],cd=h.cooldowns.get(code)??0;
      const locked=h.level<skill.reqLevel,wait=['A00H','A00Y','A003'].includes(code);
      const ready=i<5&&h.points>0&&h.level>=h.required(i);
      btn.classList.toggle('dim',!h.rank(i)||cd>0);
      btn.classList.toggle('cp-learn',ready);
      const dots='●'.repeat(h.rank(i))+'○'.repeat(skill.levels-h.rank(i));
      if(btn.querySelector('i')!.textContent!==dots)btn.querySelector('i')!.textContent=dots;
      const val=locked?'C'+skill.reqLevel:wait?'…':!h.rank(i)?'+':cd>0?String(Math.ceil(cd)):i===4?'∞':'';
      const node=btn.querySelector('b')!;
      if(node.textContent!==val)node.textContent=val;
    });
    const target=b.displayTarget();
    el('cp-target').hidden=!target;
    if(target){
      const locked=target.structure&&g.time<200;
      set('#cp-target strong',unitName[target.code]??target.code);
      const gap=b.gap(target),w=b.weapon;
      const state=inReach(gap,w,true)?'ready':inReach(gap,w,false)?'manual':within(gap,w.acquire)?'approach':'far';
      const label={ready:'Trong tầm',manual:'Thủ công',approach:'Có thể áp sát',far:'Ngoài tầm'}[state];
      const distance=el('cp-range');
      if(distance.dataset.state!==state)distance.dataset.state=state;
      set('#cp-range',locked?'Mở sau '+stamp(200-g.time):label+' · '+Math.ceil(gap-1e-8));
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
    if(g.ended&&!ended){ended=true;open(5);}
  }
  return {audio,keydown,attackState,update,open,get paused(){return panel.open;}};
}
