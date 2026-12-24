import {Campaign,challenges,stamp} from './campaign.js';
import {preview} from './mission-preview.js';
import {arenaModel} from './arena-model.js';
import './arena-panel.css';

const ids=[4,5,6,7] as const;
const rules={
  4:['Hạ bản sao có chỉ số gấp 4 lần bạn.','Cả hai tướng +100 mỗi chỉ số'],
  5:['Đánh bại cả tám bản sao.','Dây chuyền kháng phép'],
  6:['Đánh bại Linh thú.','Khiên bất diệt'],
  7:['Đánh bại Quỷ băng.','Chìa khóa tam nguyệt']
};
export function arenaPanel(root:HTMLElement,g:Campaign){
  let selected:typeof ids[number]=ids.find(n=>n===g.side?.id)??ids.find(n=>!g.used.has(n))??4;
  root.innerHTML=`<div class="mq-wrap arena">
    <div class="mq-path" role="group" aria-label="Chọn đấu trường">${ids.map(n=>`<button><i>${['◇','✧','♢','❄'][n-4]}</i>${challenges[n]}</button>`).join('')}</div>
    <div class="mq-story">
      <div class="mq-scene"><span>↔ Kéo để xoay</span></div>
      <div class="mq-copy"><small></small><h2></h2><p></p><strong></strong></div>
      <button class="cp-btn"></button>
    </div>
    <div class="mq-report"><div class="mq-page" tabindex="0">
      <aside>Thành vẫn bị tấn công khi bạn vào đấu trường tự chọn.</aside>
      <section><small>Sự kiện theo thời gian</small><h2></h2>
      <p>Trụ vững trước Muradin trong 120 giây để nhận <b>50.000 vàng</b>.</p>
      <p>Săn quái bắt đầu 750 giây sau khi sự kiện trên kết thúc và kéo dài 180 giây.</p></section>
      <section><small>Đấu trường theo chiến tích · 180 giây</small>
      ${[2,3].map((n,i)=>`<div class="ar-track"><b>${challenges[n as 2|3]}${i?' + sách Tri thức +100':''}</b><output></output></div><progress aria-label="${i?'Quân đặc biệt':'Hạ gục'}" max="${i?80:2000}"></progress>`).join('')}
      </section><button class="cp-btn" data-tab="2">Mở Trang bị để nhặt đồ rơi</button>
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
    const label=g.side?.id===selected?'Đang tham gia':used?(selected<6?'Đã tham gia':'Đã hạ'):g.side?'Đang ở thử thách khác':enter.disabled?'Chưa thể tham gia':'Vào đấu trường';
    if(enter.textContent!==label)enter.textContent=label;
    const next=g.side?g.goal:g.eventIn&&g.field?challenges[g.nextEvent]+' · '+stamp(g.eventIn):g.goal;
    if(title.textContent!==next)title.textContent=next;
    tracks.forEach((bar,i)=>{
      const count=i?g.waveKills:g.kills;
      const out=bar.previousElementSibling!.querySelector('output')!;
      const value=count+' / '+(i?'80 quân đặc biệt':'2.000 mạng');
      if(out.textContent!==value){bar.value=count;out.textContent=value}
    });
  }
  function select(id:typeof selected){
    selected=id;
    choices.forEach((btn,i)=>btn.setAttribute('aria-pressed',String(ids[i]===id)));
    stage.dataset.zone=String([3,0,4,1][id-4]);
    art?.show(id);
    root.querySelector('.mq-copy small')!.textContent=id<6?'Chỉ được vào một lần':'Có thể thử lại đến khi thắng';
    root.querySelector('.mq-copy h2')!.textContent=challenges[id];
    root.querySelector('.mq-copy p')!.textContent=rules[id][0]!;
    root.querySelector('.mq-copy strong')!.textContent='✦ '+rules[id][1];
    enter.dataset.act='side'+id;
    refresh();
  }
  choices.forEach((btn,i)=>btn.onclick=()=>select(ids[i]!));
  select(selected);
  return {refresh,dispose(){art?.dispose()}};
}
