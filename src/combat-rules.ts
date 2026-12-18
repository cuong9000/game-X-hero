// PO's TFT table. Magic attacks and armor-bypassing spell damage have
// independent rows. Negative armor is already a multiplier, not a reduction.
export const armorTypes=['Light','Medium','Heavy','Fortified','Hero','Unarmored','Divine'] as const;
export type Armor=typeof armorTypes[number];
export const matchup={
  Normal: [100,150,100,70,100,100,5],
  Piercing:[200,75,100,35,50,150,5],
  Siege:[100,50,100,150,50,150,5],
  Magic:[125,75,200,35,50,100,5],
  Hero:[100,100,100,50,100,100,5],
  Chaos:[100,100,100,100,100,100,100],
  Spells:[100,100,100,100,70,100,50]
} as const;
export type Attack=keyof typeof matchup;
export function damage(base:number,attack:Attack,defense:Armor,armor:number,ethereal=false,spell=attack==='Spells'){
  if(ethereal&&!spell&&attack!=='Magic')return 0;
  const multiplier=matchup[attack][armorTypes.indexOf(defense)]!/100;
  const physical=spell?1:armor>=0?1/(1+.06*armor):2-.94**(-armor);
  return base*multiplier*physical*(ethereal&&attack==='Magic'?1.66:1);
}
export const threshold=(level:number)=>50*level*(level+1)-100;
export function xpFor(level:number,hero=false,summoned=false){
  if(hero)return level<=5?[100,120,160,220,300][level-1]!:300+(level-5)*100;
  return (25+2.5*(level-1)*(level+4))*(summoned?.5:1);
}
// X-HERO has no level penalty on creep XP. Count living allies in range
// before checking recipient eligibility. Solo tech never applies to Dual.
export function xpShare(xp:number,allies:{alive:boolean,inRange:boolean,hexed:boolean}[],soloTier?:2|3){
  const eligible=allies.map(a=>a.alive&&a.inRange);
  const count=eligible.filter(Boolean).length;
  const share=count?xp*(soloTier===2?1.15:soloTier===3?1.3:1)/count:0;
  return allies.map((a,i)=>eligible[i]&&!a.hexed?share:0);
}
