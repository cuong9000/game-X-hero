import {amount as format,language,tr} from './language.js';
import {itemDescription,itemLabel} from './descriptions.js';
import {gameText} from './game-text.js';
import {castle,goblin,items,type GearHost,type GearChange,type GearItem} from './gear.js';
import './gear.css';
import './gear-hall.css';
import {showcase} from './gear-stage.js';
import {desktopHint} from './campaign-skill-icon.js';
export type {GearHost} from './gear.js';

// Atlas order is shared with scripts/bake-gear.mjs.
const ruby='#a71b31',jade='#107759',sapphire='#12539b',amber='#b87519',violet='#6934a2';
export const icons:Record<string,string>={
  stwp:sapphire,ankh:amber,pghe:ruby,pgma:sapphire,pams:jade,pnvu:amber,
  I002:violet,tpow:jade,I00C:violet,tkno:amber,wild:jade,whwd:jade,
  I004:ruby,I006:sapphire,asbl:ruby,I001:violet,clfm:ruby,modt:ruby,
  spsh:jade,oli2:sapphire,ofir:ruby,odef:violet,I000:amber,I003:sapphire,
  I008:sapphire,I009:violet,nspi:jade,flag:ruby,I00A:amber,rspd:jade
};
const order=Object.keys(icons);
export function emblem(code:string){
  const i=order.indexOf(code);
  return `<i class="gr-icon" style="--gr-enamel:${icons[code]};--gear-pos:${i%6*20}% ${Math.floor(i/6)*25}%" aria-hidden="true"></i>`;
}
const amount=(n:number)=>Number.isFinite(n)?format(n):tr('Chờ','Pending');
export function renderGear(root:HTMLElement,host:GearHost,afterChange?:GearChange):void{
  const tabs={castle:tr('Thành & Chợ','Castle & Market'),goblin:'Goblin',loot:tr('Đồ rơi','Loot')};
  type Tab=keyof typeof tabs;
  const mode={wear:tr('Khi mang','Equipped'),use:tr('Chủ động','Active'),pickup:tr('Dùng khi nhặt','On pickup'),death:tr('Khi tử trận','On death')};
  const chargesLabel=(n:number)=>n+tr(' lượt',n===1?' charge':' charges');
  const {gear}=host;
  let tab:Tab=gear.loot.length?'loot':'castle';
  let selected:GearItem|string|null=gear.loot[0]??gear.slots.find(Boolean)??null;
  const panel=document.createElement('div');
  panel.className='gr-panel';
  root.replaceChildren(panel);
  let show:ReturnType<typeof showcase>|undefined;

  function paint(feedback='',focus=''){
    const offset=panel.querySelector('.gr-grid')?.scrollTop??0;
    const list=tab==='castle'?castle:tab==='goblin'?goblin:gear.loot;
    const offer=typeof selected==='string';
    const obj=typeof selected==='object'?selected:null;
    const code=typeof selected==='string'?selected:selected?.code;
    const onGround=obj!==null&&gear.loot.includes(obj);
    const full=!gear.slots.includes(null);
    const cards=list.map((entry,i)=>{
      const id=typeof entry==='string'?entry:entry.code;
      const def=items[id]!;
      const caption=typeof entry==='string'?amount(def.gold)+tr(' vàng',' gold'):
        entry.charges!==null?chargesLabel(entry.charges):mode[def.mode];
      return `<button type="button" data-gr="entry-${i}" aria-pressed="${entry===selected}">
        ${emblem(id)}<span>${itemLabel(id)}<small>${caption}</small></span></button>`;
    }).join('');
    let detail=tr('<p>Chọn một vật phẩm để xem tác dụng.</p>','<p>Select an item to view its effects.</p>');
    if(code){
      const def=items[code]!;
      const blocked=offer?gear.buyProblem(code):onGround&&full&&def.mode!=='pickup'?'Túi đã đầy.':'';
      const charges=obj?obj.charges:def.uses;
      const cd=obj?.cooldown;
      const main=offer?'buy':onGround?'pick':'use';
      const verb=offer?(def.mode==='pickup'?tr('Mua và dùng','Buy & use'):tr('Mua','Buy')):onGround?tr('Nhặt','Pick up'):tr('Dùng','Use');
      const cooling=cd?`${tr('Hồi ','Cooldown ')}${Math.ceil(cd)} s`:'';
      const [max,regen,start]=def.stock;
      detail=`<div class="gr-info">
        <div class="gr-title">${emblem(code)}<div><strong>${itemLabel(code)}</strong><small>${language==='vi'?def.name+' · ':''}${code}</small></div></div>
        <p>${itemDescription(code)}</p>
        <div class="gr-meta">${mode[def.mode]}${charges===null?'':` · ${chargesLabel(charges)}`}${def.cool===null?'':` · ${tr('Hồi ','Cooldown ')}${def.cool}${tr(' giây','s')}`}</div>
        <details><summary>${tr('Dữ liệu gốc','Source data')}</summary>
          <div>${tr('Khả năng ','Abilities ')}${def.ability}${def.cool===null?tr(' · Thiếu Cool1',' · Cool1 missing'):''}${charges===null?tr(' · Thiếu uses',' · Uses missing'):''}</div>
          ${offer?`<div>stockMax ${max} · stockRegen ${regen??tr('chưa rõ','unknown')} · stockStart ${start??tr('chưa rõ','unknown')}</div>`:''}
        </details></div>
        <div class="gr-actions">
          ${offer?`<b>${amount(def.gold)} ${tr('vàng','gold')}</b>`:''}
          ${offer||onGround||def.mode==='use'?`<button type="button" class="gr-primary" data-gr="${main}" ${blocked||cooling&&!onGround?'disabled':''}>${!onGround&&cooling||verb}</button>`:''}
          ${offer||onGround?'':tr('<button type="button" data-gr="drop">Đặt xuống</button>','<button type="button" data-gr="drop">Drop</button>')}
          ${blocked?`<small>${gameText(blocked)}</small>`:''}
        </div>`;
    }
    panel.innerHTML=`<section class="gr-stock"><div class="gr-wallet"><strong>${tr('Túi đồ · ','Inventory · ')}${gear.slots.filter(Boolean).length}/6</strong>
        <span>${amount(gear.gold)} ${tr('vàng','gold')}</span><span>${amount(gear.lumber)}${tr(' gỗ',' lumber')}</span></div>
      <div class="gr-slots">${gear.slots.map((entry,i)=>entry?
        `<button type="button" data-gr="slot-${i}" aria-pressed="${entry===selected}" aria-label="${tr('Ô ','Slot ')}${i+1} · ${itemLabel(entry.code)}">
          ${emblem(entry.code)}${entry.charges===null?'':`<b>${entry.charges}</b>`}${entry.cooldown?`<span>${Math.ceil(entry.cooldown)}s</span>`:''}</button>`:
        `<div aria-label="${tr('Ô trống ','Empty slot ')}${i+1}">${desktopHint(String(i+1))}</div>`).join('')}</div>
      <div class="gr-tabs">${(Object.keys(tabs) as Tab[]).map(key=>
        `<button type="button" data-gr="tab-${key}" aria-pressed="${tab===key}">${tabs[key]}${key==='loot'?` (${gear.loot.length})`:''}</button>`).join('')}</div>
      <div class="gr-grid">${cards||tr('<p>Chưa có vật phẩm trên mặt đất.</p>','<p>There are no items on the ground.</p>')}</div>
      <p class="gr-note">${tab==='loot'?tr('Chọn đồ rơi để nhặt vào túi.','Select a drop to collect it.'):tr('Chọn vật phẩm để xem chi tiết trước khi mua.','Select an item to inspect it before buying.')}</p></section>
      <section class="gr-detail" aria-label="${tr('Chi tiết vật phẩm','Item details')}" tabindex="-1">
        ${code?`<div class="gr-stage"><div class="gr-model">${emblem(code)}</div><span>${tr('↔ Kéo để xoay','↔ Drag to rotate')}</span></div>`:''}
        ${detail}<div class="gr-feedback" role="status"></div>
      </section>`;
    const grid=panel.querySelector<HTMLElement>('.gr-grid')!;
    if(!focus.startsWith('tab-'))grid.scrollTop=offset;
    if(code){
      const color=icons[code]!;
      try{
        show??=showcase(panel);
        show(panel.querySelector('.gr-model')!,code,itemLabel(code),color);
      }catch(error){
        panel.querySelector('.gr-stage span')?.remove();
        console.warn('3D item preview unavailable',error);
      }
    }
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
        paint(tr('Đã gửi yêu cầu.','Request sent.'),key);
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
      paint(gameText(message),key);
      host.notice(message);
      if(ok){
        if(afterChange)afterChange(action,code);
        else host.gearChanged?.(action,code);
      }
      return;
    }
    if(panel.clientWidth<640&&command!=='tab')panel.querySelector('.gr-detail')!.scrollIntoView({block:'start'});
  };
  paint();
}
