type Place={x:number,z:number};

export interface Weapon {
  type:'normal'|'missile'|'instant'|'artillery'|'msplash'|'mbounce';
  attack:number;
  acquire:number;
  radius:number;
}
export const isMelee=(weapon:Pick<Weapon,'type'>)=>weapon.type==='normal';
export const unitsPerMetre=50;
export const edgeDistance=(from:Place,to:Place,radius:number,otherRadius:number)=>
  Math.max(0,unitsPerMetre*Math.hypot(from.x-to.x,from.z-to.z)-radius-otherRadius);
export const within=(distance:number,limit:number)=>distance<=limit+1e-8;
export const inReach=(distance:number,weapon:Weapon,automatic:boolean)=>
  within(distance,weapon.attack)&&(!automatic||within(distance,weapon.acquire));
