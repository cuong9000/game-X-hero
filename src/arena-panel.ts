import {tr} from './language.js';
import {gameText} from './game-text.js';
import {Campaign,challenges,stamp} from './campaign.js';
import {preview} from './mission-preview.js';
import {arenaModel} from './arena-model.js';
import './arena-panel.css';

const ids=[4,5,6,7] as const;
export function arenaPanel(root:HTMLElement,g:Campaign){
  const rules={
    4:[tr('Hạ bản sao có chỉ số gấp 4 lần bạn.','Defeat a copy of yourself with four times your stats.'),tr('Cả hai tướng +100 mỗi chỉ số','Both heroes gain +100 to all stats')],
    5:[tr('Đánh bại cả tám bản sao.','Defeat all eight illusions.'),tr('Dây chuyền kháng phép','Necklace of Spell Immunity')],
    6:[tr('Đánh bại Linh thú.','Defeat the Spirit Beast.'),tr('Khiên bất diệt','Shield of Invincibility')],
    7:[tr('Đánh bại Quỷ băng.','Defeat the Frost Demon.'),tr('Chìa khóa tam nguyệt','Key of Three Moons')]
  };
  let selected:typeof ids[number]=ids.find(n=>n===g.side?.id)??ids.find(n=>!g.used.has(n))??4;
  root.innerHTML=`<div class="mq-wrap arena">
    <div class="mq-path" role="group" aria-label="${tr('Chọn đấu trường','Select arena')}">${ids.map(n=>`<button><i>${['◇','✧','♢','❄'][n-4]}</i>${gameText(challenges[n])}</button>`).join('')}</div>
    <div class="mq-story">
      <div class="mq-scene"><span>${tr('↔ Kéo để xoay','↔ Drag to rotate')}</span></div>
      <div class="mq-copy"><small></small><h2></h2><p></p><strong></strong></div>
      <button class="cp-btn"></button>
    </div>
    <div class="mq-report"><div class="mq-page" tabindex="0">
      <aside>${tr('Thành vẫn bị tấn công khi bạn vào đấu trường tự chọn.','Your castle remains under attack while you are in an optional arena.')}</aside>
      <section><small>${tr('Sự kiện theo thời gian','Timed events')}</small><h2></h2>
      <p>${tr('Trụ vững trước Muradin trong 120 giây để nhận ','Survive Muradin for 120 seconds to earn ')}<b>${tr('50.000 vàng','50,000 gold')}</b>.</p>
      <p>${tr('Săn quái bắt đầu 750 giây sau khi sự kiện trên kết thúc và kéo dài 180 giây.','Monster Hunt starts 750 seconds after that event ends and lasts 180 seconds.')}</p></section>
      <section><small>${tr('Đấu trường theo chiến tích · 180 giây','Milestone arenas · 180 seconds')}</small>
      ${[2,3].map((n,i)=>`<div class="ar-track"><b>${gameText(challenges[n as 2|3])}${i?tr(' + sách Tri thức +100',' + Tome of Knowledge +100'):''}</b><output></output></div><progress aria-label="${i?tr('Quân đặc biệt','Special troops'):tr('Hạ gục','Kills')}" max="${i?80:2000}"></progress>`).join('')}
      </section><button class="cp-btn" data-tab="2">${tr('Mở Trang bị để nhặt đồ rơi','Open Gear to collect loot')}</button>
    </div></div>
  </div>`;
  const stage=root.querySelector<HTMLElement>('.mq-scene')!;
  const enter=root.querySelector<HTMLButtonElement>('.arena .mq-story button')!;
  const choices=root.querySelectorAll<HTMLButtonElement>('.arena .mq-path button');
  const title=root.querySelector('.arena section h2')!;
  const tracks=root.querySelectorAll('progress');
  let art:ReturnType<typeof preview>|undefined;
  try{art=preview(stage,arenaModel)}catch{stage.textContent='X-HERO'}
  function refresh(){
    const used=g.used.has(selected);
    enter.disabled=used||!!g.side||!g.field||g.locked;
    const label=g.side?.id===selected?tr('Đang tham gia','In progress'):used?(selected<6?tr('Đã tham gia','Already entered'):tr('Đã hạ','Defeated')):g.side?tr('Đang ở thử thách khác','In another challenge'):enter.disabled?tr('Chưa thể tham gia','Unavailable'):tr('Vào đấu trường','Enter arena');
    if(enter.textContent!==label)enter.textContent=label;
    const next=g.side?gameText(g.goal):g.eventIn&&g.field?gameText(challenges[g.nextEvent])+' · '+stamp(g.eventIn):gameText(g.goal);
    if(title.textContent!==next)title.textContent=next;
    tracks.forEach((bar,i)=>{
      const count=i?g.waveKills:g.kills;
      const out=bar.previousElementSibling!.querySelector('output')!;
      const value=count+' / '+(i?tr('80 quân đặc biệt','80 special units'):tr('2.000 mạng','2,000 kills'));
      if(out.textContent!==value){bar.value=count;out.textContent=value}
    });
  }
  function select(id:typeof selected){
    selected=id;
    choices.forEach((btn,i)=>btn.setAttribute('aria-pressed',String(ids[i]===id)));
    stage.dataset.zone=String([3,0,4,1][id-4]);
    art?.show(id);
    root.querySelector('.mq-copy small')!.textContent=id<6?tr('Chỉ được vào một lần','One attempt only'):tr('Có thể thử lại đến khi thắng','Retry until you win');
    root.querySelector('.mq-copy h2')!.textContent=gameText(challenges[id]);
    root.querySelector('.mq-copy p')!.textContent=rules[id][0]!;
    root.querySelector('.mq-copy strong')!.textContent='✦ '+rules[id][1];
    enter.dataset.act='side'+id;
    refresh();
  }
  choices.forEach((btn,i)=>btn.onclick=()=>select(ids[i]!));
  select(selected);
  return {refresh,dispose(){art?.dispose()}};
}
