import {amount as number,tr} from './language.js';
import {gameText} from './game-text.js';
import {unitName,type Battle} from './battle.js';
import {directions,marks,rewards,stamp} from './campaign.js';
import {source} from './campaign-source.js';
import {escapeText} from './campaign-skill-icon.js';
import {preview} from './mission-preview.js';
import './mission-panel.css';

export const route=['Necropolis','Survival 1','Đợt cuối','Boss 1','Survival 2'];
export const routeIndex={lane:0,open:1,survival:1,wait:2,final:2,boss:3,survival2:4,lost:-1};

export function missionPanel(root:HTMLElement,b:Battle,player:string){
  const descriptions=[
   tr('Bảo vệ thành chính. Phá Necropolis trên tất cả các đường đang mở để vào Survival 1.','Defend the castle. Destroy the Necropolis on every open lane to enter Survival 1.'),
   tr('Qua cổng và phá cả hai tháp băng để bắt đầu đếm ngược đến đợt cuối.','Enter the portal and destroy both ice towers to start the countdown to the final wave.'),
   tr('Trụ vững trước đợt quân cuối. Khi cổng mở, tiến vào đấu trường gặp Magtheridon.','Survive the final wave. When the portal opens, enter the arena to face Magtheridon.'),
   tr('Hạ Magtheridon và tiêu diệt toàn bộ quân địch trong đấu trường để mở Survival 2.','Defeat Magtheridon and eliminate every enemy in the arena to unlock Survival 2.'),
   tr('Mở khoá Survival 2 sau khi dọn sạch đấu trường. Chiến dịch hiện tại kết thúc tại đây.','Clear the arena to unlock Survival 2. The current campaign ends here.')
  ];
  const g=b.game;
  let active=routeIndex[g.stage],selected=active,view=0,last='',lastTick=-1;
  root.innerHTML=`<div class="mq-wrap">
    <div class="cp-route mq-path" role="group" aria-label="${tr('Xem trước chặng chiến dịch','Preview campaign stages')}">
      ${route.map((name,i)=>`<button data-chapter="${i}"><i></i>${gameText(name)}</button>`).join('')}
    </div>
    <div class="mq-story">
      <div class="mq-scene"><span>${tr('↔ Kéo để xoay','↔ Drag to rotate')}</span></div>
      <div class="mq-copy"><small></small><h2></h2><p></p></div>
      <button class="cp-btn" data-act="back">${tr('Trở lại chiến trường','Return to battle')}</button>
    </div>
    <div class="mq-report">
      <div class="mq-menu" role="group" aria-label="${tr('Thông tin trận đấu','Match details')}">
        ${[tr('Đợt quân','Waves'),tr('Chiến tích','Milestones'),tr('Nhật ký','Log')].map((name,i)=>`<button data-view="${i}">${name}</button>`).join('')}
      </div>
      <div class="mq-page" tabindex="0"></div>
    </div>
  </div>`;
  const wrap=root.querySelector<HTMLElement>('.mq-wrap')!;
  const page=wrap.querySelector<HTMLElement>('.mq-page')!;
  const stage=wrap.querySelector<HTMLElement>('.mq-scene')!;
  const copy=wrap.querySelector<HTMLElement>('.mq-copy')!;
  const goal=copy.querySelector('h2')!;
  let art:ReturnType<typeof preview>|undefined;
  try{art=preview(stage)}catch(error){
    stage.textContent='X-HERO';console.warn('Mission preview unavailable',error);
  }
  function chapter(){
    wrap.querySelectorAll<HTMLButtonElement>('[data-chapter]').forEach((btn,i)=>{
      btn.setAttribute('aria-pressed',String(i===selected));
      btn.setAttribute('aria-current',i===active?'step':'false');
      btn.querySelector('i')!.textContent=i<active?'✓':String(i+1);
    });
    copy.querySelector('small')!.textContent=selected===active?tr('MỤC TIÊU HIỆN TẠI','CURRENT OBJECTIVE'):selected<active?tr('ĐÃ HOÀN THÀNH','COMPLETED'):tr('XEM TRƯỚC','PREVIEW');
    goal.textContent=selected===active?gameText(g.goal):gameText(route[selected]!);
    copy.querySelector('p')!.textContent=descriptions[selected]!;
    stage.dataset.zone=String(selected);
    art?.show(selected);
  }
  function waves(){
    const next=g.spawnIn!==null?g.wave-1:g.waveIn?g.wave:-1;
    const extreme=g.rules.extreme&&g.field;
    return `<div class="mq-timers">
      ${g.stage==='lane'?`<div>${tr('Quân trên đường','Lane troops')}<b>${stamp(g.laneIn)}</b>${tr('Mỗi ','Every ')}${g.rules.laneSeconds}${tr(' giây','s')}</div>`:''}
      <div>${tr('Đợt đặc biệt','Special wave')}<b>${next<0?tr('Đã dừng','Stopped'):stamp(g.spawnIn??g.waveIn)}</b>${next<0?'':gameText(directions[next%4]!)+tr(' · Đợt ',' · Wave ')+(next+1)}</div>
      <div>${tr('Rune giáp','Armor Rune')}<b>${g.runes} / 5</b>${tr('Đã xuất hiện','Spawned')}</div>
    </div>
    ${g.pausedField?tr('<p>Đang tạm dừng đợt đặc biệt.</p>','<p>Special waves are paused.</p>'):''}
    ${extreme?`<p>${g.stage==='lane'?tr('Tướng địch sau ','Enemy heroes in ')+stamp(g.heroIn)+' · ':''}${tr('Rồng mỗi 320 giây · Sát thủ mỗi 350 giây · ','Dragons every 320s · Assassins every 350s · ')}${g.rules.lightning}${tr(' lần sét mỗi 240 giây',g.rules.lightning===1?' lightning strike every 240s':' lightning strikes every 240s')}</p>`:''}
    <table><thead><tr><th>${tr('Đợt','Wave')}</th><th>${tr('Đội quân','Units')}</th><th>${tr('Hướng','Direction')}</th><th>${tr('Số quân','Count')}</th></tr></thead>
    <tbody>${source.waves.map((id,i)=>`<tr class="${i===next?'mq-next':i<g.wave?'mq-past':''}">
    <td>${i===next?'▸ ':''}${i+1}</td><td>${gameText(unitName[id]??tr('Quân đặc biệt','Special troops'))}</td>
    <td>${gameText(directions[i%4]!)}</td><td>${g.waveSize(i+1)}</td></tr>`).join('')}</tbody></table>`;
  }
  function milestones(){
    return `<div class="mq-slayer"><b>${escapeText(player)}</b> · ${number(b.monstersKilled)}${tr(' quái đã hạ',b.monstersKilled===1?' monster slain':' monsters slain')}</div>
      ${marks.map((tiers,j)=>{
        const value=j?g.waveKills:g.kills;
        return `<section class="mq-awards"><h3>${j?tr('Hạ quân đặc biệt','Special units slain'):tr('Tổng hạ gục','Total kills')} <b>${number(value)}</b></h3>
          ${tiers.map((n,i)=>`<div><span>${value>=n?'✓ ':''}${number(n)}</span>
          <progress value="${Math.min(value,n)}" max="${n}" aria-label="${tr('Mốc ','Milestone ')}${n}"></progress>
          <strong>+${number(rewards[i]!)}${tr(' vàng',' gold')}</strong></div>`).join('')}</section>`;
      }).join('')}`;
  }
  function log(){
    return g.log.length?`<ol>${g.log.map(row=>`<li><time>${escapeText(row.split(' ')[0]!)}</time>${escapeText(gameText(row.slice(row.indexOf(' ')).trim()))}</li>`).join('')}</ol>`:tr('<p>Chưa có sự kiện trong trận.</p>','<p>No events yet.</p>');
  }
  function report(){
    const html=[waves,milestones,log][view]!();
    if(html===last)return;
    const y=page.scrollTop;
    page.innerHTML=last=html;
    page.scrollTop=y;
  }
  function choose(index:number){
    view=index;
    wrap.querySelectorAll('[data-view]').forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===view)));
    report();page.scrollTop=0;
  }
  wrap.onclick=e=>{
    const btn=(e.target as Element).closest<HTMLButtonElement>('button');
    if(btn?.dataset.chapter!==undefined){selected=+btn.dataset.chapter;chapter()}
    if(btn?.dataset.view!==undefined)choose(+btn.dataset.view);
  };
  chapter();choose(0);
  return {dispose(){art?.dispose()},refresh(){
    if(lastTick===g.time)return;
    lastTick=g.time;
    if(active!==routeIndex[g.stage]){active=selected=routeIndex[g.stage];chapter()}
    if(selected===active&&goal.textContent!==gameText(g.goal))goal.textContent=gameText(g.goal);
    report();
  }};
}
