import {source} from './campaign-source.js';
import type {Gear} from './gear.js';
import {threshold} from './combat-rules.js';

export type Id = 'Hpal' | 'Hamg';
export const names = {Hpal:'Paladin', Hamg:'Archmage'};
export const spellbook = {
  Hpal:['A00M','A00H','A00A','A00Y','AHad','A010'],
  Hamg:['AHbz','AHwe','A003','AEsf','A00P','A02Y']
} as const;

export const pending=(code:string)=>['A00H','A00Y','A003'].includes(code);
export class Champion {
  // HeroSetup / HeroSetupDual. Level growth and equipment are added in heroPower.
  stats:{STR:number,AGI:number,INT:number};
  level=1;
  xp=0;
  ranks=[0,0,0,0,0];
  get points(){
    const available=spellbook[this.id].slice(0,5).reduce((n,k)=>n+(pending(k)?0:source.skills[k].levels),0);
    return Math.min(this.level,available)-this.ranks.reduce((a,b)=>a+b,0);
  }
  rank(i:number){return i===5?Number(this.ultimate):this.ranks[i]??0;}
  required(i:number){
    const code=spellbook[this.id][i];
    if(!code||pending(code))return Infinity;
    const skill=source.skills[code];
    return this.rank(i)>=skill.levels?Infinity:skill.reqLevel+this.rank(i)*('levelSkip' in skill?skill.levelSkip:2);
  }
  learn(i:number){
    if(i===5||!this.points||this.level<this.required(i))return false;
    this.ranks[i]=this.rank(i)+1;
    return true;
  }
  wounds=0;
  shield=0;
  frenzy=0;
  spent=0;
  cooldowns=new Map<string,number>();
  ultimate=false;
  paused=true;
  alive=true;
  constructor(readonly id:Id){
    const {STR,AGI,INT}=source.units[id];
    this.stats={STR:STR+30,AGI:AGI+30,INT:INT+30};
  }
  increase(n:number){
    this.stats.STR+=n;this.stats.AGI+=n;this.stats.INT+=n;
  }
}

export class Dual {
  active=new Champion('Hpal');
  reserve=new Champion('Hamg');
  lock=0;
  revive=0;
  constructor(readonly bag:Gear){
    this.active.paused=false;
  }
  swap(){
    if(this.lock>0||this.active.paused||!this.active.alive)return false;
    this.active.paused=true;
    [this.active,this.reserve]=[this.reserve,this.active];
    this.active.paused=false;
    // Ownership of all six slots follows active. Never clone gear or reset charges.
    this.lock=10;
    return true;
  }
  levelEvent(level:number){
    if(!Number.isInteger(level)||level<=this.active.level||level>30)return false;
    for(const hero of [this.active,this.reserve]){
      hero.level=level;
      hero.xp=Math.max(hero.xp,threshold(level));
      if(level===20)hero.ultimate=true;
    }
    return true;
  }
  // Called after an actual death event, not on reaching a guessed HP threshold.
  death(hero:Champion){
    if(hero===this.reserve){hero.alive=true;hero.paused=true;return;}
    if(!hero.alive)return;
    hero.alive=false;
    this.revive=150; // PO override for this campaign, free respawn at the Castle.
  }
  tick(){
    if(this.lock>0)this.lock--;
    if(this.revive && --this.revive===0){
      this.active.alive=true;
      this.active.wounds=this.active.spent=0;
      return true;
    }
    return false;
  }
}
