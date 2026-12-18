import {setToolArt} from './attack-art.js';
import type {Defense,Enemy} from './defense.js';
import {spellArt} from './spell-art.js';
import {activeEffects,type StatusEffect} from './status-effects.js';
import './status-ui.css';

function effectRow(parent:HTMLElement,id:string,label:string){
  const row=document.createElement('ul');
  row.id=id;
  row.className='effect-row';
  row.setAttribute('aria-label',label);
  parent.append(row);
  return row;
}

function badge(effect:StatusEffect){
  const node=document.createElement('li');
  node.dataset.effect=effect.key;
  node.setAttribute('role','img');
  const icon=document.createElement('i');
  if(effect.icon==='ice')setToolArt(icon,1);
  else icon.innerHTML=spellArt(effect.icon);
  const timer=document.createElement('span');
  const stack=document.createElement('small');
  node.append(icon,timer,stack);
  return {node,timer,stack};
}

export function statusHud(hero:HTMLElement,enemy:HTMLElement){
  const rows={
    hero:effectRow(hero,'hero-effects','Hiệu ứng của Jaina'),
    target:effectRow(enemy,'target-effects','Hiệu ứng bất lợi trên mục tiêu')
  };
  // Reuse the artwork across targets. Timers follow the simulation, including pause and expiry.
  const badges=new Map<string,ReturnType<typeof badge>>();
  return (game:Defense,target:Enemy|undefined)=>{
    const active=activeEffects(game,target);
    for(const [key,{node}] of badges){
      if(node.parentNode&&!active.some(effect=>effect.key===key))node.remove();
    }
    for(const effect of active){
      let item=badges.get(effect.key);
      if(!item){
        item=badge(effect);
        badges.set(effect.key,item);
      }
      const {node,timer,stack}=item;
      if(!node.parentNode)rows[effect.owner].append(node);
      const seconds=effect.seconds===null?'∞':String(Math.max(1,Math.ceil(effect.seconds-1e-8)));
      const count=(effect.count??0)>1?'×'+effect.count:'';
      if(seconds===node.dataset.seconds&&stack.textContent===count)continue;
      node.dataset.seconds=seconds;
      stack.textContent=count;
      timer.textContent=seconds+(effect.seconds===null?'':'s');
      const duration=effect.seconds===null?'Đang hoạt động':seconds+' giây còn lại';
      node.title=effect.label+(count?' '+count:'')+' · '+duration;
      node.setAttribute('aria-label',node.title);
    }
  };
}
