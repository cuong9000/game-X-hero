import type {Battle} from './battle.js';
import type {Kind} from './hero-skills.js';
import {skillIcon} from './campaign-skill-icon.js';
import {summonSpells} from './summon-source.js';

type Unit=Battle['units'][number];
const percent=(n:number)=>Math.round(Math.abs(n)*100)+'%';
const effectIcons:Partial<Record<string,string>>={
  ethereal:'AHbn',silence:'ANsi',frostAura:'A02O',hex:'AOhx',burn:'Apxf',tornado:'ANto'
};

// Keep each icon in place while its timer changes, including under the pointer.
export function targetEffects(b:Battle,tray:HTMLElement,tip:HTMLElement){
  const nodes=new Map<string,HTMLButtonElement>();
  const visible=new Set<string>();
  let previous:Unit|undefined,active:HTMLButtonElement|undefined;
  const name=tip.querySelector('b')!,detail=tip.querySelector('span')!,timer=tip.querySelector('small')!;
  function hide(node?:HTMLButtonElement){
    if(node&&node!==active)return;
    active?.removeAttribute('aria-describedby');
    active=undefined;
    tip.hidden=true;
  }
  function reveal(node:HTMLButtonElement){
    if(active!==node){
      hide();active=node;
      node.setAttribute('aria-describedby',tip.id);
    }
    name.textContent=node.getAttribute('aria-label');
    detail.textContent=node.dataset.detail!;
    timer.textContent=node.dataset.time!;
    tip.hidden=false;
  }
  function show(key:string,seconds:number,kind:Kind,color:number,label:string,description:string,positive=false){
    if(!(seconds>0))return;
    visible.add(key);
    let node=nodes.get(key);
    if(!node){
      const icon=document.createElement('button');
      icon.type='button';
      icon.className='cp-buff'+(positive?'':' harmful');
      icon.dataset.effect=key;
      icon.innerHTML=skillIcon({code:effectIcons[key]??key,kind,color});
      icon.onpointerenter=e=>{if(e.pointerType==='mouse')reveal(icon);};
      icon.onpointerleave=e=>{if(e.pointerType==='mouse')hide(icon);};
      icon.onfocus=()=>reveal(icon);
      icon.onblur=()=>hide(icon);
      icon.onclick=()=>{icon.focus({preventScroll:true});reveal(icon);};
      tray.append(icon);nodes.set(key,icon);node=icon;
    }
    const time=Number.isFinite(seconds)?'Còn '+Math.ceil(seconds)+' giây':'';
    if(node.dataset.time!==time||node.dataset.detail!==description||node.getAttribute('aria-label')!==label){
      node.dataset.time=time;
      node.dataset.detail=description;
      node.setAttribute('aria-label',label);
      if(active===node)reveal(node);
    }
  }
  return (u:Unit|undefined)=>{
    if(previous!==u){
      hide();tray.replaceChildren();nodes.clear();previous=u;
    }
    if(!u)return;
    visible.clear();
    if(u.structure)show('protection',(200-b.game.time)/10,'shield',0xffda69,'Bảo vệ công trình','Miễn sát thương trong thời gian bảo vệ.',true);
    if(u.code==='Hmbr')show('invulnerable',Infinity,'shield',0xffdc70,'Bất tử','Mục tiêu không nhận sát thương.',true);
    if(u.charges)show('ankh',Infinity,'heal',0xffbe4c,'Ankh','Hồi đầy máu khi bị hạ. Còn '+u.charges+' lượt hồi sinh.',true);
    if(u.innerFire)show('innerFire',u.innerFire,'power',0xffb04a,'Inner Fire',
      'Tăng '+percent(summonSpells.ACif.DataA)+' sát thương và '+summonSpells.ACif.DataB+' giáp.',true);
    show(u.hexed?'hex':'morph',u.morph,'summon',0xb88aff,u.hexed?'Hex':'Biến hình','Không thể di chuyển hay tấn công.');
    if(u.stun>u.morph)show('stun',u.stun,'stun',0xffbf30,'Choáng','Không thể di chuyển, tấn công hay dùng kỹ năng.');
    show('chill',u.chill,'frost',0x56dfff,'Lạnh cóng','Giảm 45% tốc độ di chuyển và tấn công.');
    show('rooted',u.rooted,'chain',0x6fe16a,'Trói chân','Không thể di chuyển.');
    show('silence',u.silence,'blast',0xdf78ff,'Câm lặng','Ngăn mục tiêu dùng kỹ năng.');
    show('ethereal',u.ethereal,'evasion',0x62ffeb,'Banish','Không thể đánh thường, miễn sát thương vật lý và di chuyển chậm hơn.');
    show('marked',u.marked,'leech',0xff7055,'Đánh dấu','Triệu hồi một đơn vị đồng minh nếu mục tiêu bị hạ.');
    if(u.weakened)show('weakened',u.weakened,'weakness',0xff6143,'Suy yếu',
      'Giảm '+percent(u.reduction)+' sát thương gây ra'+(u.armorLoss?' và '+u.armorLoss+' giáp':'')+'.');
    show('faerieFire',u.faerieFire,'armor',0xff88da,'Faerie Fire','Giảm '+summonSpells.ACff.DataA+' giáp.');
    show('tornado',u.tornadoSlow,'spin',0x84b8ff,'Lốc xoáy','Giảm '+percent(summonSpells.Aasl.DataA)+' tốc độ di chuyển và tấn công.');
    show('burn',b.burnRemaining(u),'frenzy',0xff6926,'Phoenix Fire','Gây '+summonSpells.Apxf.DataB+' sát thương phép mỗi giây.');
    const frost=b.frostAura(u),armor=b.armorAura(u);
    if(frost)show('frostAura',Infinity,'nova',0x6cbbff,'Hào quang băng','Giảm '+percent(frost)+' tốc độ di chuyển và tấn công trong vùng ảnh hưởng.');
    if(armor)show('armorAura',Infinity,'weakness',0x995cff,'Hào quang giảm giáp','Giảm '+Math.abs(armor)+' giáp trong vùng ảnh hưởng.');
    for(const p of b.areas){
      if(!p.skill||p.left<=0||(p.victim!==u&&p.drain!==u))continue;
      const {code,kind,color,name,description}=p.skill;
      show(code,p.next+(p.left-1)*p.every,kind,color,name,description);
    }
    for(const [key,node] of nodes){
      if(visible.has(key))continue;
      hide(node);node.remove();nodes.delete(key);
    }
  };
}
