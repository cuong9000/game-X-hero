import {castle,goblin,items,type GearHost,type GearChange,type GearItem} from './gear.js';
import './gear.css';
import {desktopHint} from './campaign-skill-icon.js';
export type {GearHost} from './gear.js';

// Original two-colour engravings on enamel. The same emblem identifies the slot,
// its detailed description and its matching entry in the shop.
const ruby='#c74448',jade='#31966a',sapphire='#277bc1',amber='#c68329',violet='#8762bd';
const flask='M12 3H20V6H19V12A9 9 0 1 1 13 12V6H12Z M10 18A7 7 0 1 0 22 18Z';
const book='M5 7Q5 4 8 4L25 2V25L8 29Q5 29 5 26Z M8 24V7L23 5V21Z M7 27L23 23V24L7 28Z';
const icons:Record<string,[string,string,string?]>={
  stwp:[sapphire,'M6 4H23Q29 4 27 10H23L21 24Q20 28 16 28H6Q1 28 4 21H7L9 8H5Z M8 23H16L18 26H8Z M11 9L10 20H20L22 9Z','M11 16L16 10L21 16H19V19H13V16Z'],
  ankh:[amber,'M13 13C3 0 29 0 19 13L26 12V17L18 16L19 29H13L14 16L6 17V12Z M16 12Q22 5 16 5Q10 5 16 12Z','M16 12L19 15L16 18L13 15Z'],
  pghe:[ruby,flask,'M14 18H18V20H20V23H18V25H14V23H12V20H14Z'],
  pgma:[sapphire,flask,'M16 17Q24 26 16 26Q8 26 16 17Z'],
  pams:[jade,flask,'M16 17L18 20L21 21L18 23L16 26L14 23L11 21L14 20Z'],
  pnvu:[amber,flask,'M12 19L16 17L20 19Q20 23 16 26Q12 23 12 19Z'],
  I002:[violet,flask,'M12 21L16 16L20 21L16 26Z'],
  tpow:[jade,book,'M11 16L16 9L21 14L17 13V19L15 20V13Z'],
  I00C:[violet,book,'M10 16L13 10L15 14L18 9L21 12L16 19Z'],
  tkno:[amber,book,'M16 8L18 12L22 13L18 16L16 20L14 16L10 14L14 12Z'],
  wild:[jade,'M3 4L16 10L29 4L25 15L20 15L22 22L16 29L10 22L12 15L7 15Z M8 9L11 13L14 11Z M24 9L21 13L18 11Z','M14 20L16 15L18 20L16 24Z'],
  whwd:[jade,'M14 11H18V26L16 30L14 26ZM4 7L16 11L28 7L24 16L16 20L8 16Z M10 12L16 15L22 12L16 18Z','M16 1L21 6L16 10L11 6Z'],
  I004:[ruby,'M3 24L7 19Q5 9 15 3Q10 12 12 16L16 12Q16 6 24 3Q19 8 21 11Q26 8 30 10Q22 13 19 22L11 29Z','M6 23L12 19L10 26Z'],
  I006:[sapphire,'M3 15L17 3L21 6L7 19ZM9 19L21 8L27 14L15 25ZM15 27L28 15L30 18L18 30Z','M14 16L18 13L21 17L17 20Z'],
  asbl:[ruby,'M3 26L10 19L6 14L8 13L12 15L23 4L30 2L27 9L16 20L19 25L17 26L13 22L6 29Z M14 17L26 6L16 19Z'],
  I001:[violet,'M3 26L20 10L22 12L6 29ZM13 5L16 10L21 5L27 2L24 8L30 10L25 15L17 15L13 10Z M18 10L22 7L26 10L22 13Z','M19 10L22 8L25 10L22 12Z'],
  clfm:[ruby,'M9 10Q16 -4 23 10L28 26L17 30L4 26Z M9 24L16 12L23 24L16 28Z M11 9L16 6L21 9Z','M16 26Q10 25 15 19L16 22L18 17Q22 23 16 26Z'],
  modt:[ruby,'M4 4L12 7L16 4L20 7L28 4L25 18L21 21L20 28L16 25L12 28L11 21L7 18Z M8 11L14 14L11 16Z M24 11L18 14L21 16Z','M16 13L18 18L16 22L14 18Z'],
  spsh:[jade,'M2 16Q16 -2 30 16Q16 34 2 16Z M6 16Q16 4 26 16Q16 28 6 16Z','M13 16L16 10L19 16L16 22Z'],
  oli2:[sapphire,'M16 2A14 14 0 1 0 16 30A14 14 0 1 0 16 2M16 5A11 11 0 1 0 16 27A11 11 0 1 0 16 5','M18 4L9 18H15L12 28L24 13H17Z'],
  ofir:[ruby,'M16 2A14 14 0 1 0 16 30A14 14 0 1 0 16 2M16 5A11 11 0 1 0 16 27A11 11 0 1 0 16 5','M16 25Q6 22 12 13L14 17L17 6Q27 22 16 25Z'],
  odef:[violet,'M16 2A14 14 0 1 0 16 30A14 14 0 1 0 16 2M16 5A11 11 0 1 0 16 27A11 11 0 1 0 16 5','M19 7Q8 17 23 22Q15 29 10 19Q6 10 19 7Z'],
  I000:[amber,'M6 19A10 10 0 1 0 26 19A10 10 0 1 0 6 19M10 19A6 6 0 1 0 22 19A6 6 0 1 0 10 19','M9 7L16 1L23 7L16 13Z'],
  I003:[sapphire,'M4 26L11 19L7 14L14 13L22 4L29 2L26 10L18 18L17 25L13 22L7 29Z','M19 4L10 14L15 15L12 25L22 12L17 11Z'],
  I008:[sapphire,'M3 7L16 2L29 7Q27 23 16 30Q5 23 3 7Z M7 9L16 6L25 9Q24 19 16 26Q8 19 7 9Z','M10 14L16 8L22 14L16 22Z'],
  I009:[violet,'M4 25L16 12A8 8 0 1 1 20 16L14 22L17 25L14 28L11 25L7 29Z M18 10A4 4 0 1 0 26 10A4 4 0 1 0 18 10'],
  nspi:[jade,'M2 5L16 16L30 5L18 20L22 24L16 30L10 24L14 20Z','M12 24L16 19L20 24L16 28Z'],
  flag:[ruby,'M6 2H9V30H6Z M10 4L28 8L23 12L28 18L10 15Z'],
  I00A:[amber,'M4 16L16 2L28 16L16 30Z M8 16L16 6L24 16L16 26Z','M12 13H20L16 22Z'],
  rspd:[jade,'M4 16L16 2L28 16L16 30Z M8 16L16 6L24 16L16 26Z','M12 10L21 16L12 22L15 16Z']
};

export function emblem(code:string){
  const [color,body,gem]=icons[code]!;
  return `<i class="gr-icon" style="--gr-enamel:${color}" aria-hidden="true">
    <svg viewBox="0 0 32 32"><path fill-rule="evenodd" d="${body}" fill="#ffdc86" stroke="#522e11" stroke-width=".6"/>
      ${gem?`<path d="${gem}" fill="#d7ffff" stroke="#255359" stroke-width=".5"/>`:''}
    </svg></i>`;
}
const money = new Intl.NumberFormat('vi-VN');
const amount=(n:number)=>Number.isFinite(n)?money.format(n):'Chờ';
const tabs = {castle:'Thành & Chợ',goblin:'Goblin',loot:'Đồ rơi'};
type Tab=keyof typeof tabs;
const mode={wear:'Khi mang',use:'Chủ động',pickup:'Dùng khi nhặt',death:'Khi tử trận'};

export function renderGear(root:HTMLElement,host:GearHost,afterChange?:GearChange):void{
  const {gear}=host;
  let tab:Tab=gear.loot.length?'loot':'castle';
  let selected:GearItem|string|null=gear.loot[0]??gear.slots.find(Boolean)??null;
  const panel=document.createElement('div');
  panel.className='gr-panel';
  root.replaceChildren(panel);

  function paint(feedback='',focus=''){
    const list=tab==='castle'?castle:tab==='goblin'?goblin:gear.loot;
    const offer=typeof selected==='string';
    const obj=typeof selected==='object'?selected:null;
    const code=typeof selected==='string'?selected:selected?.code;
    const onGround=obj!==null&&gear.loot.includes(obj);
    const full=!gear.slots.includes(null);
    const cards=list.map((entry,i)=>{
      const id=typeof entry==='string'?entry:entry.code;
      const def=items[id]!;
      const caption=typeof entry==='string'?amount(def.gold)+' vàng':
        entry.charges!==null?entry.charges+' lượt':mode[def.mode];
      return `<button type="button" data-gr="entry-${i}" aria-pressed="${entry===selected}">
        ${emblem(id)}<span>${def.label}<small>${caption}</small></span></button>`;
    }).join('');
    let detail='<p>Chọn một vật phẩm để xem tác dụng.</p>';
    if(code){
      const def=items[code]!;
      const blocked=offer?gear.buyProblem(code):onGround&&full&&def.mode!=='pickup'?'Túi đã đầy.':'';
      const charges=obj?obj.charges:def.uses;
      const cd=obj?.cooldown;
      const main=offer?'buy':onGround?'pick':'use';
      const verb=offer?(def.mode==='pickup'?'Mua và dùng':'Mua'):onGround?'Nhặt':'Dùng';
      const cooling=cd?`Hồi ${Math.ceil(cd)} s`:'';
      const [max,regen,start]=def.stock;
      detail=`<div class="gr-info">
        <div class="gr-title">${emblem(code)}<div><strong>${def.label}</strong><small>${def.name} · ${code}</small></div></div>
        <p>${def.description}</p>
        <div class="gr-meta">${mode[def.mode]}${charges===null?'':` · ${charges} lượt`}${def.cool===null?'':` · Hồi ${def.cool} giây`}</div>
        <details><summary>Dữ liệu gốc</summary>
          <div>Khả năng ${def.ability}${def.cool===null?' · Thiếu Cool1':''}${charges===null?' · Thiếu uses':''}</div>
          ${offer?`<div>stockMax ${max} · stockRegen ${regen??'chưa rõ'} · stockStart ${start??'chưa rõ'}</div>`:''}
        </details></div>
        <div class="gr-actions">
          ${offer?`<b>${amount(def.gold)} vàng</b>`:''}
          ${offer||onGround||def.mode==='use'?`<button type="button" class="gr-primary" data-gr="${main}" ${blocked||cooling&&!onGround?'disabled':''}>${!onGround&&cooling||verb}</button>`:''}
          ${offer||onGround?'':'<button type="button" data-gr="drop">Đặt xuống</button>'}
          ${blocked?`<small>${blocked}</small>`:''}
        </div>`;
    }
    panel.innerHTML=`<div class="gr-wallet"><strong>Túi đồ · ${gear.slots.filter(Boolean).length}/6</strong>
        <span>${amount(gear.gold)} vàng</span><span>${amount(gear.lumber)} gỗ</span></div>
      <div class="gr-slots">${gear.slots.map((entry,i)=>entry?
        `<button type="button" data-gr="slot-${i}" aria-pressed="${entry===selected}" aria-label="Ô ${i+1} · ${items[entry.code]!.label}">
          ${emblem(entry.code)}${entry.charges===null?'':`<b>${entry.charges}</b>`}${entry.cooldown?`<span>${Math.ceil(entry.cooldown)}s</span>`:''}</button>`:
        `<div aria-label="Ô trống ${i+1}">${desktopHint(String(i+1))}</div>`).join('')}</div>
      <div class="gr-detail" role="region" aria-label="Chi tiết vật phẩm" tabindex="-1">${detail}</div>
      <div class="gr-feedback" role="status"></div>
      <div class="gr-tabs">${(Object.keys(tabs) as Tab[]).map(key=>
        `<button type="button" data-gr="tab-${key}" aria-pressed="${tab===key}">${tabs[key]}${key==='loot'?` (${gear.loot.length})`:''}</button>`).join('')}</div>
      <div class="gr-grid">${cards||'<p>Chưa có vật phẩm trên mặt đất.</p>'}</div>
      <p class="gr-note">Cửa hàng tính giá vàng theo map. Phí gỗ, bán lại và giới hạn tồn kho đang chờ dữ liệu.</p>`;
    panel.querySelector('.gr-feedback')!.textContent=feedback;
    if(focus){
      const target=panel.querySelector<HTMLElement>(`[data-gr="${focus}"]:not(:disabled)`);
      (target??panel.querySelector<HTMLElement>('.gr-detail')!).focus({preventScroll:true});
    }
  }

  panel.onclick=event=>{
    const button=(event.target as Element).closest<HTMLButtonElement>('button[data-gr]');
    if(!button||button.disabled)return;
    const key=button.dataset.gr!;
    const [command,index]=key.split('-');
    if(command==='tab'){
      tab=index as Tab;
      selected=(tab==='loot'?gear.loot:tab==='castle'?castle:goblin)[0]??null;
      paint('',key);
    }else if(command==='slot'||command==='entry'){
      const set=command==='slot'?gear.slots:tab==='loot'?gear.loot:tab==='castle'?castle:goblin;
      selected=set[Number(index)]??null;
      paint('',key);
    }else if(selected){
      const code=typeof selected==='string'?selected:selected.code;
      const obj=typeof selected==='string'?null:selected;
      const effect=(id:string)=>host.itemEffect(id);
      const slot=gear.slots.indexOf(obj);
      if(host.online){
        host.online.act(command!,command==='buy'?code:command==='pick'&&obj?gear.loot.indexOf(obj):slot);
        selected=null;
        paint('Đã gửi yêu cầu.',key);
        host.online.onGear=()=>{if(panel.isConnected)paint('',key)};
        return;
      }
      const ok=command==='buy'?gear.buy(code,effect):
        command==='pick'&&obj?gear.pick(gear.loot.indexOf(obj),effect):
        command==='drop'?gear.drop(slot):command==='use'&&gear.use(slot,effect);
      if(ok&&command==='drop')tab='loot';
      if(obj&&!gear.loot.includes(obj)&&!gear.slots.includes(obj))selected=null;
      const verbs={buy:'Đã mua',pick:'Đã nhặt',drop:'Đã đặt xuống',use:'Đã dùng'};
      const action=command as keyof typeof verbs;
      const message=ok?verbs[action]+' '+items[code]!.label+'.':'Thao tác chưa thực hiện được. Vật phẩm và vàng được giữ nguyên.';
      paint(message,key);
      host.notice(message);
      if(ok){
        if(afterChange)afterChange(action,code);
        else host.gearChanged?.(action,code);
      }
      return;
    }
    panel.querySelector('.gr-detail')!.scrollIntoView({block:'nearest'});
  };
  paint();
}
