import type {Gear} from './gear.js';
import type {Weapon} from './range.js';
import {threshold} from './combat-rules.js';
import {abilities,roster,heroRows,upgradedRifle} from './hero-skills.js';
import {forms} from './hero-catalog.js';

export type Id = typeof roster[number];
export type Pair = readonly [Id,Id];
export {names,spellbook} from './hero-skills.js';

export class Champion {
  // HeroSetup / HeroSetupDual. Level growth and equipment are added in heroPower.
  stats:{STR:number,AGI:number,INT:number};
  readonly weapon:Weapon;
  level=1;
  xp=0;
  ranks=[0,0,0,0,0];
  get skills(){return this.id==='H008'&&this.ultimate?upgradedRifle:abilities[this.id];}
  ability(code:string){
    const index=this.skills.findIndex(skill=>skill.code===code);
    if(index<0)return;
    return this.skills[index]!.ranks[this.rank(index)-1];
  }
  get points(){
    if(this.id==='H008'&&this.ultimate)return 0;
    const available=this.skills.slice(0,5).reduce((n,s)=>n+s.levels,0);
    return Math.min(this.level,available)-this.ranks.reduce((a,b)=>a+b,0);
  }
  rank(i:number){return i===5?Number(this.ultimate):this.ranks[i]??0;}
  required(i:number){
    const skill=this.skills[i];
    if(!skill)return Infinity;
    return this.rank(i)>=skill.levels?Infinity:skill.reqLevel+this.rank(i)*skill.levelSkip;
  }
  learn(i:number){
    if(i===5||!this.points||this.level<this.required(i))return false;
    this.ranks[i]=this.rank(i)+1;
    return true;
  }
  wounds=0;
  shield=0;
  shieldArmor=0;
  wind=0;
  form:{code:keyof typeof forms|'AHav'|'A02W',left:number,rank:number,weapon:Weapon}|undefined;
  get variant(){
    const f=this.form;
    if(f&&f.code!=='AHav'&&f.code!=='A02W')return forms[f.code][f.rank-1];
  }
  transform(code:NonNullable<Champion['form']>['code'],rank:number,left:number){
    this.form={code,rank,left,weapon:this.weapon};
    const row=this.variant;
    if(row)this.form.weapon={type:row.weapTp1,attack:row.rangeN1,acquire:row.acquire,radius:this.weapon.radius};
  }
  get model(){
    return this.form?.code==='A02M'?'pet:bear':this.form?.code==='A02W'?'pet:wolf':this.id;
  }
  get veiled(){return this.wind>0||this.id==='Ewar'&&this.ultimate&&!this.revealed;}
  guard=0;
  innerFire=0;
  boost=0;
  bonus=0;
  regenTime=0;
  healing=0;
  immolation='';
  auraTimer=0;
  revealed=0;
  clearBuffs(){
    this.shield=this.shieldArmor=this.frenzy=this.wind=this.guard=this.boost=this.bonus=0;
    this.innerFire=0;
    this.regenTime=this.healing=this.auraTimer=this.revealed=0;
    this.immolation='';
    this.form=undefined;
  }
  frenzy=0;
  spent=0;
  cooldowns=new Map<string,number>();
  tickCooldowns(dt:number){
    for(const [code,left] of this.cooldowns){
      if(left>0)this.cooldowns.set(code,left<=dt+1e-9?0:left-dt);
    }
  }
  ultimate=false;
  paused=true;
  alive=true;
  constructor(readonly id:Id,bonus=30){
    const {STR,AGI,INT,weapTp1,rangeN1,acquire,collision}=heroRows[id];
    this.stats={STR:STR+bonus,AGI:AGI+bonus,INT:INT+bonus};
    this.weapon={type:weapTp1,attack:rangeN1,acquire,radius:collision};
  }
  increase(n:number){
    this.stats.STR+=n;this.stats.AGI+=n;this.stats.INT+=n;
  }
}

export class Dual {
  active:Champion;
  reserve:Champion;
  lock=0;
  revive=0;
  constructor(readonly bag:Gear,pair:Pair=['Hpal','Hamg'],bonus=30){
    if(pair.length!==2||pair[0]===pair[1]||!roster.includes(pair[0])||!roster.includes(pair[1])){
      throw new RangeError('Chọn hai tướng khác nhau trong danh sách.');
    }
    this.active=new Champion(pair[0],bonus);
    this.reserve=new Champion(pair[1],bonus);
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
      if(level>=20&&!hero.ultimate){
        hero.ultimate=true;
        if(hero.id==='H008')hero.ranks=upgradedRifle.slice(0,5).map(s=>s.levels);
      }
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
