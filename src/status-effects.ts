import type {Defense,Enemy} from './defense.js';
import {level20Skill,skills} from './jaina.js';

export interface StatusEffect {
  key:string;
  owner:'hero'|'target';
  icon:number|'ice';
  label:string;
  /** Simulation time remaining, or null if the effect has no fixed duration. */
  seconds:number|null;
  count?:number;
}

export function activeEffects(game:Defense,target:Enemy|undefined):StatusEffect[]{
  const effects:StatusEffect[]=[];
  const {magic}=game;
  if(magic.shield)effects.push({key:'shield',owner:'hero',icon:6,label:'Khiên mana',seconds:null});

  // Multiple casts may overlap. The next expiry is when the displayed count changes.
  let count=0,firstExpiry=Infinity;
  for(const spirit of magic.summons){
    if(spirit.hp<=0||spirit.life<=0)continue;
    count++;
    firstExpiry=Math.min(firstExpiry,spirit.life);
  }
  if(count)effects.push({key:'summons',owner:'hero',icon:1,label:'Thủy linh',seconds:firstExpiry,count});

  const {link,linkSeconds,surgeSeconds,rainSeconds}=magic;
  if(link&&linkSeconds>0){
    effects.push({key:link.give?'transfer':'drain',owner:'hero',icon:2,
      label:link.give?'Truyền sinh lực và mana':skills[2]!.label,seconds:linkSeconds});
  }
  if(surgeSeconds>0)effects.push({key:'surge',owner:'hero',icon:3,label:skills[3]!.label,seconds:surgeSeconds});
  if(rainSeconds>0)effects.push({key:'rain',owner:'hero',icon:5,label:level20Skill.label,seconds:rainSeconds});
  if(magic.aura)effects.push({key:'aura',owner:'hero',icon:4,label:skills[4]!.label,seconds:null});

  if(!target||target.hp<=0)return effects;
  if(target.frozen>0)effects.push({key:'frozen',owner:'target',icon:'ice',label:'Bất động',seconds:target.frozen});
  if(magic.rate(target)<1)effects.push({key:'slowed',owner:'target',icon:4,label:'Chậm do hào quang băng giá',seconds:null});
  if(link&&!link.give&&link.target===target&&linkSeconds>0){
    effects.push({key:'drained',owner:'target',icon:2,label:'Bị hút sinh lực và mana',seconds:linkSeconds});
  }
  return effects;
}
