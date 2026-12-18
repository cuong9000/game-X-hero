import {Campaign} from './campaign.js';
import {damage,type Armor,type Attack} from './combat-rules.js';
import {heroPower} from './hero-power.js';
import {source} from './campaign-source.js';
import {spellbook} from './dual.js';
import {SeededRng} from './core/seeded.js';
import {edgeDistance,inReach,unitsPerMetre,within,type Weapon} from './range.js';

const attacks:Record<string,Attack>={hero:'Hero',pierce:'Piercing',normal:'Normal',chaos:'Chaos',magic:'Magic',siege:'Siege'};
const defenses:Record<string,Armor>={hero:'Hero',small:'Light',medium:'Medium',large:'Heavy',fort:'Fortified',none:'Unarmored',divine:'Divine'};
type Row={HP:number,collision:number,def?:number,defType:string,level?:number,spd?:number,rangeN1?:number,acquire?:number,weapTp1?:Weapon['type'],
  atkType1?:string,cool1?:number,dmgplus1?:number,dice1?:number,sides1?:number,bountyplus?:number,bountydice?:number,
  bountysides?:number,STR?:number,AGI?:number,INT?:number,Primary?:string};
const rows:Readonly<Record<string,Row>>=source.units;
type Point={x:number,z:number};
const range=(a:Point,b:Point)=>Math.hypot(b.x-a.x,b.z-a.z)*unitsPerMetre;
const weaponOf=(row:typeof source.units['Hpal'|'Hamg']):Weapon=>({
  type:row.weapTp1,attack:row.rangeN1,acquire:row.acquire,radius:row.collision
});
const turn=(a:Point,b:Point)=>Math.atan2(a.x-b.x,a.z-b.z);
const pose=(x:number,z:number)=>({x,z,yaw:0,hurt:0,attack:0,moving:false,hp:1,visible:true});
const buildings=['hcas','uzg1','unpl','ndt2'];
const bosses:Record<string,[number,number]>={Nmag:[25,3250],Hmbr:[30,2000],H001:[15,500],H003:[15,500],E000:[20,3000],E001:[20,3000]};
export const unitName:Record<string,string>={uzg1:'Tháp hồn',unpl:'Necropolis',ndt2:'Tháp băng',Nmag:'Magtheridon',
  Hmbr:'Muradin',H001:'Ramero',H003:'Baristol',E000:'Linh thú',E001:'Quỷ băng',nrvd:'Death Revenant',
  nmgd:'Magnataurus',ugho:'Ghoul',ucry:'Crypt Fiend',ogru:'Grunt',ohun:'Headhunter',uktn:"Kel’Thuzad",nnsw:'Naga Siren',nwat:'Sentry'};
function make(code:string,x:number,z:number,zone:string,ally=false){
  const row=rows[code]!;
  const [level,bonus]=bosses[code]??[row.level,row.STR];
  const str=ally&&code==='Hmbr'?5000:bonus;
  const hp=row.HP+(str?25*str:0);
  return {...pose(x,z),code,zone,row,level,hp,max:hp,armor:(row.def??0)+(str?5+.1*(bosses[code]?str:row.AGI??0):0),
    bonus:bosses[code]?str!:str?(row.Primary==='INT'?row.INT!:row.Primary==='AGI'?row.AGI!:str):0,cd:0,structure:buildings.includes(code),
    wave:0,slot:0,ally,ethereal:0,marked:0,yaw:Math.PI,charges:code==='Nmag'?3:0};
}
type Unit=ReturnType<typeof make>;
const dt=1/30;
const clamp=(n:number,a:number,b:number)=>Math.min(Math.max(n,a),b);
const speed=(u:Unit)=>u.row.spd?u.row.spd/unitsPerMetre:0;
const lane=(index:number)=>'lane'+index;
type Pulse={point:Point,area:number,damage:number,every:number,left:number,next:number,limit?:number,hostile?:boolean};
export class Battle {
  game=new Campaign();
  rng=new SeededRng(333);
  player=pose(0,0);
  castle=make('hcas',0,5,'home',true);
  units:Unit[]=[this.castle];
  effects:{x:number,z:number,amount:number,spell:boolean,unit:Unit,attacker:Unit|undefined}[]=[];
  private pulses:Pulse[]=[];
  get areas(){return this.pulses;}
  private previousSide:Campaign['side']=null;
  private save:Point={x:0,z:0};
  private life=new Map<string,number>();
  private oldStage='';
  private version=0;
  private rescue=0;
  private fire=0;
  private focus:Unit|undefined;
  private pursuit:Unit|undefined;
  private readonly weapons={Hpal:weaponOf(source.units.Hpal),Hamg:weaponOf(source.units.Hamg)};
  flash=0;
  tint=0;
  private flashCast(color:number){this.flash=.55;this.tint=color;}
  private summoned=new Map<Campaign['summons'][number],Unit>();
  private flame=0;
  private bossPending=0;
  private rainCooldown=0;
  private bossMana=3800;
  private tick=0;
  constructor(){
    this.game.banish=()=>{
      const target=this.target(800);
      if(!target||target.structure||this.mp<50)return false;
      this.hero.spent+=50;target.ethereal=15;return true;
    };
    this.populate();
  }
  get hero(){return this.game.dual.active;}
  get weapon(){return this.weapons[this.hero.id];}
  get facing(){
    const goal=this.pursuit??(this.player.attack>0?this.focus:undefined);
    return goal?turn(this.player,goal):this.player.yaw;
  }
  get power(){
    const p=heroPower(this.hero,this.game.gear);
    if(this.game.gear.has('I000'))p.armor+=500;
    if(this.game.armor)p.armor+=100;
    if(this.hero.shield)p.armor+=source.skills.A02Y.ranks[0].DataB;
    if(this.hero.id==='Hpal'&&this.hero.rank(4))p.armor+=source.skills.AHad.ranks[this.hero.rank(4)-1]!.DataA;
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
  private point(u:Unit){return u.zone===this.zone||(u.zone==='home'&&this.zone.startsWith('lane'));}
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
  // The HUD can preview an enemy beyond acquisition without giving an attack order.
  displayTarget(){
    return this.focus&&this.fire>0&&this.enemy(this.focus)&&this.units.includes(this.focus)?this.focus:this.target();
  }
  private spawn(code:string,x:number,z:number,zone:string,ally=false){
    const u=make(code,x,z,zone,ally);this.units.push(u);return u;
  }
  private populate(){
    const g=this.game;
    if(this.oldStage!==g.stage){
      this.oldStage=g.stage;
      if(g.stage==='survival'){
        this.spawn('ndt2',-3,-24,'survival');
        this.spawn('ndt2',3,-24,'survival').slot=1;
      }
      if(g.stage==='boss'){
        this.units=this.units.filter(u=>u.wave||u===this.castle);
        this.spawn('Nmag',0,-10,'boss');
      }
    }
    if(g.stage==='lane')g.lanes.forEach((l,i)=>{
      if(!l.gates||this.units.some(u=>u.zone===lane(i)&&u.structure))return;
      if(l.alive)this.spawn('unpl',0,-30,lane(i));
      for(let k=l.towers;k<3;k++)this.spawn('uzg1',k===1?3.1:-3.1,-20-3*k,lane(i));
    });
    for(const t of g.troops.splice(0)){
      const zone=t.lane>=0?lane(t.lane):t.code==='u000'||t.code==='n000'?'survival':'home';
      for(let i=0;i<t.count;i++){
        const x=t.code==='u000'?-3+i%5*.6:t.code==='n000'?3-i%5*.6:((i%6)-2.5)*1.39;
        // Project each WaveCome approach into the current 3D hall. Preserve
        // the cardinal entrance on the tactical map and lateral formation here.
        const entrance=t.wave?source.entrances[(t.wave-1)%4]:undefined;
        const flank=entrance?Math.sign(entrance[0]-source.castle[0]):0;
        const back=entrance&&entrance[1]<source.castle[1];
        const u=this.spawn(t.code,flank?flank*(4-i%5*.5):back?-x:x,-29-Math.floor(i/6),zone);
        u.wave=t.wave;
      }
    }
    if(this.previousSide!==g.side){
      if(g.side)this.save={x:this.player.x,z:this.player.z};
      for(const u of this.units)if(u.zone==='special'&&(u.code==='E000'||u.code==='E001')&&u.hp>0)this.life.set(u.code,u.hp);
      this.units=this.units.filter(u=>u.zone!=='special');
      this.previousSide=g.side;
      if(g.side?.id===5)for(let i=1;i<8;i++)g.side.foes[i]=source.images[this.rng.integer(0,25)]!;
    }
    if(g.side){
      const {foes,id}=g.side;
      let i=this.units.filter(u=>u.zone==='special'&&u.hp&&!u.ally).length;
      for(;i<foes.length;i++){
        const code=foes[i]!;
        const u=this.spawn(code,foes.length===1?0:(i%4-1.5)*1.85,-9-Math.floor(i/4)*2,'special');
        u.hp=this.life.get(code)??u.max;
        if(id===4||id===5){
          const p=this.power,k=id===4?4:2;
          u.max=u.hp=u.row.HP+25*k*p.str;
          u.armor=(u.row.def??0)+5+.1*k*p.agi;
          u.bonus=k*(u.row.Primary==='STR'?p.str:u.row.Primary==='INT'?p.int:p.agi);
          u.level=this.hero.level;
        }
      }
    }
    for(const [s,u] of this.summoned)if(!g.summons.includes(s)){u.hp=0;this.summoned.delete(s);}
    for(const s of g.summons)if(!this.summoned.has(s)){
      const u=this.spawn(s.code,this.player.x+1,this.player.z-1,this.zone,true);
      this.summoned.set(s,u);
    }
  }
  private roll(row:Row){return this.rng.damageDice(row.dmgplus1??0,row.dice1??0,row.sides1??1);}
  private applyHit(u:Unit,dmg:number,spell=false,attacker?:Unit){
    const amount=Math.min(u.hp,dmg);
    if(amount<=0)return;
    u.hp-=amount;
    u.hurt=1;
    if(this.point(u))this.effects.push({x:u.x,z:u.z,amount,spell,unit:u,attacker});
  }
  private hit(u:Unit,base:number,kind:Attack,attacker?:Unit){
    const g=this.game;
    if(u.hp<=0||u.ally||g.ended||u.code==='Hmbr'||(u.structure&&g.time<200))return 0;
    const aura=this.hero.id==='Hamg'&&this.hero.rank(4)&&range(this.player,u)<=900&&!u.structure?source.skills.A00P.ranks[this.hero.rank(4)-1]!.DataA:0;
    const dmg=damage(base,kind,defenses[u.row.defType]!,u.armor+aura,u.ethereal>0);
    this.applyHit(u,dmg,kind==='Spells',attacker);
    if(u.hp>0)return dmg;
    if(u.charges>0){u.charges--;u.hp=u.max;g.notice('Ankh · Magtheridon còn '+u.charges+' lượt');return dmg;}
    if(u.marked>0)g.summons.push({code:'n00K',left:800});
    if(u.code==='Nmag'){g.bossEvent('death');this.bossPending=30;}
    if(u.zone==='special'){
      const index=g.side?.foes.indexOf(u.code)??-1;
      g.defeatSide(index);
    }
    if(u.code==='unpl'||u.code==='uzg1'||u.code==='ndt2')g.structure(u.code,u.slot);
    if(u.level)g.gainXp(u.level,!!u.row.STR);
    if(u.row.bountyplus!==undefined)g.gear.gold+=this.rng.damageDice(u.row.bountyplus,u.row.bountydice??0,u.row.bountysides??1);
    g.countKill(!!u.wave);
    return dmg;
  }
  strike(manual?:Unit){
    if(this.game.locked||this.fire>0)return false;
    const weapon=this.weapon,row=source.units[this.hero.id],u=manual??this.target(weapon.acquire);
    if(!u||!this.enemy(u)||(manual&&!this.units.includes(u)))return false;
    if(!inReach(this.gap(u),weapon,!manual)){
      if(manual)this.game.notice('Ngoài tầm đánh · '+Math.ceil(this.gap(u))+' / '+weapon.attack);
      return false;
    }
    if(u.structure&&this.game.time<200)return false;
    this.focus=u;
    const p=this.power;
    this.flashCast(this.hero.id==='Hpal'?0xffb847:0x77eeff);
    this.player.attack=1;this.fire=p.cool/(this.hero.frenzy?3:1);
    if(this.game.gear.has('odef')&&!u.structure)u.marked=3;
    const amount=this.hit(u,(this.roll(row)+p.damage)*(this.hero.frenzy?3:1),'Hero');
    this.hero.wounds=Math.max(0,this.hero.wounds-p.leech*amount);
    return true;
  }
  cast(slot:number){
    const g=this.game,h=this.hero,code=spellbook[h.id][slot];
    if(!code||g.locked)return;
    const skill=source.skills[code],index=h.rank(slot)-1;
    if(h.level<skill.reqLevel)return g.notice('Mở ở cấp '+skill.reqLevel);
    if(index<0)return g.notice('Mở K để học '+skill.name);
    const v=skill.ranks[index]!;
    if((h.cooldowns.get(code)??0)>0)return g.notice('Phép đang hồi');
    if(!('Cost' in v))return g.notice('Hào quang tự kích hoạt');
    if(this.mp<v.Cost)return g.notice('Cần '+v.Cost+' mana');
    switch(code){
      case 'A00M':h.wounds=Math.max(0,h.wounds-source.skills.A00M.ranks[index]!.DataA);break;
      case 'A00A':{
        const r=source.skills.A00A.ranks[index]!;
        for(const u of this.visible())if(!u.structure&&this.gap(u)<=r.Area)this.hit(u,r.DataA,'Spells');
        break;
      }
      case 'AHbz':{
        const r=source.skills.AHbz.ranks[index]!,u=this.target(r.Rng);
        const point=u?{x:u.x,z:u.z}:{x:this.player.x,z:this.player.z-8};
        this.pulses.push({point,area:r.Area,damage:r.DataB,every:r.Cast,left:r.DataA,next:r.Cast,limit:r.DataF});
        break;
      }
      case 'AHwe':{
        const r=source.skills.AHwe.ranks[index]!;
        for(let i=0;i<r.DataA;i++)g.summons.push({code:r.UnitID,left:r.Dur*10});break;
      }
      case 'AEsf':{
        const r=source.skills.AEsf.ranks[index]!;
        this.pulses.push({point:this.player,area:r.Area,damage:r.DataA,every:r.DataB,left:r.Dur/r.DataB,next:r.DataB});break;
      }
      case 'A010':h.cooldowns.clear();h.frenzy=source.skills.A010.ranks[0].Dur;break;
      case 'A02Y':h.shield=source.skills.A02Y.ranks[0].DataA;break;
      default:return g.notice(skill.name+' · Chờ dữ liệu '+(code==='A003'?'BHtb':'W3A'));
    }
    this.focus=undefined;
    this.flashCast(code==='A00M'?0x47ff96:h.id==='Hpal'?0xffbb43:0x52dcff);
    h.cooldowns.set(code,v.Cool);h.spent+=v.Cost;this.player.attack=1;
    g.notice(skill.name);
  }
  private allyTurn(u:Unit){
    if(u.code==='ohwd'){
      if(range(this.player,u)<=500)this.hero.wounds=Math.max(0,this.hero.wounds-.02*this.power.hp*dt);
      return;
    }
    const reach=u.row.rangeN1;
    if(reach===undefined)return;
    let target:Unit|undefined,best=Infinity;
    for(const enemy of this.units){
      if(enemy.ally||!enemy.hp||enemy.structure)continue;
      if(u.zone==='home'?!(enemy.zone==='home'||enemy.zone.startsWith('lane')):enemy.zone!==u.zone)continue;
      const d=edgeDistance(u,enemy,u.row.collision,enemy.row.collision);
      // Castle has no acquire field in the SLK. It defends only within attack range.
      if(u.row.acquire!==undefined&&!within(d,u.row.acquire))continue;
      if(d<best){target=enemy;best=d;}
    }
    if(!target)return;
    u.yaw=turn(u,target);
    if(!within(best,reach)){
      if(!u.structure)this.move(u,target);
    }else if(u.cd<=0){
      u.attack=1;u.cd+=u.row.cool1!;
      const base=this.roll(u.row)+u.bonus;
      if(u===this.castle||u.code==='Hmbr'){
        this.applyHit(target,damage(base,attacks[u.row.atkType1!]!,defenses[target.row.defType]!,target.armor),false,u);
        if(!target.hp&&target.level)this.game.gainXp(target.level,!!target.row.STR);
      }else this.hit(target,base,attacks[u.row.atkType1!]!,u);
    }
  }
  private move(u:Unit,goal:Point){
    if(!speed(u))return;
    const d=range(u,goal)/unitsPerMetre;
    if(d<=0)return;
    const t=Math.min(1,speed(u)*(u.ethereal>0?.5:1)*dt/d);
    u.x+=(goal.x-u.x)*t;u.z+=(goal.z-u.z)*t;u.moving=true;
  }
  private enemyTurn(u:Unit){
    if(u.structure&&this.game.time<200||u.code==='unpl'||!u.row.cool1)return;
    const g=this.game,player=this.player;
    const arena=u.zone==='special'||u.zone==='boss'||u.zone==='survival';
    const {rangeN1:reach,acquire}=u.row;
    if(reach===undefined||acquire===undefined)return;
    const gap=this.gap(u);
    const present=this.point(u)&&this.hero.alive;
    const seesHero=present&&within(gap,acquire);
    if(u.code==='Nmag'&&present){
      const r=source.rain;
      this.rainCooldown-=dt;
      if(gap<=r.Rng2&&this.rainCooldown<=0&&this.bossMana>=r.Cost2){
        this.rainCooldown=r.Cool2;this.bossMana-=r.Cost2;
        this.pulses.push({point:{x:player.x,z:player.z},hostile:true,area:r.Area2,
          damage:r.DataB2,every:r.Cast2,left:r.DataA2,next:r.Cast2});
        g.notice('Mưa lửa · Rời khỏi vùng đỏ');
      }
    }
    if(!seesHero){
      if(u.structure)return;
      // Arena waves advance to the entrance until they detect the hero.
      if(arena){if(present)this.move(u,{x:0,z:0});return;}
    }
    const goal=seesHero?player:this.castle;
    u.yaw=turn(u,goal);
    const distance=seesHero?gap:edgeDistance(u,this.castle,u.row.collision,this.castle.row.collision);
    if(!within(distance,reach)||!within(distance,acquire)){
      this.move(u,goal);
      return;
    }
    if(u.cd>0||u.ethereal>0)return;
    const kind=attacks[u.row.atkType1!]!,raw=this.roll(u.row)+u.bonus;
    u.attack=1;u.cd+=u.row.cool1;
    if(seesHero){
      const p=this.power;
      if(g.invulnerable||this.rng.float()<p.evasion)return;
      this.hero.wounds+=damage(raw,kind,'Hero',p.armor);
      player.hurt=1;
      if(this.hero.wounds>=p.hp)g.death();
    }else if(this.rescue<=0){
      const castle=this.castle;
      castle.hp=Math.max(0,castle.hp-damage(raw,kind,'Fortified',castle.armor));
      if(!castle.hp)g.castle(true);
      else if(castle.hp<=castle.max*.3&&!g.rescued){
        g.castle(false);this.rescue=52;
        this.spawn('Hmbr',0,1,'home',true);
      }
    }
  }
  private magic(){
    for(const pulse of this.pulses){
      if((pulse.next-=dt)>0)continue;
      pulse.next+=pulse.every;pulse.left--;
      if(pulse.hostile){
        const g=this.game;
        if(g.bossDead){pulse.left=0;continue;}
        if(g.invulnerable||g.antiMagic||g.gear.has('nspi')||range(this.player,pulse.point)>pulse.area)continue;
        const shield=g.gear.slots.find(item=>item?.code==='spsh'&&!item.cooldown);
        if(shield){shield.cooldown=40;continue;}
        this.hero.wounds+=damage(pulse.damage,'Spells','Hero',this.power.armor);
        this.player.hurt=1;
        if(this.hp<=0)g.death();
        continue;
      }
      const targets=this.visible().filter(u=>!u.ally&&!u.structure&&range(pulse.point,u)<=pulse.area);
      for(const u of targets)this.hit(u,Math.min(pulse.damage,(pulse.limit??Infinity)/targets.length),'Spells');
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
      this.pulses=[];this.fire=0;this.focus=undefined;
      const restore=oldSide&&!g.side&&this.hero.alive;
      h.x=restore?this.save.x:0;h.z=restore?this.save.z:0;h.yaw=0;
    }
    this.populate();
    const p=this.power;
    h.hp=this.hp;h.moving=false;this.pursuit=undefined;
    h.attack=Math.max(0,h.attack-dt*3);h.hurt=Math.max(0,h.hurt-dt*4);
    if(!g.locked&&this.hp<=0)g.death();
    if(!g.locked){
      const hero=this.hero;
      hero.wounds=Math.max(0,hero.wounds-dt*p.regen);
      hero.spent=Math.max(0,hero.spent-dt*p.manaRegen);
      hero.shield=Math.max(0,hero.shield-dt);hero.frenzy=Math.max(0,hero.frenzy-dt);
      for(const [k,v] of hero.cooldowns)hero.cooldowns.set(k,Math.max(0,v-dt));
      const velocity=p.speed/unitsPerMetre*dt/Math.max(1,Math.hypot(dx,dz));
      const cos=Math.cos(h.yaw),sin=Math.sin(h.yaw);
      let vx=(dx*cos+dz*sin)*velocity,vz=(dz*cos-dx*sin)*velocity;
      const u=held&&!dx&&!dz?this.target(this.weapon.acquire):undefined;
      if(u&&(!u.structure||g.time>=200)){
        this.pursuit=u;
        const gap=this.gap(u);
        if(!within(gap,this.weapon.attack)){
          const advance=Math.min(velocity*unitsPerMetre,gap-this.weapon.attack)/range(h,u);
          vx=(u.x-h.x)*advance;vz=(u.z-h.z)*advance;
        }
      }
      h.x=clamp(h.x+vx,-4.35,4.35);
      h.z=clamp(h.z+vz,-30,3.2);
      h.moving=!!(vx||vz);
      if(g.portal&&h.z<=-29&&Math.abs(h.x)<2){g.cross();return;}
      if(g.rune&&this.zone.startsWith('lane')&&Math.hypot(h.x+2.7,h.z+4)<1.2)g.takeRune();
      this.fire=Math.max(0,this.fire-dt);
      if(!this.fire)this.focus=undefined;
      if(held)this.strike();
      this.magic();
    }
    if(this.rescue>0){
      this.rescue-=dt;
      if(this.rescue<=0)this.units=this.units.filter(u=>u.code!=='Hmbr'||!u.ally);
    }
    for(const u of this.units){
      if(!u.hp||g.ended)continue;
      if(u.zone==='special'?g.locked:g.pausedField)continue;
      if(g.stage==='final'&&g.phaseTime<source.unpause*10)continue;
      if(g.stage==='boss'&&(u.zone!=='boss'||g.phaseTime<140))continue;
      if(u.zone==='survival'&&g.stage!=='survival')continue;
      u.hurt=Math.max(0,u.hurt-dt*4);u.attack=Math.max(0,u.attack-dt*3);
      u.cd=Math.max(0,u.cd-dt);u.moving=false;
      u.ethereal=Math.max(0,u.ethereal-dt);u.marked=Math.max(0,u.marked-dt);
      if(u.ally)this.allyTurn(u);else this.enemyTurn(u);
    }
    this.units=this.units.filter(u=>u.hp>0);
    if(this.bossPending&&--this.bossPending===0){
      if(!this.units.some(u=>!u.ally&&u.zone==='boss'))g.bossEvent('clear');
      else this.bossPending=30;
    }
    if(++this.tick%30===0&&this.effects.length>40)this.effects.splice(0,this.effects.length-40);
  }
}
