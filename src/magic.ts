import {bound,dist,type Defense,type Enemy,type Place} from './defense.js';
import {level20Skill,skills} from './jaina.js';

interface Spirit extends Place {
  rank:number; life:number; hp:number; attack:number; yaw:number; reload:number;
}
interface Wave extends Place {
  dx:number; dz:number; width:number; remaining:number; ultimate:boolean;
  damage:number; struck:Set<number>;
}
type Beam={target:Enemy|Defense['ally'];give:boolean;rank:number;left:number;delay:number};
type Surge=Place & {dx:number;dz:number;rank:number;left:number;delay:number};
type Blizzard=Place & {left:number;delay:number};
type Hit=(enemy:Enemy,amount:number)=>void;
const drainRange=20;
const linkInterval=1;
const surgeInterval=(rank:number)=>30/(10*rank);
// The next pulse occurs after delay. Only subsequent pulses take a full interval.
const untilLastPulse=(effect:{left:number;delay:number},interval:number)=>
  effect.delay+(effect.left-1)*interval;
const decay=(n:number,dt:number)=>n<=dt+1e-8?0:n-dt;
const direction=(from:Place,to:Place,yaw:number)=>{
  const d=dist(from,to);
  return d>.01?{dx:(to.x-from.x)/d,dz:(to.z-from.z)/d}:{dx:-Math.sin(yaw),dz:-Math.cos(yaw)};
};

// Battle distances use 50 map units per metre. Damage is scaled to the orcs in this arena.
export class Magic {
  summons:Spirit[]=[];
  waves:Wave[]=[];
  bolts:(Place & {toX:number;toZ:number;life:number})[]=[];
  novas:(Place & {life:number})[]=[];
  link:Beam|null=null;
  private surge:Surge|null=null;
  private rain:Blizzard|null=null;
  shield=false;
  shieldCooldown=0;
  rainCooldown=0;
  levelGlow=0;
  constructor(private game:Defense,private hit:Hit){}
  get aura(){return this.game.jaina.ranks[4]?12:0;}
  get linkSeconds(){
    const link=this.link;
    if(!link||link.target.hp<=0||dist(this.game.hero,link.target)>drainRange)return 0;
    return untilLastPulse(link,linkInterval);
  }
  get surgeSeconds(){
    return this.surge?untilLastPulse(this.surge,surgeInterval(this.surge.rank)):0;
  }
  get rainSeconds(){
    return this.rain?untilLastPulse(this.rain,level20Skill.intervalSource):0;
  }
  rate(e:Enemy){
    return this.aura && dist(this.game.hero,e)<=this.aura ? 1-this.game.jaina.ranks[4]!*.1 : 1;
  }
  absorb(amount:number){
    if(!this.shield)return amount;
    const hero=this.game.hero,block=Math.min(amount,hero.mp*2);
    hero.mp-=block/2;
    if(hero.mp<=0)this.shield=false;
    return amount-block;
  }
  cast(index:number,target:Enemy|undefined,point:Place,give=false):boolean{
    const game=this.game,{hero:h,jaina:j}=game;
    if(game.ended||!Number.isInteger(index)||index<0||index===4||index>6)return false;
    const fail=(reason:string)=>{game.notify(reason);return false;};
    if(index===6&&this.shield){
      this.shield=false;game.notify('Đã tắt khiên mana');return true;
    }
    const rank=index===6?1:index===5?Number(j.level>=level20Skill.requiredLevel):j.ranks[index]!;
    if(!rank)return fail(index===5?'Mưa băng mở ở cấp 20':'Mở bảng kỹ năng để học phép này');
    const cooldown=index===6?this.shieldCooldown:index===5?this.rainCooldown:j.cooldowns[index]!;
    if(cooldown>0)return fail('Hồi phép · '+Math.ceil(cooldown)+' giây');
    const cost=index===6?25:index===5?level20Skill.cost:skills[index]!.cost[rank-1]!;
    if(h.mp<cost)return fail('Cần '+cost+' MP');
    if(game.phase==='break'&&index!==1&&index!==6)return fail('Chờ đợt quái tiếp theo');
    const recipient=give?game.ally:target;
    if(index===2){
      if(!recipient||recipient.hp<=0||(!give&&(!target||!game.enemies.includes(target))))
        return fail('Ngắm vào quái hoặc đồng đội');
      if(dist(h,recipient)>drainRange)return fail('Mục tiêu quá xa');
      if(give&&game.ally.hp>=100&&game.ally.mp>=100)return fail('Đồng đội đã đầy máu và mana');
    }
    if(game.phase==='ready'&&index!==6)game.start();
    h.mp-=cost;
    if(index===6){
      this.shield=true;this.shieldCooldown=10;game.notify('Khiên mana · Đã bật');return true;
    }
    if(h.mp<=0)this.shield=false;
    h.attack=1;
    const aim=target??point,{dx,dz}=direction(h,aim,h.yaw);
    if(index===5){
      const range=Math.min(16,dist(h,aim));
      this.rain={x:h.x+dx*range,z:h.z+dz*range,left:level20Skill.countSource,delay:0};
      this.rainCooldown=level20Skill.cooldown;
      game.notify(level20Skill.label);
      return true;
    }
    const skill=skills[index]!;
    j.cooldowns[index]=skill.cooldown[rank-1]!;
    game.notify(skill.label+' · Bậc '+rank);
    switch(index){
      case 0:
        this.waves.push({x:h.x,z:h.z,dx,dz,width:1.5+rank*.5,remaining:12+rank,
          damage:[50,100,200,400][rank-1]!,struck:new Set(),ultimate:false});
        break;
      case 1:
        for(let k=0;k<(rank===4?2:1);k++){
          const side=this.summons.length%2?1:-1;
          this.summons.push({x:bound(h.x+side*1.65,-4.4,4.4),z:h.z-1,
            rank,life:60,hp:[80,120,170,170][rank-1]!,attack:0,yaw:h.yaw,reload:.4});
        }
        break;
      case 2:
        this.link={target:recipient!,give,rank,left:6,delay:linkInterval};
        break;
      case 3:
        this.surge={x:h.x,z:h.z,dx,dz,rank,left:10*rank,delay:0};
        break;
    }
    return true;
  }
  private updateLink(dt:number){
    const beam=this.link;
    if(!beam)return;
    const {hero,jaina,ally}=this.game;
    const t=beam.target;
    if(!t.hp||dist(hero,t)>drainRange){this.link=null;return;}
    beam.delay-=dt;
    if(beam.delay>1e-8)return;
    beam.delay+=linkInterval;
    const amount=[25,50,100,200][beam.rank-1]!;
    if(beam.give){
      const hp=Math.min(amount,100-ally.hp,Math.max(0,hero.hp-1));
      const mp=Math.min(amount,100-ally.mp,hero.mp);
      hero.hp-=hp;hero.mp-=mp;ally.hp+=hp;ally.mp+=mp;
      if(hp+mp===0)this.link=null;
    }else if('id' in t){
      const hp=Math.min(amount,t.hp),mp=Math.min(amount,t.mp);
      t.mp-=mp;this.hit(t,hp);
      hero.hp=Math.min(jaina.maxHp,hero.hp+hp);
      hero.mp=Math.min(jaina.maxMp,hero.mp+mp);
    }
    if(--beam.left<=0||!t.hp)this.link=null;
  }
  private updateSpirits(dt:number){
    const {hero,enemies}=this.game;
    for(const [i,s] of this.summons.entries()){
      s.attack=decay(s.attack,4*dt);s.life=decay(s.life,dt);
      if(!s.life||!s.hp)continue;
      const x=bound(hero.x+(i%2?1:-1)*(1.9+i%3*.45),-4.35,4.35);
      const z=hero.z-1.45-Math.floor(i/2)*1.3;
      const d=Math.hypot(x-s.x,z-s.z);
      if(d>.05){const step=Math.min(1,7*dt/d);s.x+=(x-s.x)*step;s.z+=(z-s.z)*step;}
      s.reload=decay(s.reload,dt);
      let victim:Enemy|undefined;
      for(const e of enemies)if(e.hp>0&&dist(s,e)<18&&(!victim||e.z>victim.z))victim=e;
      if(!victim)continue;
      s.yaw=Math.atan2(s.x-victim.x,s.z-victim.z);
      if(!s.reload){
        s.attack=1;s.reload=1.15;
        this.bolts.push({x:s.x,z:s.z,toX:victim.x,toZ:victim.z,life:.2});
        this.hit(victim,[17,26,38,38][s.rank-1]!);
      }
    }
    this.summons=this.summons.filter(s=>s.life>0&&s.hp>0);
  }
  private updateWaves(dt:number){
    const surge=this.surge;
    if(surge&&(surge.delay-=dt)<1e-8){
      // Spread the horde across alternating lanes, starting at the original cast position.
      const side=[0,2,-2,3.8,-3.8][surge.left%5]!;
      this.waves.push({x:bound(surge.x+surge.dz*side,-4.4,4.4),z:surge.z-surge.dx*side,
        dx:surge.dx,dz:surge.dz,width:.75,remaining:20,damage:30*surge.rank,ultimate:true,struck:new Set()});
      surge.delay+=surgeInterval(surge.rank);
      if(--surge.left===0)this.surge=null;
    }
    for(const w of this.waves){
      const step=Math.min(w.remaining,(w.ultimate?10:17)*dt);
      w.x+=step*w.dx;w.z+=step*w.dz;w.remaining-=step;
      for(const e of this.game.enemies){
        if(!e.hp||w.struck.has(e.id))continue;
        const x=e.x-w.x,z=e.z-w.z;
        if(Math.abs(x*w.dz-z*w.dx)>w.width+.35||Math.abs(x*w.dx+z*w.dz)>.65)continue;
        if(w.ultimate){
          for(const other of this.game.enemies)if(other.hp>0&&dist(w,other)<3)this.hit(other,w.damage);
          this.novas.push({x:w.x,z:w.z,life:.6});w.remaining=0;break;
        }
        w.struck.add(e.id);this.hit(e,w.damage);
      }
    }
    this.waves=this.waves.filter(w=>w.remaining>0&&Math.abs(w.x)<6&&w.z>-36&&w.z<5);
  }
  private updateRain(dt:number){
    const rain=this.rain;
    if(!rain||(rain.delay-=dt)>1e-8)return;
    const n=level20Skill.countSource-rain.left;
    const r=4*Math.sqrt(n/level20Skill.countSource);
    const nova={x:bound(rain.x+Math.sin(n*2.4)*r,-4.8,4.8),z:bound(rain.z+Math.cos(n*2.4)*r,-35,4),life:.6};
    this.novas.push(nova);
    for(const e of this.game.enemies)if(e.hp>0&&dist(nova,e)<=3){
      e.frozen=Math.max(e.frozen,2);this.hit(e,125);
    }
    rain.delay+=level20Skill.intervalSource;
    if(--rain.left===0)this.rain=null;
  }
  step(dt:number){
    this.shieldCooldown=decay(this.shieldCooldown,dt);
    this.rainCooldown=decay(this.rainCooldown,dt);
    this.levelGlow=decay(this.levelGlow,dt);
    this.novas=this.novas.filter(p=>(p.life-=dt)>0);
    this.bolts=this.bolts.filter(p=>(p.life-=dt)>0);
    this.updateLink(dt);this.updateSpirits(dt);this.updateWaves(dt);this.updateRain(dt);
    if(this.game.hero.mp<=0)this.shield=false;
  }
}
