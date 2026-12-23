import {Campaign} from './campaign.js';
import type {Difficulty} from './difficulty.js';
import {damage,type Armor,type Attack} from './combat-rules.js';
import {heroPower} from './hero-power.js';
import {source} from './campaign-source.js';
import {names,type Id,type Pair} from './dual.js';
import {heroRows,palette,helper,type Skill} from './hero-skills.js';
import {spells} from './hero-catalog.js';
import {SeededRng} from './core/seeded.js';
import * as world from './world.js';
import {edgeDistance,inReach,unitsPerMetre,within,type Weapon} from './range.js';
import {SummonSkills,summonMagic,summonedUnit,type SummonMagic,type SummonCast} from './summon-skills.js';
import {summonSpells} from './summon-source.js';

const attacks:Record<string,Attack>={hero:'Hero',pierce:'Piercing',normal:'Normal',chaos:'Chaos',magic:'Magic',siege:'Siege'};
const defenses:Record<string,Armor>={hero:'Hero',small:'Light',medium:'Medium',large:'Heavy',fort:'Fortified',none:'Unarmored',divine:'Divine'};
type Row={HP:number,manaN?:number,collision:number,def?:number,defType:string,level?:number,spd?:number,rangeN1?:number,acquire?:number,weapTp1?:Weapon['type'],
  atkType1?:string,cool1?:number,dmgplus1?:number,dice1?:number,sides1?:number,bountyplus?:number,bountydice?:number,
  bountysides?:number,STR?:number,AGI?:number,INT?:number,Primary?:string};
const rows:Readonly<Record<string,Row>>=heroRows;
// Keep existing combat templates and art separate from the rank-specific
// summoned unit IDs used to look up the unit's own spells and mana.
const companionTypes:Record<string,string>={
  A00Y:'light',A01U:'trap',A01X:'ward',Arsw:'ward',ANwm:'spirit',ANsg:'bear',ACs7:'wolf',
  ANsw:'hawk',A035:'frost',AUcb:'beetle',ANto:'tornado',ACs8:'spirit',
  A00J:'portal',A04Y:'owl',AHpx:'phoenix',AEsv:'spirit',A01P:'infernal',AUin:'infernal'
};
function companionRow(code:string):Row{
  const fixed=['pet:trap','pet:ward','pet:portal','pet:light'].includes(code);
  const melee=['pet:bear','pet:wolf','pet:beetle','pet:infernal','pet:earth','pet:fire'].includes(code);
  return {...source.units.hwat,spd:fixed?0:320,acquire:fixed?650:800,
    rangeN1:melee?100:fixed?650:450,weapTp1:melee?'normal':'missile'};
}
type Point={x:number,z:number};
const range=(a:Point,b:Point)=>Math.hypot(b.x-a.x,b.z-a.z)*unitsPerMetre;
const turn=(a:Point,b:Point)=>Math.atan2(a.x-b.x,a.z-b.z);
const pose=(x:number,z:number)=>({x,z,yaw:0,hurt:0,attack:0,moving:false,hp:1,visible:true});
const buildings=['hcas','uzg1','unpl','ndt2'];
const bosses:Record<string,[number,number]>={Hmbr:[30,2000],H001:[15,500],H003:[15,500],E000:[20,3000],E001:[20,3000]};
const enemySkills=source.enemySkills;
const lightningRanks=[enemySkills.A051,enemySkills.A052,enemySkills.A053,enemySkills.A054];
const dragonSpawns=source.dragonSpawns.map(world.project);
const darkGuards=['Ubal','Nbbc','Eevi','Hapm'];
export const unitName:Record<string,string>={...names,uzg1:'Tháp hồn',unpl:'Necropolis',ndt2:'Tháp băng',Nmag:'Magtheridon',
  Uear:'Death Knight',Othr:'Far Seer',Ekgg:'Keeper of the Grove',Hlgr:'Paladin',
  n00V:'Silent Assassin I',n00T:'Silent Assassin II',n00U:'Silent Assassin III',n00R:'Silent Assassin IV',n00S:'Silent Assassin V',
  Hmbr:'Muradin',H001:'Ramero',H003:'Baristol',E000:'Linh thú',E001:'Quỷ băng',nrvd:'Death Revenant',
  nmgd:'Magnataurus',ugho:'Ghoul',ucry:'Crypt Fiend',ogru:'Grunt',ohun:'Headhunter',uktn:"Kel’Thuzad",nnsw:'Naga Siren',nwat:'Sentry'};
function make(code:string,x:number,z:number,zone:string,ally=false){
  const row=code.startsWith('pet:')?companionRow(code):rows[code]!;
  const [level,bonus]=bosses[code]??[row.level,row.STR];
  const str=ally&&code==='Hmbr'?5000:bonus;
  const hp=row.HP+(str?25*str:0);
  return {...pose(x,z),code,zone,row,level,hp,max:hp,armor:(row.def??0)+(str?5+.1*(bosses[code]?str:row.AGI??0):0),
    bonus:bosses[code]?str!:str?(row.Primary==='INT'?row.INT!:row.Primary==='AGI'?row.AGI!:str):0,cd:0,structure:buildings.includes(code),
    wave:0,slot:0,ally,summon:false,ethereal:0,marked:0,stun:0,morph:0,hexed:false,silence:0,chill:0,rooted:0,weakened:0,reduction:0,armorLoss:0,
    lifetime:undefined as Campaign['summons'][number]|undefined,
    pet:undefined as SummonMagic|undefined,innerFire:0,faerieFire:0,tornadoSlow:0,
    mana:row.manaN??10*(row.INT??0),owner:undefined as Id|undefined,yaw:Math.PI,charges:0,
    laneRank:0,spellCd:0,ultimateCd:0,ward:0,tranquility:0,
    auraSpeed:0,auraRate:0,auraArmor:0,auraDamage:0,auraRegen:0,invincible:0,animated:0};
}
type Unit=ReturnType<typeof make>;
const dt=1/30;
const clamp=(n:number,a:number,b:number)=>Math.min(Math.max(n,a),b);
const speed=(u:Unit)=>u.row.spd?u.row.spd/unitsPerMetre:0;
const lane=(index:number)=>'lane'+index;
const field=(zone:string)=>zone==='home'||zone.startsWith('lane')||zone==='survival';
const shared=(a:string,b:string)=>a===b||field(a)&&field(b);
type Origin={skill?:Skill,caster?:Id,basic?:{from:Point,form:string,proc:string,leech:boolean}};
type Cast={caster:Id,skill:Skill,from:Point,to:Point,area:number,recipients?:Point[]};
type Pulse=Origin & {point:Point,area:number,damage:number,every:number,left:number,next:number,limit?:number,hostile?:boolean,
  follow?:boolean,drain?:Unit,direction?:Point,victim?:Unit,stun?:number,percent?:boolean};
export class Battle {
  game:Campaign;
  rng=new SeededRng(333);
  player=pose(0,0);
  castle=make('hcas',world.castle.x,world.castle.z,'home',true);
  readonly guards=world.roads.map(({base})=>{
    const angle=turn(this.castle,base);
    const radius=(this.castle.row.collision+source.units.uzg1.collision)/unitsPerMetre;
    const tower=make('uzg1',this.castle.x-radius*Math.sin(angle),this.castle.z-radius*Math.cos(angle),'home',true);
    tower.code='guardTower';
    tower.row={...tower.row,rangeN1:600,dmgplus1:65};
    return tower;
  });
  units:Unit[]=[this.castle,...this.guards];
  effects:(Origin & {x:number,z:number,amount:number,spell:boolean,unit:Unit,attacker:Unit|undefined})[]=[];
  casts:Cast[]=[];
  monstersKilled=0;
  skillKills=0;
  readonly killsBySkill=new Map<Skill,number>();
  summonCasts:SummonCast[]=[];
  private petSkills=new SummonSkills(this,shared,(caster,victim,amount)=>
    this.hit(victim,amount,'Spells',caster,caster.owner?{caster:caster.owner}:undefined));
  defense:{caster:Id,blocked:boolean}|undefined;
  private pulses:Pulse[]=[];
  private fallen:{code:string,x:number,z:number,time:number}[]=[];
  get areas(){return this.pulses;}
  private previousSide:Campaign['side']=null;
  private save:Point={x:0,z:0};
  private life=new Map<string,number>();
  private oldStage='';
  private lastRoad=0;
  get portal(){return world.gates[Number(this.player.x>0)]!;}
  private version=0;
  private rescue=0;
  private fire=0;
  get attackCooldown(){return this.fire;}
  private focus:Unit|undefined;
  private selected:Unit|undefined;
  private pursuit:Unit|undefined;
  flash=0;
  flashOwner:Id|undefined;
  tint=0;
  private flashCast(color:number){this.flashOwner=this.hero.id;this.flash=.55;this.tint=color;}
  private summoned=new Map<Campaign['summons'][number],Unit>();
  order:'auto'|'follow'|'hold'|'move'|'attack'='auto';
  destination:Point|undefined;
  private priority:Unit|undefined;
  private mobile(u:Unit){return u.hp>0&&this.point(u)&&speed(u)>0&&u.code!=='ohwd';}
  remoteSquad?:Unit[];
  get squad(){return this.remoteSquad?? [...this.summoned.values()].filter(u=>this.mobile(u));}
  command(mode:'auto'|'follow'|'hold'|Point){
    if(this.game.online){this.game.online.act('command',typeof mode==='string'?mode:{x:mode.x,z:mode.z});return}
    if(this.game.locked||!this.squad.length)return;
    this.priority=undefined;this.destination=undefined;
    if(typeof mode==='string')this.order=mode;
    else{
      const point=this.confine(mode.x,mode.z);
      const target=this.visible().filter(u=>!u.ally&&u.code!=='Hmbr'&&(!u.structure||!this.game.protectedStructures))
        .sort((a,b)=>range(point,a)-range(point,b))[0];
      if(target&&range(point,target)<=110){
        this.priority=target;this.order='attack';this.destination=target;
      }else{this.order='move';this.destination=point;}
    }
  }
  private flame=0;
  private bossPending=0;
  private rainCooldown=0;
  private tick=0;
  constructor(pair?:Pair,readonly difficulty:Difficulty='normal',random=false){
    this.game=new Campaign(pair,difficulty,random);
    this.game.lightning=()=>this.chainLightning();
    this.game.banish=()=>{
      const target=this.selectedTarget??this.target(800);
      if(!target||target.structure||!within(this.gap(target),800)||this.mp<50)return false;
      this.hero.spent+=50;target.ethereal=15;return true;
    };
    this.populate();
  }
  get hero(){return this.game.dual.active;}
  get weapon(){return this.hero.form?.weapon??this.hero.weapon;}
  get facing(){
    const goal=this.pursuit??(this.player.attack>0?this.focus:undefined);
    return goal?turn(this.player,goal):this.player.yaw;
  }
  get power(){return this.powerFor(this.hero);}
  powerFor(h:Battle['hero']){
    const p=heroPower(h,this.game.gear);
    if(this.game.gear.has('I000'))p.armor+=500;
    if(this.game.armor)p.armor+=100;
    if(h.shield)p.armor+=h.id==='Hamg'?source.skills.A02Y.ranks[0].DataB:h.shieldArmor;
    for(const [i,s] of h.skills.entries()){
      const n=h.rank(i),r=s.ranks[n-1];
      if(!r||!s.passive)continue;
      const a=r.DataA??0,b=r.DataB??0,c=r.DataC??0;
      switch(s.code){
        case 'A00N':p.str+=a;p.agi+=b;p.int+=c;p.hp+=25*a;p.mana+=10*c;p.armor+=.1*b;p.damage+=b;break;
        case 'AHad':p.armor+=a;break;
        case 'A008':case 'A01H':case 'AUts':case 'A03D':p.armor+=c;break;
        case 'A004':case 'A045':p.damage*=1+(helper(s.code,n)?.DataA??0);break;
        case 'AEar':case 'A029':p.damage*=1+a;break;
        case 'AOae':p.speed*=1+a;p.cool/=1+b;break;
        case 'AUav':case 'A005':p.leech+=a;break;
        case 'A01I':case 'A028':case 'AEev':p.evasion+=a;break;
        case 'ANdb':case 'Acdb':p.evasion+=r.DataD??.1*n;break;
        case 'AUau':p.speed*=1+a;p.regen+=b;break;
        case 'A034':p.regen+=p.hp*(helper(s.code,n)?.DataA??0);break;
        case 'A03Y':p.regen+=helper(s.code,n)?.DataA??0;break;
        case 'A00B':p.damage+=spells.AItn.ranks[0].DataA;break;
      }
    }
    if(h.wind)p.speed*=1+(h.ability('AOwk')?.DataB??0);
    if(h.boost)p.damage+=h.bonus;
    if(h.innerFire){p.damage*=1+summonSpells.ACif.DataA;p.armor+=summonSpells.ACif.DataB;}
    if(h.guard&&h.id==='H009'){const phase=h.ability('A03K');p.speed*=1+(phase?.DataA??0);p.cool/=1+(phase?.DataB??0);}
    p.evasion=Math.min(.9,p.evasion);
    return p;
  }
  get hp(){return Math.max(0,this.power.hp-this.hero.wounds);}
  get mp(){return Math.max(0,this.power.mana-this.hero.spent);}
  get zone(){
    const g=this.game;
    if(g.side)return 'special';
    if(g.room==='lane')return lane(g.lane);
    return g.room==='final'?'home':g.room;
  }
  get bounds(){return world.mapBounds(this.game.side?.id);}
  private confine(x:number,z:number){
    const r=this.bounds;
    const top=!this.game.side&&this.game.room!=='boss'?world.bossEdge:r.top;
    return {x:clamp(x,r.left,r.right),z:clamp(z,top,r.bottom)};
  }
  private point(u:Unit){return shared(u.zone,this.zone);}
  visible(){return this.units.filter(u=>u.hp>0&&this.point(u));}
  gap(u:Unit){return edgeDistance(this.player,u,this.weapon.radius,u.row.collision);}
  private enemy(u:Unit){return u.hp>0&&!u.ally&&this.point(u);}
  target(reach=Infinity){
    let best=Infinity,found:Unit|undefined;
    for(const u of this.units){
      if(!this.enemy(u))continue;
      const d=this.gap(u);
      if(d<best&&within(d,reach)){best=d;found=u;}
    }
    return found;
  }
  get selectedTarget(){
    const u=this.selected;
    if(u&&(!this.enemy(u)||!this.units.includes(u)||!this.hero.alive))this.selected=undefined;
    return this.selected;
  }
  selectTarget(u?:Unit){
    if(this.game.online){this.game.online.act('target',(u as {id?:number})?.id);return}
    this.selected=u&&this.enemy(u)&&this.units.includes(u)?u:undefined;
    if(this.selected&&within(this.gap(this.selected),this.weapon.attack))this.strike(this.selected);
  }
  // Keep explicit orders separate from the short-lived animation focus.
  displayTarget(){
    const selected=this.selectedTarget;
    if(selected)return selected;
    return this.focus&&this.fire>0&&this.enemy(this.focus)&&this.units.includes(this.focus)?this.focus:this.target(1600);
  }
  burnRemaining(u:Unit){return this.petSkills.burnRemaining(u);}
  armorAura(u:Unit){
    const debuff=this.hero.ability('A00P');
    return debuff&&!u.structure&&range(this.player,u)<=(debuff.Area??900)?debuff.DataA??0:0;
  }
  private spawn(code:string,x:number,z:number,zone:string,ally=false,laneRank=0){
    const u=make(code,x,z,zone,ally);
    const g=this.game,r=g.rules;
    if(!ally){
      let stat=0;
      if(code==='Nmag'){
        stat=g.bossStat;u.level=25;u.charges=r.ankhs;
      }else if(laneRank){
        stat=laneRank*(25+r.value*25);
        u.level=[1,2,4,7][laneRank-1]!;
        u.laneRank=laneRank;
      }else if(r.extreme){
        if(code==='E000'||code==='E001')stat=u.bonus+(r.value-1)*500;
        if(code==='H001'||code==='H003'||darkGuards.includes(code))stat=u.bonus+r.value*500;
      }
      if(stat){
        u.bonus=stat;u.hp=u.max=u.row.HP+25*stat;
        u.armor=(u.row.def??0)+5+.1*stat;
        u.mana=code==='Nmag'?3800:(u.row.manaN??0)+10*stat;
      }
    }
    this.units.push(u);return u;
  }
  team?:Battle[];
  private populate(){
    if(!this.team||this.team[0]===this)this.populateWorld();
    else {this.oldStage=this.game.stage;this.previousSide=this.game.side;}
    this.populateSummons();
  }
  private populateWorld(){
    const g=this.game;
    if(this.oldStage!==g.stage){
      this.oldStage=g.stage;
      if(g.stage==='survival'){
        world.ice.forEach((p,i)=>this.spawn('ndt2',p.x,p.z,'survival').slot=i);
      }
      if(g.stage==='boss'){
        this.units=this.units.filter(u=>u.wave||u===this.castle);
        this.spawn('Nmag',world.boss.x,world.boss.z,'boss');
      }
    }
    if(g.stage==='lane')g.lanes.forEach((l,i)=>{
      if(!l.gates||this.units.some(u=>u.zone===lane(i)&&u.structure))return;
      const {base,towers}=world.roads[i]!;
      if(l.alive)this.spawn('unpl',base.x,base.z,lane(i));
      for(const p of towers.slice(l.towers))this.spawn('uzg1',p.x,p.z,lane(i));
    });
    let siegeIndex=0;
    for(const t of g.troops.splice(0)){
      const zone=t.lane>=0?lane(t.lane):t.code==='u000'||t.code==='n000'?'survival':'home';
      for(let i=0;i<t.count;i++){
        if(t.arrival){
          const ambush=t.arrival==='ambush';
          const center=ambush?(g.side||!this.hero.alive?this.castle:this.player):dragonSpawns[i%2]!;
          const angle=i*2.4,radius=ambush?1.5+Math.sqrt(i)*.55:Math.sqrt(i)*.8;
          const u=this.spawn(t.code,center.x+Math.cos(angle)*radius,center.z+Math.sin(angle)*radius,zone);
          u.yaw=turn(u,ambush?center:this.castle);
          continue;
        }
        const x=t.code==='u000'?-3+i%5*.6:t.code==='n000'?3-i%5*.6:((i%6)-2.5)*1.39;
        const siege=zone==='home'&&!t.wave;
        const p=t.lane>=0?world.roads[t.lane]!.spawn:zone==='survival'?world.survival[Number(t.code==='n000')]!:
          world.waves[siege?siegeIndex%4:(t.wave-1)%4]!;
        const side=Math.abs(p.x)>Math.abs(p.z-world.castle.z);
        const depth=siege?Math.floor(siegeIndex/32)*1.6:Math.floor(i/6);
        const offset=siege?(Math.floor(siegeIndex++/4)%8-3.5)*1.5:x;
        const u=this.spawn(t.code,p.x+(side?depth*Math.sign(p.x):offset),p.z+(side?offset:depth*Math.sign(p.z-world.castle.z)),zone,false,t.heroLevel);
        u.yaw=turn(u,this.castle);
        u.wave=t.wave;
      }
    }
    if(this.previousSide!==g.side){
      for(const u of this.units)if(u.zone==='special'&&(u.code==='E000'||u.code==='E001')&&u.hp>0)this.life.set(u.code,u.hp);
      this.units=this.units.filter(u=>u.zone!=='special');
      this.previousSide=g.side;
      if(g.side?.id===5)for(let i=1;i<8;i++)g.side.foes[i]=source.images[this.rng.integer(0,source.images.length-1)]!;
    }
    if(g.side){
      const {foes,id}=g.side;
      let i=this.units.filter(u=>u.zone==='special'&&u.hp&&!u.ally).length;
      for(;i<foes.length;i++){
        const code=foes[i]!;
        const p=world.arenas[id]!;
        const u=this.spawn(code,p.x+(foes.length===1?0:(i%4-1.5)*1.85),p.z-3-Math.floor(i/4)*2,'special');
        u.hp=this.life.get(code)??u.max;
        if(id===4||id===5){
          const p=this.power,k=id===4?4:2;
          u.max=u.hp=u.row.HP+25*k*p.str;
          u.armor=(u.row.def??0)+5+.1*k*p.agi+(g.rules.extreme?enemySkills.A01Y[0].DataA:0);
          u.bonus=k*(u.row.Primary==='STR'?p.str:u.row.Primary==='INT'?p.int:p.agi);
          u.level=this.hero.level;
        }
      }
    }
  }
  private populateSummons(){
    const g=this.game;
    for(const [s,u] of this.summoned){
      const index=g.summons.indexOf(s);
      if(index>=0&&u.hp>0&&(!s.parent||g.summons.includes(s.parent)))continue;
      if(index>=0)g.summons.splice(index,1);
      u.hp=0;this.summoned.delete(s);
    }
    if(!this.summoned.size||this.priority&&!this.enemy(this.priority)){
      this.order='auto';this.destination=this.priority=undefined;
    }
    for(const s of g.summons)if(!this.summoned.has(s)){
      if(s.parent&&!g.summons.includes(s.parent)){s.left=0;continue;}
      const u=this.spawn(s.code,s.x??this.player.x+1,s.z??this.player.z-1,this.zone,true);
      // Item summons can have no owner, and stationary wards are outside the squad.
      u.summon=true;u.lifetime=s;u.owner=s.owner;u.bonus+=s.bonus??0;
      u.pet=summonMagic(s);
      if(u.pet)u.mana=u.pet.profile.mana;
      u.yaw=this.player.yaw;
      if(s.damage!==undefined){
        u.row={...u.row,dmgplus1:s.damage,dice1:0,cool1:u.row.cool1!/(1+(s.rate??0))};
        u.bonus=0;
      }
      this.summoned.set(s,u);
    }
  }
  private roll(row:Row){return this.rng.damageDice(row.dmgplus1??0,row.dice1??0,row.sides1??1);}
  private applyHit(u:Unit,dmg:number,spell=false,attacker?:Unit,origin?:Origin){
    const amount=Math.min(u.hp,dmg);
    if(amount<=0)return;
    u.hp-=amount;
    u.hurt=1;
    if(!u.hp&&!u.charges&&!u.ally&&!u.structure)this.petSkills.fallen(u);
    if(!u.hp&&this.game.rules.extreme&&u.zone.startsWith('lane')&&!u.ally&&!u.structure&&!u.row.STR&&!u.animated){
      this.fallen.push({code:u.code,x:u.x,z:u.z,time:this.game.time});
      if(this.fallen.length>48)this.fallen.shift();
    }
    if(this.point(u)){
      const hit={x:u.x,z:u.z,amount,spell,unit:u,attacker};
      this.effects.push(origin?.caster?{...hit,caster:origin.caster,...(origin.skill?{skill:origin.skill}:{}),
        ...(origin.basic?{basic:origin.basic}:{})}:hit);
    }
  }
  private hit(u:Unit,base:number,kind:Attack,attacker?:Unit,origin?:Origin){
    const g=this.game;
    if(u.hp<=0||u.ally||g.ended||u.code==='Hmbr'||(u.structure&&g.protectedStructures))return 0;
    if(u.invincible||u.animated||g.rules.extreme&&u.code==='H003'&&kind!=='Spells'&&this.rng.float()<enemySkills.AEev[3].DataA)return 0;
    const aura=this.armorAura(u);
    const dmg=damage(base,kind,defenses[u.row.defType]!,u.armor+u.auraArmor+aura-(u.weakened?u.armorLoss:0)-
      (u.faerieFire?summonSpells.ACff.DataA:0),u.ethereal>0);
    this.applyHit(u,dmg,kind==='Spells',attacker,origin);
    if(u.hp>0)return dmg;
    if(u.charges>0){u.charges--;u.hp=u.max;g.notice('Ankh · Magtheridon còn '+u.charges+' lượt');return dmg;}
    if(u.marked>0)g.summons.push({code:'n00K',left:800});
    if(u.code==='Nmag'){g.bossEvent('death');this.bossPending=30;}
    if(u.zone==='special'){
      const index=g.side?.foes.indexOf(u.code)??-1;
      g.defeatSide(index);
    }
    if(u.code==='unpl'||u.code==='uzg1'||u.code==='ndt2')g.structure(u.code,u.slot,Number(u.zone.slice(4)));
    if(u.level)g.gainXp(u.level,!!u.row.STR);
    if(u.row.bountyplus!==undefined)g.gear.gold+=this.rng.damageDice(u.row.bountyplus,u.row.bountydice??0,u.row.bountysides??1);
    const before=g.kills;
    g.countKill(!!u.wave);
    if(g.kills>before&&!u.structure){
      this.monstersKilled++;
      // Credit the skill that dealt the final hit, including a pulse after Tab.
      if(origin?.skill){
        this.skillKills++;
        this.killsBySkill.set(origin.skill,(this.killsBySkill.get(origin.skill)??0)+1);
      }
    }
    return dmg;
  }
  strike(manual?:Unit){
    if(this.game.locked||this.fire>0)return false;
    const weapon=this.weapon,row=heroRows[this.hero.id],u=manual??this.target(weapon.acquire);
    if(!u||!this.enemy(u)||(manual&&!this.units.includes(u)))return false;
    if(!inReach(this.gap(u),weapon,!manual)){
      if(manual)this.game.notice('Ngoài tầm đánh · '+Math.ceil(this.gap(u))+' / '+weapon.attack);
      return false;
    }
    if(u.structure&&this.game.protectedStructures)return false;
    this.focus=u;
    const p=this.power;
    this.flashCast(palette[this.hero.id]);
    this.player.attack=1;this.fire=p.cool/(this.hero.frenzy?3:1);
    if(this.game.gear.has('odef')&&!u.structure)u.marked=3;
    const h=this.hero;
    let raw=(this.roll(row)+p.damage)*(h.frenzy?3:1);
    // The renderer consumes these results after all fixed steps for this frame.
    // Never roll a second time for an effect, or sample the newly selected hero.
    const basic={from:{x:this.player.x,z:this.player.z},form:h.form?.code??'',proc:'',leech:p.leech>0&&h.wounds>0};
    if(h.wind>0){raw+=h.ability('AOwk')?.DataC??0;h.wind=0;basic.proc='AOwk';}
    h.revealed=2;
    if(!u.structure)for(const [i,skill] of h.skills.entries()){
      const v=skill.ranks[h.rank(i)-1];
      if(!v||!skill.passive)continue;
      const a=v.DataA??0,b=v.DataB??0,c=v.DataC??0;
      const origin={caster:h.id,skill};
      switch(skill.code){
        case 'AOcr':case 'A000':case 'ANdb':case 'Acdb':
          if(this.rng.float()*100<a){raw*=b;basic.proc=skill.code;}break;
        case 'A011':case 'AHbh':
          if(this.rng.float()*100<a){u.stun=v.Dur??1;raw=raw*(b||1)+c;basic.proc=skill.code;}break;
        case 'A00F':{const lost=Math.min(u.mana,a);u.mana-=lost;raw+=lost*b;if(lost)basic.proc=skill.code;break;}
        case 'A020':case 'ANic':
          if(skill.code==='A020')u.chill=v.Dur??3;
          this.pulses.push({...origin,victim:u,point:u,left:v.Dur??2,damage:a||b,area:50,every:1,next:1});break;
        case 'A055':case 'A00W':case 'ANca':{
          const cleave=skill.code==='ANca';
          if(!cleave&&this.rng.float()*100>=a)break;
          for(const enemy of this.visible())if(!enemy.ally&&!enemy.structure&&enemy!==u&&range(enemy,u)<=(v.Area??c))
            this.hit(enemy,cleave?raw*a:b,'Spells',undefined,origin);
          break;
        }
      }
    }
    const amount=this.hit(u,raw,attacks[row.atkType1]!,undefined,{caster:h.id,basic});
    h.wounds=Math.max(0,h.wounds-p.leech*amount);
    return true;
  }
  cast(slot:number){
    const g=this.game,h=this.hero,skill=h.skills[slot];
    if(!skill||g.locked)return;
    const {code,kind}=skill,rank=h.rank(slot),v=skill.ranks[rank-1];
    if(h.level<skill.reqLevel)return g.notice('Mở ở cấp '+skill.reqLevel);
    if(!v)return g.notice('Mở bảng Tướng để học '+skill.name);
    if(skill.passive)return g.notice(skill.name+' · Nội tại');
    if(h.immolation===code){h.immolation='';return g.notice(skill.name+' · Tắt');}
    if(code==='A02M'&&h.form?.code===code){h.form=undefined;return g.notice(skill.name+' · Tắt');}
    if((h.cooldowns.get(code)??0)>0)return g.notice('Phép đang hồi');
    if(this.mp<v.Cost)return g.notice('Cần '+v.Cost+' mana');

    const reach=v.Rng||((kind==='volley'&&v.Area)||800);
    const enemies=this.visible().filter(u=>!u.ally&&!u.structure&&u.code!=='Hmbr');
    const near=enemies.filter(u=>this.gap(u)<=reach).sort((a,b)=>this.gap(a)-this.gap(b));
    const selected=this.selectedTarget;
    const requiresTarget=['bolt','chain','drain','stun'].includes(kind)||['A015','A036','A03C','ANfl','A02H'].includes(code);
    if(selected){
      const index=near.indexOf(selected);
      if(index>0)near.unshift(...near.splice(index,1));
      const groundSpell=kind==='storm'&&!['AEsf','A01M','ANmo','A00Q','A03O','AUls','A03G'].includes(code);
      if(index<0&&(requiresTarget||groundSpell||['nova','blast','wave'].includes(kind)||
        ['AOeq','A01U','A01X','Arsw','A00J'].includes(code))){
        return g.notice(enemies.includes(selected)?'Ngoài tầm kỹ năng · '+reach:'Kỹ năng không áp dụng cho mục tiêu này');
      }
    }
    const target=near[0];
    if(!target&&requiresTarget)
      return g.notice('Không có mục tiêu trong tầm '+reach);
    const from={x:this.player.x,z:this.player.z};
    const yaw=target&&range(from,target)>.001?turn(from,target):this.player.yaw;
    const direction={x:-Math.sin(yaw),z:-Math.cos(yaw)};
    const ahead=(d:number)=>({x:from.x+direction.x*d,z:from.z+direction.z*d});
    const cast:Cast={caster:h.id,skill,from,to:target?{x:target.x,z:target.z}:ahead(8),area:v.Area??250};
    const a=v.DataA??0,b=v.DataB??0,c=v.DataC??0,duration=v.Dur??0;
    const deal=(u:Unit,amount:number)=>this.hit(u,amount,'Spells',undefined,cast);
    const around=()=>enemies.filter(u=>range(cast.to,u)<=cast.area);
    const self=()=>{cast.to=from;};
    const pulse=(n:number,interval:number,amount:number,options:Partial<Pulse>={})=>{
      const every=Math.max(dt,interval);
      this.pulses.push({point:{...cast.to},area:cast.area,damage:amount,every,left:Math.max(1,Math.floor(n)),next:every,
        skill,caster:h.id,...options});
    };
    const summon=(unit:string,count:number,seconds:number,placed=false)=>{
      if(!placed)cast.to=this.confine(from.x+1,from.z-1);
      for(let i=0;i<count&&g.summons.length<32;i++){
        const {x,z}=this.confine(cast.to.x+(i%3-1)*Number(count>1)*1.25,cast.to.z-Math.floor(i/3));
        const bonus=unit===h.id?this.power.damage*(b||.65):unit.startsWith('pet:')?80*rank+this.power.damage:0;
        const fixed=code==='A00Y'?{damage:1500*rank,rate:rank}:code==='A01X'?{damage:1000*rank,rate:rank===1?.3:1}:{};
        g.summons.push({code:unit,unitId:summonedUnit(code,rank)??unit,owner:h.id,left:Math.ceil(seconds*10),x,z,bonus,...fixed});
        (cast.recipients??=[]).push({x,z});
      }
    };
    switch(code){
      case 'A00M':{
        self();h.wounds=Math.max(0,h.wounds-a);
        const wounded=this.visible().filter(u=>u.ally&&!u.structure&&u.hp<u.max&&range(from,u)<=cast.area);
        for(const ally of wounded.sort((u,v)=>range(from,u)-range(from,v)).slice(0,b-1)){
          ally.hp=Math.min(ally.max,ally.hp+a);
          (cast.recipients??=[]).push({x:ally.x,z:ally.z});
        }
        break;
      }
      case 'A01S':
        self();h.wounds=Math.max(0,h.wounds-10*a);
        for(const u of this.visible())if(u.ally&&!u.structure&&range(from,u)<=cast.area){
          if(u.hp<u.max)(cast.recipients??=[]).push({x:u.x,z:u.z});
          u.hp=Math.min(u.max,u.hp+10*a);
        }
        for(const u of around())deal(u,a);
        break;
      case 'A026':self();h.healing=a/duration;h.regenTime=duration;break;
      case 'A00H':self();for(const u of around()){
        u.weakened=duration;u.reduction=a;u.armorLoss=b;
        (cast.recipients??=[]).push({x:u.x,z:u.z});
      }break;
      case 'A010':self();h.cooldowns.clear();h.frenzy=duration;break;
      case 'AOwk':self();h.wind=duration;break;
      case 'A02J':case 'A03K':self();h.guard=duration;break;
      case 'A02Y':case 'AUfu':self();h.shield=a;h.shieldArmor=b;break;
      case 'A02N':case 'A012':case 'A03Q':{
        self();h.bonus=this.power.damage*a;h.boost=h.shield=duration;h.shieldArmor=b;
        if(code==='A02N'){h.healing=c;h.regenTime=duration;}break;
      }
      case 'AHav':case 'A03L':case 'A02M':case 'AEme':case 'A02W':
        self();h.transform(code,rank,code==='A02M'?Infinity:v.HeroDur??duration);break;
      case 'AHbz':case 'ANrf':pulse(a,v.Cast??1,b,{limit:v.DataF??Infinity});break;
      case 'A01B':case 'AHwe':summon(source.skills.AHwe.ranks[rank-1]!.UnitID,a,duration);break;
      case 'AOmi':case 'A00T':summon(h.id,a,duration);break;
      case 'A01F':
        for(const [i,element] of ['storm','earth','fire'].entries()){
          cast.to={x:from.x+1.6*(i-1),z:from.z-1};
          summon('pet:'+element,1,duration,true);
        }
        self();break;
      case 'AEsf':case 'A01M':case 'ANmo':case 'A00Q':case 'A03O':
        self();pulse(duration/b,b,a,{follow:true});break;
      case 'A04R':cast.to=ahead(16);cast.area=190;pulse(a,v.DataE??.2,c,{point:from,direction});break;
      case 'A022':case 'A00X':case 'A00S':case 'A02G':{
        const raw=spells[({A022:'A02D',A00X:'A00C',A00S:'A00O',A02G:'A02F'} as const)[code]].ranks[0];
        pulse(b,duration,raw.DataA,{stun:raw.Dur});break;
      }
      case 'A02U':case 'A006':pulse(duration,1,a,{percent:true});break;
      case 'A02T':case 'A02S':pulse(c,b,a,{stun:duration});break;
      case 'AOww':self();pulse(duration*2,.5,a/2,{follow:true,next:0});break;
      case 'AEim':case 'A017':self();h.immolation=code;h.auraTimer=0;break;
      case 'A01P':case 'AUin':
        for(const u of around()){u.stun=Math.max(u.stun,duration);deal(u,a);}
        summon('pet:infernal',1,b,true);break;
      case 'AUls':case 'A03G':self();pulse(duration,1,100*rank,{follow:true});break;
      case 'A013':case 'A03P':case 'Arsp':pulse(a,duration/a,c);break;
      case 'AOeq':pulse(duration,1,b);break;
      case 'Acdh':for(const u of around()){
        u.chill=duration;u.weakened=duration;u.reduction=b;u.armorLoss=0;
        (cast.recipients??=[]).push({x:u.x,z:u.z});
      }break;
      case 'ANsi':for(const u of around()){
        u.silence=Math.max(u.silence,duration);
        (cast.recipients??=[]).push({x:u.x,z:u.z});
      }break;
      case 'A023':case 'A03F':
        target!.hexed=code==='A03F';
        target!.morph=duration;target!.stun=Math.max(target!.stun,duration);break;
      case 'A00K':case 'A019':deal(target!,c);break;
      case 'A03T':deal(target!,a/2);break;
      case 'AEsh':
        target!.chill=duration;deal(target!,v.DataE??0);
        pulse(duration/(v.DataD||3),v.DataD||3,a,{victim:target!});break;
      case 'AEer':case 'ANdo':case 'A007':
        if(code==='AEer')target!.rooted=duration;
        else target!.silence=duration||8;
        if(code==='A007'){target!.weakened=duration;target!.reduction=c;target!.armorLoss=0;}
        pulse(duration||8,1,a,{victim:target!,next:0});break;
      case 'ANfa':case 'AHfa':case 'A038':case 'A03A':case 'A01J':case 'A03B':
      case 'A015':case 'A036':case 'A03C':{
        const row=heroRows[h.id],base=this.roll(row)+this.power.damage+a;
        if(code==='ANfa')target!.chill=duration;
        this.hit(target!,base,attacks[row.atkType1]!,undefined,cast);
        if(kind==='blast')for(const u of around())if(u!==target)deal(u,base*b);
        break;
      }
      default:switch(kind){
        case 'summon':{
          const placed=['A01U','A01X','Arsw','A00J'].includes(code);
          const count=['ACs7','ACs8','A00Y','A04Y'].includes(code)?b:a;
          summon('pet:'+companionTypes[code],Math.max(1,count),duration||60,placed);break;
        }
        case 'wave':{
          const length=(code==='AUim'?a:c||reach)/unitsPerMetre;
          cast.to=ahead(length);
          for(const u of enemies)if(this.onPath(u,from,direction,length,cast.area)){
            if(code==='AUim')u.stun=Math.max(u.stun,duration);
            if(code==='A04C')u.chill=duration;
            deal(u,code==='AUim'?c:a);
          }
          break;
        }
        case 'chain':{
          const remaining=new Set(enemies);
          let victim=target!;
          for(let i=0;i<b;i++){
            remaining.delete(victim);deal(victim,a*(1-c)**i);
            const next=[...remaining].filter(u=>range(u,victim)<=cast.area).sort((x,y)=>range(x,victim)-range(y,victim))[0];
            if(!next)break;
            victim=next;
          }
          break;
        }
        case 'volley':
          if(code==='ANfl'||code==='A02H'){for(const u of near.slice(0,b))deal(u,a);}
          else{self();for(const u of near)deal(u,a);}
          break;
        case 'quake':self();for(const u of around()){
          if(code==='AHtc')u.chill=duration;else u.stun=Math.max(u.stun,duration);
          deal(u,a);
        }break;
        case 'nova':for(const u of around()){u.chill=duration;deal(u,b+(u===target?a:0));}break;
        case 'drain':cast.area=reach;pulse(duration,1,a,{drain:target!});break;
        case 'stun':target!.stun=Math.max(target!.stun,duration);if(a)deal(target!,a);break;
        default:throw new Error('Unhandled skill '+code);
      }
    }
    this.focus=undefined;
    this.flashCast(skill.color);
    if(this.casts.length>=40)this.casts.shift();
    this.casts.push(cast);
    h.cooldowns.set(code,v.Cool);h.spent+=v.Cost;this.player.attack=1;h.revealed=2;
    g.notice(skill.name);
  }
  private onPath(u:Unit,from:Point,direction:Point,length:number,width:number){
    const x=u.x-from.x,z=u.z-from.z,dot=x*direction.x+z*direction.z;
    return dot>=0&&dot<=length&&Math.abs(x*direction.z-z*direction.x)*unitsPerMetre<=width+u.row.collision;
  }
  private allyTurn(u:Unit){
    if(u.code==='ohwd'){
      const aura=summonSpells.Aoar;
      if(range(this.player,u)<=aura.Area)this.hero.wounds=Math.max(0,this.hero.wounds-aura.DataA*this.power.hp*dt);
      return;
    }
    const reach=u.row.rangeN1;
    if(reach===undefined)return;
    const squad=this.order==='auto'?[]:this.squad;
    const slot=squad.indexOf(u),controlled=slot>=0;
    let anchor=controlled?(this.order==='follow'?this.player:this.order==='move'?this.destination:undefined):undefined;
    if(anchor&&squad.length>1){
      const columns=Math.min(5,squad.length);
      const left=clamp(anchor.x-(columns-1)*.6,this.bounds.left,this.bounds.right-(columns-1)*1.2);
      anchor={x:left+slot%columns*1.2,z:anchor.z+Math.floor(slot/columns)*(anchor.z>0?-1:1)};
    }
    if(anchor&&range(u,anchor)>(this.order==='follow'?120:32)){
      u.yaw=turn(u,anchor);this.move(u,anchor);return;
    }
    let target:Unit|undefined,best=Infinity;
    for(const enemy of this.units){
      if(enemy.ally||!enemy.hp)continue;
      if(controlled&&this.priority){
        if(enemy!==this.priority)continue;
      }else if(enemy.structure)continue;
      if(!shared(u.zone,enemy.zone))continue;
      const d=edgeDistance(u,enemy,u.row.collision,enemy.row.collision);
      // Castle has no acquire field in the SLK. It defends only within attack range.
      if(!(controlled&&this.priority)&&u.row.acquire!==undefined&&!within(d,u.row.acquire))continue;
      if(d<best){target=enemy;best=d;}
    }
    const chase=!controlled||this.order==='attack';
    if(u.pet&&this.petSkills.cast(u,target,chase,controlled&&!!this.priority))return;
    if(!target)return;
    if(u.code==='pet:trap'){
      if(best<=150){
        this.petSkills.signal(u,'A01W',u);
        for(const enemy of this.units)if(!enemy.ally&&!enemy.structure&&shared(enemy.zone,u.zone)&&range(enemy,u)<=250)
          this.hit(enemy,spells.A01W.ranks[0].DataB+u.bonus,'Spells',u,u.owner?{caster:u.owner}:undefined);
        u.hp=0;
      }
      return;
    }
    u.yaw=turn(u,target);
    if(!within(best,reach)){
      if(!u.structure&&chase)this.move(u,target);
    }else if(u.cd<=0){
      u.attack=1;u.cd+=u.row.cool1!;
      let base=(this.roll(u.row)+u.bonus)*(u.innerFire?1+summonSpells.ACif.DataA:1);
      if(u.pet&&!target.structure)base=this.petSkills.onHit(u,target,base);
      if(u===this.castle||u.code==='guardTower'||u.code==='Hmbr'){
        if(target.invincible||target.animated)return;
        this.applyHit(target,damage(base,attacks[u.row.atkType1!]!,defenses[target.row.defType]!,target.armor+target.auraArmor),false,u);
        if(!this.team&&!target.hp&&target.level)this.game.gainXp(target.level,!!target.row.STR);
      }else this.hit(target,base,attacks[u.row.atkType1!]!,u,u.owner?{caster:u.owner}:undefined);
    }
  }
  private move(u:Unit,goal:Point){
    if(!speed(u)||u.rooted>0)return;
    const d=range(u,goal)/unitsPerMetre;
    if(d<=0)return;
    const t=Math.min(1,speed(u)*(1+u.auraSpeed)*(u.ethereal>0?.5:1)*this.tempo(u)*dt/d);
    u.x+=(goal.x-u.x)*t;u.z+=(goal.z-u.z)*t;u.moving=true;
  }
  frostAura(u:Unit){
    const frost=this.hero.id==='Hjai'&&this.hero.alive&&this.point(u)?this.hero.ability('A02O'):undefined;
    return frost&&!u.structure&&!u.ally&&this.gap(u)<=(frost.Area??600)?frost.DataA??0:0;
  }
  private tempo(u:Unit){
    if(u.ally||u.structure)return 1;
    return Math.min(u.chill>0?.55:1,u.tornadoSlow?1+summonSpells.Aasl.DataA:1,1+this.frostAura(u));
  }
  private spellHit(amount:number){
    const g=this.game,h=this.hero;
    if(!h.alive||g.invulnerable||h.guard||h.form?.code==='AHav'||h.ability('A027')||g.antiMagic||g.gear.has('nspi'))return false;
    const shield=g.gear.slots.find(item=>item?.code==='spsh'&&!item.cooldown);
    if(shield){shield.cooldown=40;return false;}
    h.wounds+=damage(amount,'Spells','Hero',this.power.armor)*(h.ability('A02K')?.5:1);
    this.player.hurt=1;
    if(this.hp<=0)g.death();
    return true;
  }
  private chainLightning(){
    const g=this.game;
    const spell=lightningRanks[g.creepLevel-1]![0];
    if(g.locked||!this.spellHit(spell.DataA))return;
    this.flashCast(0x94bcff);
    g.notice('Sét dây chuyền · '+spell.DataA);
    const targets=this.visible().filter(u=>u.ally&&!u.structure&&!u.pet?.invulnerable&&!u.pet?.hidden)
      .sort((a,b)=>this.gap(a)-this.gap(b));
    for(const u of targets.slice(0,spell.DataB-1)){
      this.applyHit(u,damage(spell.DataA,'Spells',defenses[u.row.defType]!,u.armor),true);
    }
  }
  private darkAuras(){
    const s=enemySkills;
    const tier=this.game.stage==='lane'?this.game.powerUps:0;
    for(const u of this.units){
      u.auraArmor=u.auraRate=u.auraSpeed=u.auraDamage=u.auraRegen=u.invincible=0;
      if(tier&&!u.ally&&!u.structure&&field(u.zone)&&world.waves.some(p=>range(u,p)<=s.S000[0].Area)){
        u.auraSpeed=s.S000[0].DataA;u.auraRate=s.S000[0].DataB;
        if(tier>=2)u.auraDamage=s.A037[0].DataA;
        if(tier>=3)u.auraArmor=s.A01Y[0].DataA;
        if(tier>=4){u.auraSpeed+=s.A01Z[0].DataA;u.auraRegen=s.A01Z[0].DataB;}
      }
    }
    for(const h of this.units){
      if(!h.laneRank||!h.hp||h.morph)continue;
      const i=Math.min(h.laneRank-1,2);
      for(const u of this.units){
        if(u.ally||!u.hp||u.structure||!shared(h.zone,u.zone))continue;
        const d=range(h,u);
        if(h.ward&&d<=s.AOvd[0].Area)u.invincible=1;
        if(h.tranquility&&d<=s.AEtq[0].Area)u.auraRegen=s.AEtq[0].DataA;
        if(d>900)continue;
        if(h.code==='Uear'){
          u.auraSpeed=Math.max(u.auraSpeed,s.A018[i]!.DataA);
          u.auraRegen=Math.max(u.auraRegen,s.A018[i]!.DataB);
        }else if(h.code==='Othr'){
          u.auraSpeed=Math.max(u.auraSpeed,s.AOr2[i]!.DataA);
          u.auraRate=Math.max(u.auraRate,s.AOr2[i]!.DataB);
        }else if(h.code==='Ekgg'&&u.row.weapTp1!=='normal'){
          u.auraDamage=Math.max(u.auraDamage,s.A02Q[i]!.DataA);
        }else if(h.code==='Hlgr')u.auraArmor=Math.max(u.auraArmor,s.A02X[i]!.DataA);
      }
    }
  }
  private darkSpells(u:Unit,heroGap:number){
    const s=enemySkills;
    if(u.silence||u.morph||u.ward||u.tranquility)return;
    if(u.laneRank===4&&u.ultimateCd<=0){
      const ult=u.code==='Uear'?s.AUan[0]:u.code==='Hlgr'?s.AHre[0]:u.code==='Othr'?s.AOvd[0]:s.AEtq[0];
      if(u.mana>=ult.Cost){
        let used=false;
        if('DataA' in ult&&'Rng' in ult){
          let count=0;
          for(let i=this.fallen.length-1;i>=0&&count<ult.DataA;i--){
            const body=this.fallen[i]!;
            if(this.game.time-body.time>600||range(u,body)>ult.Area)continue;
            this.fallen.splice(i,1);
            const raised=this.spawn(body.code,body.x,body.z,u.zone);
            if(u.code==='Uear')raised.animated=s.AUan[0].Dur;
            count++;
          }
          used=count>0;
        }else if(u.hp<u.max*.65){
          if(u.code==='Othr')u.ward=s.AOvd[0].Dur;
          else u.tranquility=s.AEtq[0].Dur;
          used=true;
        }
        if(used){u.mana-=ult.Cost;u.ultimateCd=ult.Cool;return;}
      }
    }
    if(u.spellCd>0)return;
    const i=Math.min(2,u.laneRank-1);
    const spell=u.code==='H003'?s.AHhb[3]:u.code==='Uear'?s.AUdc[i]!:u.code==='Ekgg'?s.AEmb[i]!:
      u.code==='Othr'?s.AOhw[i]!:s.A02R[i]!;
    if(u.mana<spell.Cost)return;
    if(u.code==='Uear'||u.code==='Ekgg'){
      if(heroGap>spell.Rng)return;
      if(u.code==='Ekgg'){
        const burned=Math.min(this.mp,spell.DataA);
        if(!burned)return;
        if(this.spellHit(burned))this.hero.spent+=burned;
      }else this.spellHit(spell.DataA/2);
    }else{
      const wounded=this.units.filter(v=>!v.ally&&v.hp>0&&v.hp<v.max&&!v.structure&&shared(v.zone,u.zone)&&
        (u.code==='Othr'||u!==v)&&range(u,v)<=spell.Rng).sort((a,b)=>a.hp/a.max-b.hp/b.max);
      if(!wounded.length)return;
      for(const v of wounded.slice(0,'DataB' in spell?spell.DataB:1))v.hp=Math.min(v.max,v.hp+spell.DataA);
    }
    u.spellCd=spell.Cool;u.mana-=spell.Cost;
  }
  private enemyTurn(u:Unit){
    if(u.structure&&this.game.protectedStructures||u.code==='unpl'||!u.row.cool1)return;
    const g=this.game,player=this.player;
    const arena=u.zone==='special'||u.zone==='boss'||u.zone==='survival';
    const {rangeN1:reach,acquire}=u.row;
    if(reach===undefined||acquire===undefined)return;
    const gap=this.gap(u);
    const present=this.point(u)&&this.hero.alive;
    const seesHero=present&&!this.hero.veiled&&within(gap,acquire);
    if(u.laneRank||g.rules.extreme&&u.code==='H003'){
      this.darkSpells(u,present&&!this.hero.veiled?gap:Infinity);
      if(u.ward||u.tranquility)return;
    }
    if(u.code==='Nmag'&&present&&!u.silence){
      const r=source.rain;
      this.rainCooldown-=dt;
      if(gap<=r.Rng2&&this.rainCooldown<=0&&u.mana>=r.Cost2){
        this.rainCooldown=r.Cool2;u.mana-=r.Cost2;
        this.pulses.push({point:{x:player.x,z:player.z},hostile:true,area:r.Area2,
          damage:r.DataB2,every:r.Cast2,left:r.DataA2,next:r.Cast2});
        g.notice('Mưa lửa · Rời khỏi vùng đỏ');
      }
    }
    let victim:Unit|undefined;
    let distance=seesHero?gap:Infinity;
    let guard:Unit|undefined,nearest=Infinity;
    if(shared(u.zone,this.castle.zone))for(const tower of this.guards){
      if(tower.hp<=0)continue;
      const d=range(u,tower);
      if(d<nearest){guard=tower;nearest=d;}
    }
    for(const ally of this.units){
      if(ally===this.castle&&guard)continue;
      if(!ally.ally||ally.hp<=0||ally.code==='pet:light'||ally.code==='pet:trap'||ally.pet?.hidden||ally.pet?.invulnerable)continue;
      if(!shared(ally.zone,u.zone))continue;
      const d=edgeDistance(u,ally,u.row.collision,ally.row.collision);
      if(d<distance&&within(d,acquire)){victim=ally;distance=d;}
    }
    if(!victim&&!seesHero){
      if(u.structure)return;
      // Arena waves advance to the entrance until they detect the hero.
      if(arena&&!guard){if(present)this.move(u,u.zone==='special'?world.arenas[g.side!.id]!:u.zone==='boss'?world.boss:world.castle);return;}
    }
    const goal=victim??(seesHero?player:guard??this.castle);
    u.yaw=turn(u,goal);
    if(!within(distance,reach)||!within(distance,acquire)){
      this.move(u,goal);
      return;
    }
    if(u.cd>0||u.ethereal>0)return;
    const kind=attacks[u.row.atkType1!]!;
    let raw=(this.roll(u.row)+u.bonus)*(u.weakened?1-u.reduction:1)*(1+u.auraDamage);
    const survival=u.zone==='survival'&&g.rules.extreme;
    if(survival)raw*=1+enemySkills.ACac[0].DataA;
    if(u.code==='H001'&&g.rules.extreme&&this.rng.float()*100<enemySkills.AOcr[3].DataA)raw*=enemySkills.AOcr[3].DataB;
    const leech=(amount:number)=>{
      if(survival&&g.rules.value>3&&u.hp>0)u.hp=Math.min(u.max,u.hp+amount*enemySkills.ACvp[0].DataA);
    };
    u.attack=1;u.cd+=u.row.cool1;
    if(victim&&victim!==this.castle){
      if(victim.pet?.evasion&&this.rng.float()<victim.pet.evasion)return;
      const armor=victim.armor+(victim.innerFire?summonSpells.ACif.DataB:0);
      const dealt=damage(raw,kind,defenses[victim.row.defType]!,armor);
      if(!victim.structure)leech(Math.min(victim.hp,dealt));
      this.applyHit(victim,dealt,false,u);
    }else if(!victim&&seesHero){
      const p=this.power;
      const h=this.hero;
      if(g.invulnerable)return;
      if(h.guard||this.rng.float()<p.evasion){this.defense={caster:h.id,blocked:!!h.guard};return;}
      const resist=h.ability('A04W')??h.ability('A03D')??h.ability('A01H');
      if(kind==='Magic'&&(h.form?.code==='AHav'||h.ability('A027'))){this.defense={caster:h.id,blocked:true};return;}
      const factor=(resist?.DataB??1)*(u.row.weapTp1==='normal'?1:h.ability('A02C')?.DataA??1);
      const dealt=damage(raw,kind,'Hero',p.armor)*factor;
      leech(Math.min(this.hp,dealt));
      h.wounds+=dealt;
      if(h.shield&&(h.id==='Hamg'||h.id==='Ulic'))u.chill=5;
      if(u.row.weapTp1==='normal'){
        const skill=h.skills.find((s,i)=>(s.code==='AEah'||s.code==='AUts'||s.code==='A01H')&&h.rank(i));
        if(skill)this.hit(u,raw*(h.ability(skill.code)?.DataA??0),'Spells',undefined,{caster:h.id,skill});
      }
      player.hurt=1;
      if(this.hero.wounds>=p.hp)g.death();
    }else if(this.rescue<=0){
      const castle=this.castle;
      castle.hp=Math.max(0,castle.hp-damage(raw,kind,'Fortified',castle.armor));
      if(!castle.hp)g.castle(true);
      else if(castle.hp<=castle.max*.3&&!g.rescued&&!g.rules.extreme){
        g.castle(false);this.rescue=52;
        this.spawn('Hmbr',0,1,'home',true);
      }
    }
  }
  private magic(){
    const h=this.hero;
    if((h.auraTimer-=dt)<=0){
      h.auraTimer+=1;
      for(const [i,skill] of h.skills.entries()){
        const n=h.rank(i);
        if(!n)continue;
        if(skill.code==='A02A'){
          const r=skill.ranks[n-1]!;
          const targets=this.visible().filter(u=>!u.ally&&!u.structure&&this.gap(u)<=(r.Area??600));
          for(const u of targets.slice(0,r.DataC))this.hit(u,r.DataA??0,'Spells',undefined,{skill,caster:h.id});
        }
        if(skill.kind!=='spin'||(!skill.passive&&h.immolation!==skill.code))continue;
        const r=helper(skill.code,n)??skill.ranks[n-1]!;
        const cost=skill.passive?0:r.DataB??0;
        if(this.mp<cost){h.immolation='';continue;}
        h.spent+=cost;
        this.pulses.push({caster:h.id,skill,point:{x:this.player.x,z:this.player.z},area:r.Area??200,
          damage:r.DataA??0,every:1,left:1,next:0,follow:true});
      }
    }
    for(const pulse of this.pulses){
      // Ground effects keep their original caster. Channels cannot attach
      // themselves to the reserve hero when the player switches mid-cast.
      if(pulse.follow||pulse.drain){
        if(pulse.caster!==this.hero.id||!this.hero.alive){pulse.left=0;continue;}
        if(pulse.follow){pulse.point.x=this.player.x;pulse.point.z=this.player.z;}
        if(pulse.drain&&(!this.enemy(pulse.drain)||this.gap(pulse.drain)>pulse.area)){pulse.left=0;continue;}
      }
      if((pulse.next-=dt)>0)continue;
      pulse.next+=pulse.every;pulse.left--;
      if(pulse.hostile){
        const g=this.game;
        if(g.bossDead){pulse.left=0;continue;}
        if(range(this.player,pulse.point)<=pulse.area)this.spellHit(pulse.damage);
        continue;
      }
      if(pulse.drain){
        const hp=pulse.drain.hp;
        const taken=Math.min(hp,this.hit(pulse.drain,pulse.damage,'Spells',undefined,pulse));
        h.wounds=Math.max(0,h.wounds-taken);
        const lost=Math.min(pulse.drain.mana,pulse.damage);
        pulse.drain.mana-=lost;h.spent=Math.max(0,h.spent-lost);
        continue;
      }
      if(pulse.victim){
        if(this.enemy(pulse.victim))this.hit(pulse.victim,pulse.damage,'Spells',undefined,pulse);
        else pulse.left=0;
        continue;
      }
      if(pulse.skill?.code==='A00X'&&pulse.caster&&this.game.summons.length<32){
        const angle=pulse.left*2.4;
        this.game.summons.push({code:'pet:infernal',unitId:summonedUnit('A00C',1)!,owner:pulse.caster,left:spells.A00C.ranks[0].DataB*10,
          ...this.confine(pulse.point.x+2*Math.cos(angle),pulse.point.z+2*Math.sin(angle))});
      }
      const targets=this.visible().filter(u=>!u.ally&&!u.structure&&(pulse.direction?
        this.onPath(u,pulse.point,pulse.direction,16,pulse.area):range(pulse.point,u)<=pulse.area));
      for(const u of targets){
        if(pulse.stun)u.stun=Math.max(u.stun,pulse.stun);
        if(pulse.skill?.code==='AOeq')u.chill=2;
        const amount=pulse.percent?u.max*pulse.damage:Math.min(pulse.damage,(pulse.limit??Infinity)/targets.length);
        const hp=u.hp,hit=this.hit(u,amount,'Spells',undefined,pulse);
        if(pulse.skill?.code==='AUls'||pulse.skill?.code==='A03G')h.wounds=Math.max(0,h.wounds-Math.min(hp,hit)*.2);
      }
    }
    if(this.pulses.length)this.pulses=this.pulses.filter(p=>p.left>0);
    if(this.game.gear.has('clfm')&&(this.flame-=dt)<=0){
      this.flame=1;
      for(const u of this.visible())if(!u.ally&&!u.structure&&this.gap(u)<=160)this.hit(u,300,'Spells');
    }
  }
  step(dx:number,dz:number,held:boolean){
    const g=this.game,h=this.player;
    if(g.ended)return;
    const oldSide=this.previousSide;
    this.flash=Math.max(0,this.flash-dt);g.advance(dt);
    if(this.version!==g.positionVersion){
      this.version=g.positionVersion;
      this.pulses=[];this.fire=0;this.focus=this.selected=undefined;
      this.casts.length=0;this.effects.length=0;this.defense=undefined;this.flash=0;
      this.summonCasts.length=0;this.petSkills.reset();
      const restore=oldSide&&!g.side&&this.hero.alive;
      if(g.side&&!oldSide)this.save={x:h.x,z:h.z};
      const center=g.side?world.arenas[g.side.id]!:undefined;
      const road=world.roads[g.lane]!.spawn;
      const spawn=restore?this.save:center?{x:center.x,z:center.z+6}:
        g.stage==='boss'?{x:world.boss.x,z:world.boss.z+10}:
        g.stage==='lane'&&this.oldStage==='lane'&&this.lastRoad!==g.lane?{x:road.x*.4,z:5+(road.z-5)*.4}:
        g.stage!==this.oldStage&&g.stage!=='final'?h:{x:0,z:0};
      h.x=spawn.x;h.z=spawn.z;h.yaw=0;
      this.lastRoad=g.lane;
    }
    this.populate();
    const p=this.power;
    h.hp=this.hp;h.moving=false;this.pursuit=undefined;
    h.attack=Math.max(0,h.attack-dt*3);h.hurt=Math.max(0,h.hurt-dt*4);
    if(!g.locked&&this.hp<=0)g.death();
    if(!g.locked){
      const hero=this.hero;
      hero.innerFire=Math.max(0,hero.innerFire-dt);
      hero.wounds=Math.max(0,hero.wounds-dt*p.regen-Math.min(dt,hero.regenTime)*hero.healing);
      hero.wind=Math.max(0,hero.wind-dt);hero.guard=Math.max(0,hero.guard-dt);
      if(hero.form&&(hero.form.left-=dt)<=0){
        hero.form=undefined;
        hero.wounds=Math.min(hero.wounds,this.power.hp-1);
      }
      hero.regenTime=Math.max(0,hero.regenTime-dt);hero.boost=Math.max(0,hero.boost-dt);
      hero.revealed=Math.max(0,hero.revealed-dt);
      hero.spent=Math.max(0,hero.spent-dt*p.manaRegen);
      hero.shield=Math.max(0,hero.shield-dt);hero.frenzy=Math.max(0,hero.frenzy-dt);
      hero.tickCooldowns(dt);
      g.dual.reserve.tickCooldowns(dt);
      const velocity=p.speed/unitsPerMetre*dt/Math.max(1,Math.hypot(dx,dz));
      const cos=Math.cos(h.yaw),sin=Math.sin(h.yaw);
      let vx=(dx*cos+dz*sin)*velocity,vz=(dz*cos-dx*sin)*velocity;
      const selected=this.selectedTarget;
      const u=held&&!dx&&!dz?selected??this.target(this.weapon.acquire):undefined;
      if(u&&(!u.structure||!g.protectedStructures)){
        this.pursuit=u;
        const gap=this.gap(u);
        if(!within(gap,this.weapon.attack)){
          const advance=Math.min(velocity*unitsPerMetre,gap-this.weapon.attack)/range(h,u);
          vx=(u.x-h.x)*advance;vz=(u.z-h.z)*advance;
        }
      }
      Object.assign(h,this.confine(h.x+vx,h.z+vz));
      if(g.stage==='lane'&&!g.side&&h.moving){
        let nearest=world.distance(h,world.castle);
        world.roads.forEach((r,i)=>{
          const d=world.distance(h,r.spawn);
          if(g.lanes[i]!.gates&&d<nearest){g.lane=this.lastRoad=i;nearest=d;}
        });
      }
      h.moving=!!(vx||vz);
      if(g.portal&&world.distance(h,this.portal)<2){g.cross();return;}
      if(g.rune&&this.zone.startsWith('lane')&&world.distance(h,world.rune)<1.2)g.takeRune();
      this.fire=Math.max(0,this.fire-dt);
      if(!this.fire)this.focus=undefined;
      if(held&&(!selected||within(this.gap(selected),this.weapon.attack)))this.strike(selected);
      this.magic();
    }
    if(this.team)this.petSkills.tick(dt);
    else this.worldStep();
  }
  worldStep(){
    const g=this.game;
    if(this.rescue>0){
      this.rescue-=dt;
      if(this.rescue<=0)this.units=this.units.filter(u=>u.code!=='Hmbr'||!u.ally);
    }
    if(!this.team)this.petSkills.tick(dt);
    if(g.rules.extreme&&this.tick%10===0)this.darkAuras();
    for(const u of this.units){
      if(!u.hp||g.ended)continue;
      if(u.zone==='special'?g.locked:g.pausedField)continue;
      if(g.stage==='final'&&g.phaseTime<source.unpause*10)continue;
      if(g.stage==='boss'&&(u.zone!=='boss'||g.phaseTime<140))continue;
      if(u.zone==='survival'&&g.stage!=='survival')continue;
      u.hurt=Math.max(0,u.hurt-dt*4);u.attack=Math.max(0,u.attack-dt*3);
      u.moving=false;
      if(u.pet)this.petSkills.advance(u,dt);
      if(u.innerFire)u.innerFire=Math.max(0,u.innerFire-dt);
      if(u.faerieFire)u.faerieFire=Math.max(0,u.faerieFire-dt);
      if(u.tornadoSlow)u.tornadoSlow=Math.max(0,u.tornadoSlow-dt);
      u.chill=Math.max(0,u.chill-dt);
      u.morph=Math.max(0,u.morph-dt);u.silence=Math.max(0,u.silence-dt);
      u.weakened=Math.max(0,u.weakened-dt);u.rooted=Math.max(0,u.rooted-dt);
      if(u.stun>0){u.stun=Math.max(0,u.stun-dt);continue;}
      if(u.animated&&(u.animated-=dt)<=0){u.hp=0;continue;}
      if(u.laneRank||u.code==='H003'){
        u.spellCd=Math.max(0,u.spellCd-dt);u.ultimateCd=Math.max(0,u.ultimateCd-dt);
        u.ward=Math.max(0,u.ward-dt);u.tranquility=Math.max(0,u.tranquility-dt);
      }
      if(u.auraRegen)u.hp=Math.min(u.max,u.hp+u.auraRegen*dt);
      u.cd=Math.max(0,u.cd-dt*this.tempo(u)*(1+u.auraRate));
      u.ethereal=Math.max(0,u.ethereal-dt);u.marked=Math.max(0,u.marked-dt);
      if(u.ally){
        const owner=this.team?.find(b=>u.lifetime&&b.summoned.has(u.lifetime));
        (owner??this).allyTurn(u);
      }else{
        let target:Battle=this,best=Infinity;
        if(this.team)for(const b of this.team){
          if(!b.hero.alive||b.hero.veiled||!b.point(u))continue;
          const gap=b.gap(u);
          if(gap<best){best=gap;target=b;}
        }
        target.enemyTurn(u);
      }
    }
    this.units=this.units.filter(u=>u.hp>0);
    if(this.bossPending&&--this.bossPending===0){
      if(!this.units.some(u=>!u.ally&&u.zone==='boss'))g.bossEvent('clear');
      else this.bossPending=30;
    }
    if(++this.tick%30===0&&this.effects.length>40)this.effects.splice(0,this.effects.length-40);
  }
}
