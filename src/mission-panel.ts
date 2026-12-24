import {unitName,type Battle} from './battle.js';
import {directions,marks,rewards,stamp} from './campaign.js';
import {source} from './campaign-source.js';
import {escapeText} from './campaign-skill-icon.js';
import {preview} from './mission-preview.js';
import './mission-panel.css';

export const route=['Necropolis','Survival 1','Đợt cuối','Boss 1','Survival 2'];
export const routeIndex={lane:0,open:1,survival:1,wait:2,final:2,boss:3,survival2:4,lost:-1};
const descriptions=[
 'Bảo vệ thành chính. Phá Necropolis trên tất cả các đường đang mở để vào Survival 1.',
 'Qua cổng và phá cả hai tháp băng để bắt đầu đếm ngược đến đợt cuối.',
 'Trụ vững trước đợt quân cuối. Khi cổng mở, tiến vào đấu trường gặp Magtheridon.',
 'Hạ Magtheridon và tiêu diệt toàn bộ quân địch trong đấu trường để mở Survival 2.',
 'Mở khoá Survival 2 sau khi dọn sạch đấu trường. Chiến dịch hiện tại kết thúc tại đây.'
];
const number=(v:number)=>v.toLocaleString('vi-VN');

export function missionPanel(root:HTMLElement,b:Battle,player:string){
  const g=b.game;
  let active=routeIndex[g.stage],selected=active,view=0,last='',lastTick=-1;
  root.innerHTML=`<div class="mq-wrap">
    <div class="cp-route mq-path" role="group" aria-label="Xem trước chặng chiến dịch">
      ${route.map((name,i)=>`<button data-chapter="${i}"><i></i>${name}</button>`).join('')}
    </div>
    <div class="mq-story">
      <div class="mq-scene"><span>↔ Kéo để xoay</span></div>
      <div class="mq-copy"><small></small><h2></h2><p></p></div>
      <button class="cp-btn" data-act="back">Trở lại chiến trường</button>
    </div>
    <div class="mq-report">
      <div class="mq-menu" role="group" aria-label="Thông tin trận đấu">
        ${['Đợt quân','Chiến tích','Nhật ký'].map((name,i)=>`<button data-view="${i}">${name}</button>`).join('')}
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
    copy.querySelector('small')!.textContent=selected===active?'MỤC TIÊU HIỆN TẠI':selected<active?'ĐÃ HOÀN THÀNH':'XEM TRƯỚC';
    goal.textContent=selected===active?g.goal:route[selected]!;
    copy.querySelector('p')!.textContent=descriptions[selected]!;
    stage.dataset.zone=String(selected);
    art?.show(selected);
  }
  function waves(){
    const next=g.spawnIn!==null?g.wave-1:g.waveIn?g.wave:-1;
    const extreme=g.rules.extreme&&g.field;
    return `<div class="mq-timers">
      ${g.stage==='lane'?`<div>Quân trên đường<b>${stamp(g.laneIn)}</b>Mỗi ${g.rules.laneSeconds} giây</div>`:''}
      <div>Đợt đặc biệt<b>${next<0?'Đã dừng':stamp(g.spawnIn??g.waveIn)}</b>${next<0?'':directions[next%4]+' · Đợt '+(next+1)}</div>
      <div>Rune giáp<b>${g.runes} / 5</b>Đã xuất hiện</div>
    </div>
    ${g.pausedField?'<p>Đang tạm dừng đợt đặc biệt.</p>':''}
    ${extreme?`<p>${g.stage==='lane'?'Tướng địch sau '+stamp(g.heroIn)+' · ':''}Rồng mỗi 320 giây · Sát thủ mỗi 350 giây · ${g.rules.lightning} lần sét mỗi 240 giây</p>`:''}
    <table><thead><tr><th>Đợt</th><th>Đội quân</th><th>Hướng</th><th>Số quân</th></tr></thead>
    <tbody>${source.waves.map((id,i)=>`<tr class="${i===next?'mq-next':i<g.wave?'mq-past':''}">
    <td>${i===next?'▸ ':''}${i+1}</td><td>${unitName[id]??'Quân đặc biệt'}</td>
    <td>${directions[i%4]}</td><td>${g.waveSize(i+1)}</td></tr>`).join('')}</tbody></table>`;
  }
  function milestones(){
    return `<div class="mq-slayer"><b>${escapeText(player)}</b> · ${number(b.monstersKilled)} quái đã hạ</div>
      ${marks.map((tiers,j)=>{
        const value=j?g.waveKills:g.kills;
        return `<section class="mq-awards"><h3>${j?'Hạ quân đặc biệt':'Tổng hạ gục'} <b>${number(value)}</b></h3>
          ${tiers.map((n,i)=>`<div><span>${value>=n?'✓ ':''}${number(n)}</span>
          <progress value="${Math.min(value,n)}" max="${n}" aria-label="Mốc ${n}"></progress>
          <strong>+${number(rewards[i]!)} vàng</strong></div>`).join('')}</section>`;
      }).join('')}`;
  }
  function log(){
    return g.log.length?`<ol>${g.log.map(row=>`<li><time>${escapeText(row.split(' ')[0]!)}</time>${escapeText(row.slice(row.indexOf(' ')).trim())}</li>`).join('')}</ol>`:'<p>Chưa có sự kiện trong trận.</p>';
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
    if(selected===active&&goal.textContent!==g.goal)goal.textContent=g.goal;
    report();
  }};
}
