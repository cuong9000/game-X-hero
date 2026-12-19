import type {Battle} from './battle.js';
import type {Summon} from './campaign.js';
import {edgeDistance,unitsPerMetre,within} from './range.js';
import {summonProfiles,summonRanks,summonSpells as spells} from './summon-source.js';

type Unit=Battle['units'][number];
type Point={x:number,z:number};
type Code=keyof typeof spells;
type Profile={skills:readonly Code[],mana:number,regen:number};
export type SummonCast={code:Code,from:Point,to:Point};
export type SummonMagic={
  source:Summon,profile:Profile,clock:number,ready:Map<Code,number>,busy:number,
  hidden:boolean,invulnerable:boolean,evasion:number,lastCast?:Code
};
const ranks:Readonly<Record<string,readonly string[]>>=summonRanks;
const profiles:Readonly<Record<string,Profile>>=summonProfiles;
const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z)*unitsPerMetre;
const gap=(a:Unit,b:Unit)=>edgeDistance(a,b,a.row.collision,b.row.collision);
const position=({x,z}:Point)=>({x,z});
const duration=(u:Unit,s:{Dur:number,HeroDur:number})=>u.row.STR?s.HeroDur:s.Dur;
const canTarget=(u:Unit)=>!u.ally&&!u.structure&&u.hp>0&&u.code!=='Hmbr';

// Several skills share an art model. Resolve the real unit at cast time,
// before a rank change or hero swap can affect the result.
export function summonedUnit(code:string,rank:number){return ranks[code]?.[rank-1];}
export function summonMagic(source:Summon):SummonMagic|undefined{
  const profile=profiles[source.unitId??source.code];
  if(!profile)return;
  return {source,profile,clock:0,ready:new Map(),busy:0,hidden:false,
    invulnerable:profile.skills.includes('Avul'),evasion:profile.skills.includes('ACev')?spells.ACev.DataA:0};
}

/** Runs on the battle's fixed clock. Active casts use the summon's own mana
 * and recharge independently of its basic attack and the hero's input. */
export class SummonSkills {
  private corpses:(Point & {zone:string,until:number})[]=[];
  private burns=new Map<Unit,{caster:Unit,left:number,next:number}>();
  constructor(private battle:Battle,private shared:(a:string,b:string)=>boolean,
    private deal:(caster:Unit,victim:Unit,amount:number)=>void){}

  reset(){this.corpses.length=0;this.burns.clear();}
  burnRemaining(unit:Unit){
    const burn=this.burns.get(unit);
    return burn?burn.left-1+burn.next:0;
  }
  fallen(u:Unit){
    if(this.corpses.length>=32)this.corpses.shift();
    this.corpses.push({x:u.x,z:u.z,zone:u.zone,until:this.battle.game.time+150});
  }
  signal(u:Unit,code:Code,to:Point){
    const queue=this.battle.summonCasts;
    if(queue.length>=48)queue.shift();
    queue.push({code,from:position(u),to:position(to)});
  }
  tick(dt:number){
    const g=this.battle.game;
    while(this.corpses.length&&this.corpses[0]!.until<=g.time)this.corpses.shift();
    for(const [victim,burn] of this.burns){
      if(!victim.hp||!this.battle.units.includes(victim)){this.burns.delete(victim);continue;}
      if(victim.zone==='special'?g.locked:g.pausedField)continue;
      burn.next-=dt;
      if(burn.next>1e-8)continue;
      burn.next+=1;
      this.deal(burn.caster,victim,spells.Apxf.DataB);
      if(--burn.left<=0)this.burns.delete(victim);
    }
  }
  advance(u:Unit,dt:number){
    const pet=u.pet!;
    pet.clock+=dt;
    u.mana=Math.min(pet.profile.mana,u.mana+dt*pet.profile.regen);
    if(pet.hidden&&(pet.clock>=pet.busy||this.battle.order==='move'||this.battle.order==='follow')){
      pet.hidden=false;pet.busy=0;
    }
  }
  private ready(u:Unit,code:Code){
    const pet=u.pet!,s=spells[code];
    return pet.clock+1e-8>=(pet.ready.get(code)??0)&&(!('Cost' in s)||u.mana>=s.Cost);
  }
  private use(u:Unit,code:Code,to:Point,interval?:number){
    const pet=u.pet!;
    const s=spells[code];
    u.mana-='Cost' in s?s.Cost:0;
    pet.ready.set(code,pet.clock+(interval??('Cool' in s?s.Cool:0)));
    pet.busy=pet.clock+.33;
    pet.lastCast=code;
    u.attack=1;
    if(to.x!==u.x||to.z!==u.z)u.yaw=Math.atan2(u.x-to.x,u.z-to.z);
    this.signal(u,code,to);
  }
  private nearest(u:Unit,reach:number,forced:Unit|undefined,valid:(v:Unit)=>boolean){
    let nearest:Unit|undefined,best=Infinity;
    for(const v of this.battle.units){
      if((forced&&v!==forced)||!canTarget(v)||!this.shared(u.zone,v.zone)||!valid(v))continue;
      const d=gap(u,v);
      if(within(d,reach)&&d<best){nearest=v;best=d;}
    }
    return nearest;
  }
  private raise(u:Unit){
    const pet=u.pet!,s=spells.Avng,army=this.battle.game.summons;
    if(army.length>=32||army.filter(child=>child.parent===pet.source).length>=s.DataE)return false;
    const index=this.corpses.findIndex(p=>this.shared(u.zone,p.zone)&&distance(u,p)<=s.Rng);
    if(index<0)return false;
    const body=this.corpses.splice(index,1)[0]!;
    army.push({code:'pet:spirit',unitId:s.DataC,parent:pet.source,left:s.Dur*10,
      ...(u.owner?{owner:u.owner}:{}),x:body.x,z:body.z});
    this.use(u,'Avng',body);
    return true;
  }
  private support(u:Unit,code:'ACif'|'ACd2'){
    const b=this.battle,s=spells[code];
    if(code==='ACif'&&b.hero.alive&&!b.hero.innerFire&&distance(u,b.player)<=s.Rng){
      this.use(u,code,b.player);b.hero.innerFire=spells.ACif.HeroDur;
      return true;
    }
    for(const ally of b.units){
      if(!ally.summon||!ally.hp||!this.shared(u.zone,ally.zone)||gap(u,ally)>s.Rng)continue;
      if(code==='ACif'){
        if(ally.innerFire)continue;
        ally.innerFire=spells.ACif.Dur;
      }else{
        if(!(ally.chill||ally.rooted||ally.silence||ally.weakened||ally.morph||ally.stun))continue;
        ally.chill=ally.rooted=ally.silence=ally.weakened=ally.morph=ally.stun=0;
      }
      this.use(u,code,ally);
      return true;
    }
    return false;
  }
  private field(u:Unit,code:'ANpi'|'A031'|'Awrs'){
    const s=spells[code];
    let hit=false;
    for(const v of this.battle.units){
      if(!canTarget(v)||!this.shared(u.zone,v.zone)||distance(u,v)>s.Area)continue;
      if(code==='Awrs')v.stun=Math.max(v.stun,duration(v,spells.Awrs));
      this.deal(u,v,s.DataA);hit=true;
    }
    if(hit)this.use(u,code,u,code==='Awrs'?spells.Awrs.Cool:1);
    return hit;
  }
  cast(u:Unit,target:Unit|undefined,chase:boolean,focused:boolean){
    const pet=u.pet!;
    if(pet.hidden||pet.busy>pet.clock+1e-8)return true;
    if(u.silence||u.morph)return false;
    const forced=focused?target:undefined;
    if(focused&&!target)return false;
    for(const code of pet.profile.skills){
      if(!this.ready(u,code))continue;
      switch(code){
        case 'A00D':{
          if(!chase||u.rooted||!target||!canTarget(target))break;
          const s=spells.A00D,d=distance(u,target),travel=Math.min(s.DataA,gap(u,target));
          if(travel<s.DataB||d<=0)break;
          const end={x:u.x+(target.x-u.x)*travel/d,z:u.z+(target.z-u.z)*travel/d};
          this.use(u,code,end);
          u.x=end.x;u.z=end.z;
          return true;
        }
        case 'Awrs':case 'ANpi':case 'A031':
          if(this.field(u,code))return true;
          break;
        case 'Atsp':{
          const s=spells.Atsp;
          const v=this.nearest(u,s.Area,forced,v=>!v.stun);
          if(!v)break;
          v.stun=duration(v,s);
          this.use(u,code,v,s.DataB);
          return true;
        }
        case 'Aasl':{
          for(const v of this.battle.units)if(canTarget(v)&&this.shared(u.zone,v.zone)&&distance(u,v)<=spells.Aasl.Area)v.tornadoSlow=.5;
          pet.ready.set(code,pet.clock+.25);
          break;
        }
        case 'ACif':case 'ACd2':
          if(this.support(u,code))return true;
          break;
        case 'ACff':{
          const s=spells.ACff,v=this.nearest(u,s.Rng,forced,v=>!v.faerieFire);
          if(!v)break;
          this.use(u,code,v);v.faerieFire=duration(v,s);
          return true;
        }
        case 'Avng':if(this.raise(u))return true;break;
        case 'Ambd':{
          const s=spells.Ambd,v=this.nearest(u,s.Rng,forced,v=>v.mana>0);
          if(!v)break;
          const amount=Math.min(v.mana,s.DataA);
          this.use(u,code,v);v.mana-=amount;this.deal(u,v,amount);
          return true;
        }
        case 'Apxf':{
          const s=spells.Apxf,v=this.nearest(u,s.Area,forced,v=>!this.burns.has(v));
          if(!v)break;
          this.use(u,code,v);this.deal(u,v,s.DataA);
          if(v.hp)this.burns.set(v,{caster:u,left:duration(v,s),next:1});
          return true;
        }
        case 'Abu2':case 'Abu3':case 'A01Q':
          // Duck out of danger briefly. An explicit attack order takes priority.
          if(!focused&&target&&u.hp<u.max*.25&&(code!=='A01Q'||gap(u,target)>spells.Auco.Rng)){
            this.use(u,code,u,10);
            pet.hidden=true;pet.busy=pet.clock+spells[code].Dur;
            return true;
          }
          break;
        case 'Auco':{
          const s=spells.Auco;
          if(!target||!canTarget(target)||gap(u,target)>s.Rng)break;
          this.use(u,code,target);
          for(const v of this.battle.units){
            if(!canTarget(v)||!this.shared(u.zone,v.zone))continue;
            const d=distance(v,target);
            if(d<=s.DataC)this.deal(u,v,d<=s.DataA?s.DataB:s.DataD);
          }
          u.hp=0;return true;
        }
      }
    }
    return false;
  }
  onHit(u:Unit,target:Unit,base:number){
    const roll=(percent:number)=>this.battle.rng.float()*100<percent;
    for(const code of u.pet!.profile.skills){
      switch(code){
        case 'ACct':
          if(!roll(spells.ACct.DataA))continue;
          base*=spells.ACct.DataB;break;
        case 'ACce':
          for(const v of this.battle.units)if(v!==target&&canTarget(v)&&this.shared(u.zone,v.zone)&&distance(v,target)<=spells.ACce.Area)
            this.deal(u,v,base*spells.ACce.DataA);
          break;
        case 'ACbh':
          if(!roll(spells.ACbh.DataA))continue;
          target.stun=Math.max(target.stun,spells.ACbh.Dur);base+=spells.ACbh.DataC;break;
        case 'Afr2':target.chill=Math.max(target.chill,duration(target,spells.Afr2));break;
        case 'Afbb':{
          const lost=Math.min(target.mana,target.row.STR?spells.Afbb.DataC:spells.Afbb.DataA);
          if(!lost)continue;
          target.mana-=lost;base+=lost;break;
        }
        case 'AIll':
          if(!roll(spells.AIll.DataB))continue;
          target.chill=Math.max(target.chill,duration(target,spells.AIpg));base+=spells.AIll.DataA;break;
        case 'A032':case 'Alit':break;
        default:continue;
      }
      this.signal(u,code,target);
    }
    return base;
  }
}
