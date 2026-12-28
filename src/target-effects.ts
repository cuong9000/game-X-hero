import {tr} from './language.js';
import {skillDescription} from './descriptions.js';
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
    const time=Number.isFinite(seconds)?tr('Còn ','Remaining – ')+Math.ceil(seconds)+tr(' giây','s'):'';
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
    if(u.structure)show('protection',(200-b.game.time)/10,'shield',0xffda69,tr('Bảo vệ công trình','Structure protection'),tr('Miễn sát thương trong thời gian bảo vệ.','Immune to damage while protected.'),true);
    if(u.code==='Hmbr')show('invulnerable',Infinity,'shield',0xffdc70,tr('Bất tử','Invulnerable'),tr('Mục tiêu không nhận sát thương.','The target takes no damage.'),true);
    if(u.charges)show('ankh',Infinity,'heal',0xffbe4c,'Ankh',tr('Hồi đầy máu khi bị hạ. Còn ','Revive at full health when slain. Revivals left – ')+u.charges+tr(' lượt hồi sinh.','.'),true);
    if(u.innerFire)show('innerFire',u.innerFire,'power',0xffb04a,'Inner Fire',
      tr('Tăng ','Gain ')+percent(summonSpells.ACif.DataA)+tr(' sát thương và ',' damage and ')+summonSpells.ACif.DataB+tr(' giáp.',' armor.'),true);
    show(u.hexed?'hex':'morph',u.morph,'summon',0xb88aff,u.hexed?'Hex':tr('Biến hình','Transformed'),tr('Không thể di chuyển hay tấn công.','Cannot move or attack.'));
    if(u.stun>u.morph)show('stun',u.stun,'stun',0xffbf30,tr('Choáng','Stunned'),tr('Không thể di chuyển, tấn công hay dùng kỹ năng.','Cannot move, attack or use skills.'));
    show('chill',u.chill,'frost',0x56dfff,tr('Lạnh cóng','Chilled'),tr('Giảm 45% tốc độ di chuyển và tấn công.','Movement and attack speed reduced by 45%.'));
    show('rooted',u.rooted,'chain',0x6fe16a,tr('Trói chân','Rooted'),tr('Không thể di chuyển.','Cannot move.'));
    show('silence',u.silence,'blast',0xdf78ff,tr('Câm lặng','Silenced'),tr('Ngăn mục tiêu dùng kỹ năng.','The target cannot use skills.'));
    show('ethereal',u.ethereal,'evasion',0x62ffeb,'Banish',tr('Không thể đánh thường, miễn sát thương vật lý và di chuyển chậm hơn.','Cannot use basic attacks. Immune to physical damage, but moves more slowly.'));
    show('marked',u.marked,'leech',0xff7055,tr('Đánh dấu','Marked'),tr('Triệu hồi một đơn vị đồng minh nếu mục tiêu bị hạ.','Summon an allied unit if the target dies.'));
    if(u.weakened)show('weakened',u.weakened,'weakness',0xff6143,tr('Suy yếu','Weakened'),
      tr('Giảm ','Lose ')+percent(u.reduction)+tr(' sát thương gây ra',' outgoing damage')+(u.armorLoss?tr(' và ',' and ')+u.armorLoss+tr(' giáp',' armor'):'')+'.');
    show('faerieFire',u.faerieFire,'armor',0xff88da,'Faerie Fire',tr('Giảm ','Lose ')+summonSpells.ACff.DataA+tr(' giáp.',' armor.'));
    show('tornado',u.tornadoSlow,'spin',0x84b8ff,tr('Lốc xoáy','Tornado'),tr('Giảm ','Lose ')+percent(summonSpells.Aasl.DataA)+tr(' tốc độ di chuyển và tấn công.',' movement and attack speed.'));
    show('burn',b.burnRemaining(u),'frenzy',0xff6926,'Phoenix Fire',tr('Gây ','Deal ')+summonSpells.Apxf.DataB+tr(' sát thương phép mỗi giây.',' spell damage per second.'));
    const frost=b.frostAura(u),armor=b.armorAura(u);
    if(frost)show('frostAura',Infinity,'nova',0x6cbbff,tr('Hào quang băng','Frost Aura'),tr('Giảm ','Lose ')+percent(frost)+tr(' tốc độ di chuyển và tấn công trong vùng ảnh hưởng.',' movement and attack speed within the aura.'));
    if(armor)show('armorAura',Infinity,'weakness',0x995cff,tr('Hào quang giảm giáp','Armor Reduction Aura'),tr('Giảm ','Lose ')+Math.abs(armor)+tr(' giáp trong vùng ảnh hưởng.',' armor within the aura.'));
    for(const p of b.areas){
      if(!p.skill||p.left<=0||(p.victim!==u&&p.drain!==u))continue;
      const {code,kind,color,name}=p.skill;
      show(code,p.next+(p.left-1)*p.every,kind,color,name,skillDescription(p.skill));
    }
    for(const [key,node] of nodes){
      if(visible.has(key))continue;
      hide(node);node.remove();nodes.delete(key);
    }
  };
}
