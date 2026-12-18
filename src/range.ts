import type {Enemy,Place} from './defense.js';

export interface Weapon {
  type:'normal'|'missile'|'instant'|'artillery';
  attack:number;
  acquire:number;
  radius:number;
}
// V8 units.json: weapons.weapTp1, rangeN1, acquire and balance.collision.
export const weapons={
  Hjai:{type:'missile',attack:600,acquire:600,radius:32},
  hrif:{type:'instant',attack:400,acquire:600,radius:32},
  hwat:{type:'missile',attack:300,acquire:500,radius:32},
  ogru:{type:'normal',attack:100,acquire:500,radius:31},
  otau:{type:'normal',attack:100,acquire:500,radius:32}
} as const satisfies Record<string,Weapon>;
export const orcWeapon=(enemy:Enemy)=>enemy.heavy?weapons.otau:weapons.ogru;
export const isMelee=(weapon:Weapon)=>weapon.type==='normal';
export const edgeDistance=(from:Place,to:Place,radius:number,otherRadius:number)=>
  Math.max(0,50*Math.hypot(from.x-to.x,from.z-to.z)-radius-otherRadius);
export const inReach=(distance:number,weapon:Weapon,automatic:boolean)=>
  distance<=weapon.attack+1e-8&&(!automatic||distance<=weapon.acquire+1e-8);
export function nearestInReach(from:Place,weapon:Weapon,enemies:Enemy[]){
  let best=Infinity,chosen:Enemy|undefined;
  for(const enemy of enemies){
    if(enemy.hp<=0)continue;
    const gap=edgeDistance(from,enemy,weapon.radius,orcWeapon(enemy).radius);
    if(gap<best&&inReach(gap,weapon,true)){best=gap;chosen=enemy;}
  }
  return chosen;
}
