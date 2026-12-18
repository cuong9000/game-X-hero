import {GameClock,SIMULATION_HZ} from './core/clock.js';
import {SeededRng} from './core/seeded.js';
import {Jaina} from './jaina.js';
import {edgeDistance,inReach,nearestInReach,orcWeapon,weapons,type Weapon} from './range.js';
import {Magic} from './magic.js';

export type Place={x:number;z:number};
export const tools=[
  {name:'Trượng tinh tú',cost:0,note:'Giữ nút trượng để tự đánh quái gần nhất'},
  {name:'Băng phong',cost:0,note:'Đóng băng một cụm địch · 30 MP'},
  {name:'Bàn chông',cost:400,note:'Đâm xuyên kẻ địch trên ô'},
  {name:'Nọc độc',cost:600,note:'Phun độc ngang cả hành lang'},
  {name:'Hố xoáy',cost:600,note:'Hút và làm chậm quái gần đó'},
  {name:'Lò lửa',cost:700,note:'Thiêu đốt theo vùng'}
] as const;
export const colors=[0xd95bff,0x66dbff,0xffe6aa,0x8bff2d,0xb459ff,0xff661c];
export interface Trap extends Place {kind:number;timer:number;flash:number}
export interface Enemy extends Place{
  id:number;heavy:boolean;max:number;hp:number;mp:number;speed:number;frozen:number;hurt:number;
  attack:number;wait:number;melee:number;lane:number
}
export type Phase='ready'|'fight'|'break'|'lost'|'won';
export type Cue='bolt'|'ally'|'strike'|'ice'|'hurt'|'leak'|'kill'|'place'|'trigger'|'wave'|'end';
export interface Effect extends Place {kind:Cue;slot:number;amount:number}
export const bound=(n:number,a:number,b:number)=>Math.min(b,Math.max(a,n));
export const dist=(a:Place,b:Place)=>Math.hypot(b.x-a.x,b.z-a.z);
const dt=1/SIMULATION_HZ;
export const waveLimit=12;
const fighter=(x:number,z:number)=>({x,z,hp:100,mp:100,hurt:0,attack:0,yaw:0,moving:false});
const trap=(kind:number,x:number,z:number):Trap=>({kind,x,z,flash:0,timer:0});

export class Defense {
  clock=new GameClock();
  private rng=new SeededRng(3303);
  jaina=new Jaina();
  hero={...fighter(-.45,0),mp:200};
  magic=new Magic(this,(e,amount)=>this.damage(e,amount,1));
  ally=fighter(3.6,-2);
  traps=[trap(3,0,-5),trap(2,-1.85,-5),trap(2,0,-5),trap(2,1.85,-5)];
  enemies:Enemy[]=[];
  fx:Effect[]=[];
  wave=1;
  gate=25;
  money=1200;
  kills=0;
  remaining=3;
  phase:Phase='ready';
  slot=0;
  rest=0;
  ice=0;
  fire=0;
  message='';
  tipTime=0;
  private allyFire=1;
  private next=2.6;
  private serial=0;
  constructor(){
    for(const [x,z] of [[0,-9.6],[-2.85,-9.9],[3.15,-10.3],[1.4,-12.4],[-1.7,-12.2],[-3.9,-13.4],[3.4,-14.2],[0,-15.4],[1.9,-17.7],[-1.2,-19.2]] as const)this.spawn(x,z);
  }
  private spawn(x:number,z:number){
    const id=++this.serial;
    const heavy=this.wave>=3&&(id%5===0||(this.remaining===1&&this.wave%3===0));
    const max=(heavy?225:83)+(this.wave-1)*(heavy?23:7);
    this.enemies.push({id,x,z,lane:x,heavy,hp:max,mp:heavy?180:60,max,speed:(heavy?1.12:1.64)+.065*this.wave+this.rng.float()*.23,
      frozen:0,hurt:0,attack:0,wait:.2,melee:0});
  }
  private cue(kind:Cue,p:Place,slot=0,amount=0){this.fx.push({kind,x:p.x,z:p.z,slot,amount});}
  notify(text:string){this.message=text;this.tipTime=1.3;}
  get ended(){return this.phase==='won'||this.phase==='lost';}
  start(){
    if(this.phase==='ready')this.phase='fight';
    if(this.phase==='break'){
      this.wave++;this.phase='fight';this.remaining=10+2*this.wave;this.next=0;
      this.cue('wave',this.hero);
    }
  }
  cell(point:Place):Trap{
    const z=bound(-5+Math.round((point.z+5)/2)*2,-31,1);
    const x=this.slot===3?0:bound(Math.round(point.x/1.85),-2,2)*1.85;
    return trap(this.slot,x,z);
  }
  invalid(t:Trap){
    if(t.kind<2||t.kind>=tools.length)return 'Chọn bẫy';
    if(this.traps.some(q=>q.z===t.z&&((t.kind===3&&q.kind===3)||(t.kind!==3&&q.kind!==3&&q.x===t.x))))return 'Ô đã có bẫy';
    if(this.money<tools[t.kind]!.cost)return 'Không đủ tinh thể';
    return '';
  }
  place(t:Trap){
    if(this.ended)return;
    const error=this.invalid(t);
    if(error){this.notify(error);return;}
    this.traps.push(t);
    this.money-=tools[t.kind]!.cost;
    this.cue('place',t,t.kind);
    this.notify(tools[t.kind]!.name+' · Đã đặt');
    this.slot=0;
  }
  private earn(amount:number){
    const j=this.jaina,previous=j.level,oldHP=j.maxHp,oldMP=j.maxMp;
    if(!j.gain(amount))return;
    if(this.hero.hp>0)this.hero.hp+=j.maxHp-oldHP;
    this.hero.mp+=j.maxMp-oldMP;
    this.magic.levelGlow=1.2;
    this.notify('Jaina lên cấp '+j.level+(previous<20&&j.level>=20?' · Mở Mưa băng':j.points?' · '+j.points+' điểm kỹ năng':''));
    this.tipTime=2.1;
    this.cue('wave',this.hero);
  }
  private damage(e:Enemy,amount:number,slot:number){
    if(e.hp<=0)return;
    e.hp=Math.max(0,e.hp-amount);e.hurt=1;
    if(!e.hp){
      const reward=e.heavy?160:75;
      this.kills++;this.money+=reward;
      this.earn(e.heavy?70:25);
      this.cue('kill',e,slot,reward);
    }else this.cue('strike',e,slot,amount);
  }
  weapon:Weapon={...weapons.Hjai};
  nearestEnemy(){return nearestInReach(this.hero,this.weapon,this.enemies);}
  attackDistance(enemy:Enemy){
    return edgeDistance(this.hero,enemy,this.weapon.radius,orcWeapon(enemy).radius);
  }
  shoot(target:Enemy|undefined,point:Place){
    if(this.ended||this.phase==='break'||this.slot>1)return;
    this.start();
    if(this.fire>0)return;
    const h=this.hero;
    if(this.slot===1){
      if(this.ice>0||h.mp<30){this.notify(this.ice>0?'Phép đang hồi':'Cần 30 MP');return;}
      this.ice=4;h.mp-=30;this.fire=.35;
      const center=target??point;
      this.cue('ice',center,1);
      for(const e of this.enemies)if(dist(center,e)<3.9){
        e.frozen=2.8;this.damage(e,42,1);
      }
      this.slot=0;
    }else{
      if(target&&(!target.hp||!inReach(this.attackDistance(target),this.weapon,false))){
        this.notify('Ngoài tầm đánh · '+this.weapon.attack);
        return;
      }
      this.fire=.245;
      this.cue('bolt',target??point);
      if(target)this.damage(target,this.jaina.attack,0);
    }
    h.attack=1;
  }
  private trigger(t:Trap){
    if(t.timer>0)return;
    const hit=this.enemies.filter(e=>e.hp>0&&(t.kind===3?Math.abs(t.z-e.z)<1.2:
      t.kind===2?Math.abs(e.x-t.x)<1.26&&Math.abs(e.z-t.z)<1.25:dist(t,e)<(t.kind===4?3.7:2.45)));
    if(!hit.length)return;
    t.timer=[0,0,2.45,3.4,4,3.25][t.kind]!;
    t.flash=t.kind===4?1.6:t.kind===3?1.05:.72;
    this.cue('trigger',t,t.kind);
    for(const e of hit){
      if(t.kind===4){
        e.x+=(t.x-e.x)*.72;e.z+=(t.z-e.z)*.55;
        e.frozen=Math.max(e.frozen,1.55);
      }
      this.damage(e,[0,0,67,46,18,107][t.kind]!,t.kind);
    }
  }
  private support(){
    const ally=this.ally;
    if(ally.hp<=0){ally.moving=false;return;}
    const x=bound(this.hero.x+(this.hero.x>3.2?-3.8:3.8),-4.4,4.4),z=this.hero.z-2;
    const d=Math.hypot(ally.x-x,ally.z-z);
    ally.moving=d>.35;
    if(ally.moving){ally.x+=(x-ally.x)*dt*4/d;ally.z+=(z-ally.z)*dt*4/d;}
    const target=nearestInReach(ally,weapons.hrif,this.enemies);
    this.allyFire-=dt;
    if(!target)return;
    ally.yaw=Math.atan2(ally.x-target.x,ally.z-target.z);
    if(this.allyFire<1e-8&&ally.mp>=8){
      ally.mp-=8;ally.attack=1;this.allyFire=.96;
      this.cue('ally',target);this.damage(target,29,1);
    }
  }
  step(dx:number,dz:number){
    if(this.ended)return;
    this.tipTime=Math.max(0,this.tipTime-dt);
    if(this.phase==='ready')return;
    this.clock.advance();
    this.jaina.tick(dt);
    this.fire=Math.max(0,this.fire-dt);this.ice=Math.max(0,this.ice-dt);
    for(const t of this.traps){
      t.timer=Math.max(0,t.timer-dt);
      t.flash=Math.max(0,t.flash-dt);
    }
    const h=this.hero,a=this.ally;
    for(const unit of [h,a]){
      unit.hurt=Math.max(0,unit.hurt-dt*4);unit.attack=Math.max(0,unit.attack-dt*3.3);
      if(unit===h){
        if(unit.mp<=0)this.magic.shield=false;
        unit.mp=Math.min(this.jaina.maxMp,unit.mp+dt*(5+.1*this.jaina.int));
      }else unit.mp=Math.min(100,unit.mp+dt*6);
    }
    const len=Math.max(1,Math.hypot(dx,dz));
    h.x=bound(h.x+dx*dt*5.5/len,-4.4,4.4);
    h.z=bound(h.z+dz*dt*5.5/len,-30,3.2);
    h.moving=!!(dx||dz);
    this.magic.step(dt);
    if(this.phase==='break'){
      a.moving=false;
      if((this.rest-=dt)<=0)this.start();
      return;
    }
    if(this.remaining>0&&(this.next-=dt)<=0){
      this.spawn(this.rng.integer(-4,4),-34.8);this.remaining--;
      this.next=.64-.022*this.wave;
    }
    this.support();
    for(const t of this.traps)this.trigger(t);
    for(const e of this.enemies){
      e.hurt=Math.max(0,e.hurt-dt*4);e.attack=Math.max(0,e.attack-dt*3.1);
      const rate=this.magic.rate(e);
      e.wait-=dt*rate;e.frozen=Math.max(0,e.frozen-dt);
      if(e.hp<=0||e.frozen>0)continue;
      const weapon=orcWeapon(e);
      let victim:Place & {hp:number}=h;
      let gap=edgeDistance(e,h,weapon.radius,this.weapon.radius);
      if(a.hp>0){
        const d=edgeDistance(e,a,weapon.radius,weapons.hrif.radius);
        if(d<gap){gap=d;victim=a;}
      }
      for(const s of this.magic.summons)if(s.hp>0){
        const d=edgeDistance(e,s,weapon.radius,weapons.hwat.radius);
        if(d<gap){gap=d;victim=s;}
      }
      if(e.melee<1.55&&inReach(gap,weapon,true)){
        e.melee+=dt;
        if(e.wait<=0){
          const raw=e.heavy?18:8,damage=victim===h?this.magic.absorb(raw):raw;
          e.attack=1;e.wait=1.02;
          victim.hp=Math.max(0,victim.hp-damage);
          if(victim===h&&damage)h.hurt=1;
          if(victim===a)a.hurt=1;
          if(damage)this.cue('hurt',victim,0,damage);
        }
        continue;
      }
      e.z+=e.speed*dt*rate;
      const goal=e.z>0?0:e.lane;
      e.x+=bound(goal-e.x,-2*dt*rate,2*dt*rate);
      for(const other of this.enemies){
        if(other===e||other.hp<=0)continue;
        const x=e.x-other.x,z=e.z-other.z,d2=x*x+z*z;
        if(d2<1.1&&d2>0)e.x+=Math.sign(x||e.id-other.id)*(1.1-d2)*dt*2;
      }
      e.x=bound(e.x,-4.35,4.35);
      if(e.z>=4.65){e.hp=0;this.gate=Math.max(0,this.gate-(e.heavy?3:1));this.cue('leak',e);}
    }
    this.enemies=this.enemies.filter(e=>e.hp>0);
    if(!h.hp){
      h.hp=this.jaina.maxHp;h.x=-.45;h.z=0;h.hurt=1;
      this.magic.shield=false;this.magic.link=null;
      this.gate=Math.max(0,this.gate-3);this.notify('Hồi sinh · Cổng mất 3 điểm');
    }
    if(!this.gate){this.phase='lost';this.cue('end',h);return;}
    if(!this.enemies.length&&!this.remaining){
      this.earn(50);
      if(this.wave===waveLimit){this.phase='won';this.cue('end',h);return;}
      this.phase='break';this.rest=7;this.money+=250;
      a.hp=100;h.hp=Math.min(this.jaina.maxHp,h.hp+35);
      this.cue('wave',h);
    }
  }
}
