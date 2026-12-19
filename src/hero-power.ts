import {heroRows} from './hero-skills.js';
import type {Champion} from './dual.js';
import type {Gear} from './gear.js';

export type HeroPower={
  hp:number;mana:number;armor:number;damage:number;speed:number;cool:number;
  regen:number;manaRegen:number;str:number;agi:number;int:number;leech:number;evasion:number;
};

// AbilityData.slk direct bonuses. tests/hero-power.mjs maps each column back
// to the ability in ItemData.slk. Auras, triggered effects and temporary buffs
// need a combat context. I008's disputed A014 armor stays out of this table.
type Bonuses=Partial<Pick<HeroPower,'str'|'agi'|'int'|'hp'|'armor'|'damage'|'speed'|'regen'|'evasion'|'leech'>>&{rate?:number};
const bonuses:Readonly<Record<string,Bonuses>>={
  "I004":{"damage":550,"rate":0.25,"agi":75,"speed":20},
  "I006":{"hp":12500,"armor":100,"str":75,"regen":20},
  "asbl":{"damage":1250},
  "I001":{"armor":100},
  "spsh":{"evasion":0.15},
  "modt":{"leech":0.5},
  "oli2":{"damage":100},
  "ofir":{"damage":100},
  "odef":{"damage":100},
  "I003":{"damage":10000,"rate":4,"leech":0.5},
  "I008":{"hp":50000},
  "I009":{"str":2500,"agi":2500,"int":2500}
};

/** Current maxima and passive bonuses. The caller rolls weapon dice separately.
 * HeroSetup, books and arena rewards have already changed Champion.stats. */
export function heroPower(hero:Champion,gear:Gear):HeroPower{
  const row=heroRows[hero.id];
  const levels=hero.level-1;
  let str=hero.stats.STR+levels*row.STRplus;
  let agi=hero.stats.AGI+levels*row.AGIplus;
  let int=hero.stats.INT+levels*row.INTplus;
  // PO: use zero for absent manaN and def.
  // Neither mana0 nor realM is the base maximum mana field.
  const base:typeof row & {manaN?:number;def?:number}=row;
  let armor=base.def??0;
  let hp:number=row.HP,speed:number=row.spd,regen:number=row.regenHP;
  let damage=0,rate=0,leech=0,evasion=0;
  const variant=hero.variant,form=hero.form;
  if(variant){
    hp=variant.HP;speed=variant.spd;regen=variant.regenHP;
    armor=variant.def;damage+=variant.dmgplus1;
  }
  if(form){
    const skill=hero.ability(form.code)!;
    if(form.code==='AHav'){
      hp+=skill.DataB??0;armor+=skill.DataA??0;damage+=skill.DataC??0;
    }else if(form.code==='AEme')hp+=skill.DataE??0;
    else if(form.code==='A02W'){damage+=str;rate+=.5;}
  }
  // Count a raw item code once, even in multiple slots. Distinct codes add
  // their listed contributions. Native stacking and speed caps are unverified.
  for(let i=0;i<gear.slots.length;i++){
    const code=gear.slots[i]?.code;
    if(!code||!Object.hasOwn(bonuses,code))continue;
    if(gear.slots.findIndex(slot=>slot?.code===code)!==i)continue;
    const b=bonuses[code]!;
    str+=b.str??0;agi+=b.agi??0;int+=b.int??0;
    armor+=b.armor??0;hp+=b.hp??0;speed+=b.speed??0;regen+=b.regen??0;
    damage+=b.damage??0;rate+=b.rate??0;leech+=b.leech??0;evasion+=b.evasion??0;
  }
  // war3mapMisc.txt supplies mana, mana regeneration and the two armor terms.
  // PO supplies HP per STR and primary damage. No AGI attack-speed coefficient.
  return {
    hp:hp+25*str,mana:(base.manaN??0)+10*int,armor:armor+5+0.1*agi,
    damage:damage+(row.Primary==='STR'?str:row.Primary==='AGI'?agi:int),speed,cool:(variant?.cool1??row.cool1)/(1+rate),
    regen,manaRegen:row.regenMana+0.1*int,str,agi,int,leech,evasion
  };
}
