import {Gear,items,type GearHost} from './gear.js';
import {threshold,xpFor} from './combat-rules.js';
import {Dual,names,type Id,type Pair} from './dual.js';
import {spells} from './hero-catalog.js';
import {source} from './campaign-source.js';
import {holdToAutoSeconds} from './campaign-attack.js';
import {difficultyRules,type Difficulty} from './difficulty.js';

export type Stage='lane'|'open'|'survival'|'wait'|'final'|'boss'|'survival2'|'lost';
export type Special=1|2|3|4|5|6|7|8;
export const challenges={
  1:'Săn quái',2:items.I000!.label,3:items.I003!.label,4:'Ảnh của ta',
  5:'Tám ảo ảnh',6:'Linh thú',7:'Quỷ băng',8:'Trụ vững trước Muradin'
};
export const directions=['Tây','Bắc','Đông','Nam'];
export const marks=[[100,500,1000,2000],[20,40,60,80]] as const;
export const rewards=[1000,5000,25000,50000] as const;
export function stamp(ticks:number){
  const seconds=Math.ceil(ticks/10);
  return String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
}
type Formation={code:string,count:number,lane:number,wave:number,arrival?:'dragon'|'ambush',heroLevel?:number};
const darkHeroes=['Uear','Othr','Ekgg','Hlgr'];
const dragons=['nrdr','nser','nthr','nadr','ubdd'];
const assassins=['n00V','n00T','n00U','n00R','n00S'];
type Encounter={id:Special,intro:number,left:number|null,foes:string[],won:boolean,returnIn:number};
export type Summon={code:string,left:number,owner?:Id,x?:number,z?:number,bonus?:number,damage?:number,rate?:number,
  unitId?:string,parent?:Summon};
const finalForces=['u003','uswb','u004','o002','z000','odkt','e002','n00H','nssn','h005','zmar','nbel'];
const laneState=(index:number)=>({active:index===0,alive:true,gates:index===0,towers:0,level:1,race:0});

// Time in tenths of a second. Only CampaignBattle supplies combat events.
export class Campaign implements GearHost {
  readonly gear=new Gear();
  readonly dual:Dual;
  readonly lanes=source.centers.map((_,i)=>laneState(i));
  readonly cold=[true,true];
  readonly used=new Set<Special>();
  readonly log:string[]=[];
  readonly troops:Formation[]=[];
  readonly summons:Summon[]=[];
  readonly queued:Special[]=[];
  stage:Stage='lane';
  lane=0;
  time=0;
  score=0;
  kills=0;
  waveKills=0;
  wave=0;
  waveIn=2420;
  spawnIn:number|null=null;
  laneIn:number;
  heroIn:number;
  private heroRoad=0;
  private extremeTicks=0;
  powerUps=0;
  private powerIn=0;
  lightning?:()=>void;
  creepIn=6015;
  creepLevel=1;
  rune=false;
  runes=0;
  armor=0;
  antiMagic=0;
  invulnerable=0;
  town=0;
  eventIn:number|null=7510;
  nextEvent:Special=8;
  side:Encounter|null=null;
  private farmIndex=0;
  gateCheck=0;
  phaseTime=0;
  bossDead=false;
  bossClear=false;
  readonly rules:ReturnType<typeof difficultyRules>;
  readonly startingGold:number;
  get bossStat(){return 3000+this.rules.value*250;} // Dual heroes, one player.
  get protectedStructures(){return this.time<this.rules.preparation*10;}
  waveSize(n:number){return (this.rules.easy?1:2)*(5+n);}
  banish?:()=>boolean;
  rescued=false;
  message='';
  positionVersion=0;
  constructor(pair?:Pair,difficulty:Difficulty='normal',random=false){
    const r=this.rules=difficultyRules(difficulty);
    this.dual=new Dual(this.gear,pair,r.bonus);
    this.gear.gold=this.startingGold=random?r.randomGold:r.gold;
    this.laneIn=(r.preparation+r.laneSeconds)*10;
    this.heroIn=r.heroSeconds*10;
    this.gear.lumber=0; // farm counter, not an imported native wallet
    this.record(`Giữ nút vũ khí ${holdToAutoSeconds} giây để tự đánh`);
  }
  get ended(){return this.stage==='survival2'||this.stage==='lost';}
  get field(){return this.stage==='lane'||this.stage==='open'||this.stage==='survival';}
  get pausedField(){return this.side!==null&&[8,1,2,3].includes(this.side.id);}
  get locked(){
    return this.ended||!this.dual.active.alive||!!this.side?.intro||!!this.side?.returnIn||
      (this.stage==='final'&&this.phaseTime<source.unpause*10)||
      (this.stage==='boss'&&this.phaseTime<140);
  }
  get here(){return this.lanes[this.lane]!;}
  get portal(){
    return !this.side&&(this.stage==='open'||(this.stage==='final'&&this.phaseTime>=source.enablePortal*10)||this.stage==='survival2');
  }
  get room(){
    if(this.side)return 'special';
    if(this.stage==='open')return 'lane';
    if(this.stage==='wait')return 'survival';
    if(this.stage==='survival2')return 'boss';
    return this.stage;
  }
  get goal(){
    const s=this.side;
    if(s){
      if(s.returnIn)return 'Trở về căn cứ · '+stamp(s.returnIn);
      if(s.intro)return challenges[s.id]+' · '+stamp(s.intro);
      if(s.won)return s.id===2||s.id===3?'Nhặt chiến lợi phẩm trong Trang bị → Đồ rơi':'Quay về qua cổng';
      return challenges[s.id]+(s.left===null?'':' · '+stamp(s.left));
    }
    switch(this.stage){
      case 'lane':return this.gateCheck?'Kiểm tra 8 đường · '+stamp(this.gateCheck):'Phá Necropolis · '+this.lanes.filter(l=>l.active).length+' đường';
      case 'open':return 'Qua cổng vào Survival 1';
      case 'survival':return 'Phá hai tháp băng · '+this.cold.filter(v=>!v).length+'/2';
      case 'wait':return 'Đợt cuối · '+stamp(620-this.phaseTime);
      case 'final':return this.locked?'Vây thành · '+stamp(source.unpause*10-this.phaseTime):'Qua cổng gặp Magtheridon';
      case 'boss':return this.phaseTime<140?'Magtheridon · '+stamp(140-this.phaseTime):this.bossDead?'Dọn quân trong đấu trường':'Hạ Magtheridon';
      case 'survival2':return 'Đã mở Survival 2';
      case 'lost':return 'Thành đã thất thủ';
    }
  }
  notice(text:string){this.message=text;}
  private record(text:string){
    this.log.unshift(stamp(Math.floor(this.time/10)*10)+'   '+text);
    this.log.length=Math.min(60,this.log.length);
    this.notice(text);
  }
  private enter(stage:Stage){
    this.stage=stage;this.phaseTime=0;this.positionVersion++;
    this.record(this.goal);
  }
  swap(){
    if(this.locked||!this.dual.swap())return false;
    this.record(names[this.dual.active.id]+' tiếp quản 6 ô hành trang');
    return true;
  }
  level(){
    if(this.locked||!this.dual.levelEvent(this.dual.active.level+1))return false;
    this.record('Hai tướng đạt cấp '+this.dual.active.level+(this.dual.active.level===20?' · Đã mở kỹ năng cuối':''));
    return true;
  }
  itemEffect=(code:string)=>{
    if(this.locked||this.dual.active.paused)return false;
    if(code==='tpow'||code==='I00C'){
      const n=code==='tpow'?10:100;
      this.dual.reserve.increase(n);this.dual.active.increase(n);
      this.record('Hai tướng +'+n+' mỗi chỉ số');
      return true;
    }
    const h=this.dual.active;
    if(code==='tkno')return this.level();
    if(code==='I001')return this.banish?.()??false;
    if(code==='I002'){h.wounds=h.spent=0;return true;}
    if(code==='pghe'){h.wounds=Math.max(0,h.wounds-3000);return true;}
    if(code==='pgma'){h.spent=Math.max(0,h.spent-3000);return true;}
    if(code==='pnvu'){this.invulnerable=150;return true;}
    if(code==='pams'){this.antiMagic=150;return true;}
    if(code==='stwp'&&this.room==='lane'){this.town=50;return true;}
    if(code==='I00A'){this.armor=450;return true;}
    if(code==='wild'||code==='whwd'){
      this.summons.push(code==='wild'?{code:'nfra',left:1800}:{code:'ohwd',left:300});
      return true;
    }
    return false;
  };
  gearChanged=(action:'buy'|'pick'|'use'|'drop',code:string)=>{
    if(action==='pick'&&((this.side?.id===2&&code==='I000')||(this.side?.id===3&&code==='I003'))){
      this.finishSide();
    }
  };
  takeRune(){
    if(!this.rune||this.locked||this.side)return;
    this.itemEffect('I00A');this.rune=false;
    this.record('Rune giáp · +100 trong 45 giây');
  }
  travel(index:number){
    if(this.locked||this.side||this.stage!=='lane'||!this.lanes[index]?.gates)return;
    this.lane=index;this.positionVersion++;
  }
  way(open:boolean){
    if(this.stage!=='lane'||this.locked||this.side)return;
    const ordered=open?this.lanes:[...this.lanes].reverse();
    const lane=ordered.find(l=>open?!l.active&&l.alive:l.active&&this.lanes.indexOf(l)>=1);
    if(!lane)return;
    // CloseWay (11123–11205) never rebuilds a removed obstacle.
    lane.active=open;lane.gates=true;
    if(open)this.travel(this.lanes.indexOf(lane));
    this.record((open?'Mở':'Dừng sinh quân trên')+' đường '+(this.lanes.indexOf(lane)+1));
  }
  private spawn(code:string,count:number,lane=-1,wave=0){
    const existing=this.troops.find(t=>t.code===code&&t.lane===lane&&t.wave===wave);
    if(existing)existing.count+=count;
    else this.troops.push({code,count,lane,wave});
  }
  private attack(){
    this.lanes.forEach((l,i)=>{
      if(!l.active)return;
      const offset=l.race*5+Math.max(0,l.level-2);
      for(let k=0;k<(l.level===1?2:3);k++)this.spawn(source.lane[offset+k]!,l.level>=3?4:3,i);
      l.race=(l.race+1)%4;
    });
  }
  private extremeAttacks(){
    const r=this.rules,t=++this.extremeTicks;
    if(this.stage==='lane'&&--this.heroIn===0){
      this.heroIn=r.heroSeconds*10;
      const active=this.lanes.map((l,i)=>l.active?i:-1).filter(i=>i>=0);
      if(active.length){
        const lane=active[this.heroRoad%active.length]!,l=this.lanes[lane]!;
        this.heroRoad=(this.heroRoad+1)%active.length;
        // race points to the next army. HeroAttack uses the last army sent.
        const code=darkHeroes[(l.race+3)%4]!;
        this.troops.push({code,count:1,lane,wave:0,heroLevel:l.level});
        this.record('Tướng địch tiến công đường '+(lane+1));
      }
    }
    if(this.stage==='lane'&&this.powerIn&&--this.powerIn===0){
      this.powerUps++;
      if(this.powerUps<4)this.powerIn=3000;
      this.record('Quân địch được tăng cường tại bốn cửa · '+this.powerUps+'/4');
    }
    if(this.field&&t%3200===0){
      const code=dragons[t/3200-1];
      if(code){
        this.troops.push({code,count:2*(r.units-1),lane:-1,wave:0,arrival:'dragon'});
        this.record('Rồng tấn công từ hai hướng');
      }
    }
    if(t%3500===0){
      const code=assassins[t/3500-1];
      if(code){
        this.troops.push({code,count:5*r.units,lane:-1,wave:0,arrival:'ambush'});
        this.record('Sát thủ phục kích');
      }
    }
  }
  structure(code:'uzg1'|'unpl'|'ndt2',index=0,road=this.lane){
    if(this.side||this.locked)return;
    if(code==='ndt2'){
      if(this.stage!=='survival'||!this.cold[index])return;
      this.cold[index]=false;
      this.record('Tháp băng '+(index+1)+' đã đổ');
      if(this.cold.every(dead=>!dead)){
        this.waveIn=0;this.spawnIn=null;this.enter('wait');
      }
      return;
    }
    if(this.stage!=='lane'||this.protectedStructures||!this.lanes[road]?.gates)return;
    const l=this.lanes[road]!;
    if(code==='uzg1'&&l.towers<3){
      l.towers++;l.level=Math.max(l.level,l.towers+1);
      this.spawn('nrvd',this.rules.units,road);
      this.record('Tháp hồn '+l.towers+'/3 · Death Revenant xuất hiện');
    }
    if(code==='unpl'&&l.alive){
      l.active=false;l.alive=false;
      this.spawn('nmgd',this.rules.units,road);
      this.gear.dropLoot('flag');
      this.record('Necropolis sụp đổ · Magnataurus xuất hiện');
      this.gateCheck=30;
    }
  }
  cross(){
    if(!this.portal||this.locked)return;
    if(this.stage==='open')this.enter('survival');
    else if(this.stage==='final')this.enter('boss');
  }
  bossEvent(event:'death'|'clear'){
    if(this.stage!=='boss'||this.side||this.locked)return;
    if(event==='death'){
      this.bossDead=true;
      this.record('Đã hạ Magtheridon · Tiêu diệt quân địch còn lại trong đấu trường');
    }else if(this.bossDead){
      this.bossClear=true;this.score+=750;
      this.enter('survival2');
    }
  }
  castle(destroyed:boolean){
    if(this.ended||this.pausedField||this.stage==='boss')return;
    if(destroyed){this.side=null;this.enter('lost');return;}
    if(this.rules.extreme||this.rescued)return;
    this.rescued=true;this.record('Máu nhà chính còn 30% hoặc thấp hơn · Muradin đến cứu viện');
  }
  death(){
    if(this.locked)return;
    const h=this.dual.active;
    if(h.id==='Otch'&&h.ultimate&&!h.cooldowns.get('AOre')){
      h.wounds=0;h.cooldowns.set('AOre',spells.AOre.ranks[0].Cool);
      this.record(spells.AOre.name);return;
    }
    if(this.gear.consumeAnkh()){this.dual.active.wounds=0;this.record('Ankh · Hồi sinh tại chỗ');return;}
    this.dual.death(this.dual.active);
    if(this.side)this.finishSide();
    this.record('Hồi sinh miễn phí sau 15 giây');
  }
  gainXp(level:number,isHero=false,summoned=false){
    const h=this.dual.active;
    if(this.ended||!h.alive||h.level===30)return;
    h.xp+=xpFor(level,isHero,summoned);
    while(h.level<30&&h.xp>=threshold(h.level+1)){
      this.dual.levelEvent(h.level+1);
      this.record('Hai tướng lên cấp '+h.level);
    }
  }
  countKill(wave:boolean){
    if(this.ended||this.side?.id===1)return;
    const counters=wave?[++this.kills,++this.waveKills]:[++this.kills];
    counters.forEach((v,i)=>{
      const milestones:readonly number[]=marks[i]!;
      const rank=milestones.indexOf(v);
      if(rank<0)return;
      this.gear.gold+=rewards[rank]!;
      this.record(v+(i?' quân đợt đặc biệt':' mạng')+' · +'+rewards[rank]+' vàng');
      if(rank===3)this.queued.push(i?3:2);
    });
    this.checkEvent();
  }
  private checkEvent(){
    if(this.side||this.locked||!this.field)return;
    const next=this.queued.shift();
    if(next)this.beginSide(next);
  }
  challenge(id:4|5|6|7){
    if(this.side||this.locked||!this.field||this.used.has(id))return;
    if(id===4||id===5)this.used.add(id);
    this.beginSide(id);
  }
  private beginSide(id:Special){
    const enemies:Record<Special,string[]>={
      1:Array(10).fill(source.farm[0]),2:['H001'],3:['H001','H003'],4:[this.dual.active.id],
      5:Array(8).fill(this.dual.active.id),6:['E000'],7:['E001'],8:['Hmbr']
    };
    this.side={id,intro:id===1||id===8?90:id===2||id===3?120:60,
      left:id===8?1200:id<=3?1800:null,foes:enemies[id],won:false,returnIn:0};
    this.positionVersion++;this.summons.length=0;
    if(id===2||id===3)this.restore();
    this.record('Thử thách · '+challenges[id]);
  }
  defeatSide(index:number){
    const s=this.side;
    if(!s||this.locked||s.id===8||!s.foes[index])return;
    const code=s.foes.splice(index,1)[0]!;
    if(s.id===1){
      this.gear.lumber++;
      if(s.foes.length<=1){
        // Special1Attack resets index to 1 on >= 10 before creating the next group.
        this.farmIndex=(this.farmIndex+1)%9;
        const next=this.rules.easy&&this.farmIndex===2?'n00Y':source.farm[this.farmIndex];
        s.foes.push(...Array(10).fill(next));
      }
      return;
    }
    if(s.id===2||s.id===3){
      const loot=s.id===2?'I000':code==='H003'?'I00C':'I003';
      this.gear.dropLoot(loot);this.record('Vật phẩm rơi ra · '+items[loot]!.label);
      if(code==='H001')s.won=true;
      return;
    }
    if(s.foes.length)return;
    if(s.id===4){
      this.dual.active.increase(100);this.dual.reserve.increase(100);
      this.record('+100 sức mạnh, nhanh nhẹn và trí tuệ cho cả hai');
    }else{
      this.used.add(s.id);
      const loot=s.id===5?'nspi':s.id===6?'I008':'I009';
      this.gear.dropLoot(loot);this.record('Vật phẩm rơi ra · '+items[loot]!.label);
    }
    s.won=true;
  }
  leave(){
    const s=this.side;
    if(s&&s.id>=4&&s.id<=7&&!this.locked)this.finishSide();
  }
  private restore(){
    const h=this.dual.active;
    h.wounds=h.spent=0;h.clearBuffs();h.cooldowns.clear();
    this.armor=this.invulnerable=this.antiMagic=0;
  }
  private finishSide(){
    const s=this.side;
    if(!s)return;
    this.restore();this.summons.length=0;
    if(s.id===8){this.nextEvent=1;this.eventIn=7500;}
    if(s.id===1&&this.stage==='lane')this.levelField(4);
    this.record('Kết thúc · '+challenges[s.id]);
    this.side=null;this.positionVersion++;
    this.checkEvent();
  }
  private levelField(n:number){
    this.creepLevel=n;
    if(n===4&&this.rules.extreme)this.powerIn=3000;
    this.creepIn=n===2?5000:n===3?4000:0;
    this.lanes.forEach((l,i)=>{
      l.level=Math.max(n,l.level);
      if(l.active)this.spawn(dragons[n-2]!,this.rules.units,i);
    });
    this.record('Quân địch trên các đường đạt cấp '+n);
  }
  private timeline(){
    if(!this.pausedField&&this.waveIn&&--this.waveIn===0){
      this.wave++;
      this.spawnIn=50;
      if(this.wave<12)this.waveIn=2420;
      this.record('Báo động · Đợt '+this.wave+' từ phía '+directions[(this.wave-1)%4]);
    }
    if(this.spawnIn!==null){
      if(this.spawnIn>0)this.spawnIn--;
      else if(!this.pausedField){
        const code=source.waves[this.wave-1]!,count=this.waveSize(this.wave);
        this.spawn(code,count,-1,this.wave);
        this.record('Đợt đặc biệt '+this.wave+' · '+count+' quân địch xuất hiện');
        this.spawnIn=null;
      }
    }
    if(this.time%3000===0&&this.runes<5){
      this.rune=true;this.runes++;this.record('Rune giáp xuất hiện · '+this.runes+'/5');
    }
    if(this.stage==='lane'&&!this.pausedField){
      if(--this.laneIn===0){this.attack();this.laneIn=this.rules.laneSeconds*10;}
      if(this.creepIn>0&&--this.creepIn===0&&this.creepLevel<3)this.levelField(this.creepLevel+1);
      if(this.gateCheck&&--this.gateCheck===0&&!this.lanes.some(l=>l.active))this.enter('open');
    }
    if(this.stage==='survival'&&!this.pausedField&&this.time%150===0){
      if(this.cold[0])this.spawn('u000',10);
      if(!this.rules.easy&&this.cold[1])this.spawn('n000',10);
    }
    if(this.eventIn!==null&&!this.pausedField&&--this.eventIn===0){
      this.queued.push(this.nextEvent);this.eventIn=null;
    }
    this.checkEvent();
  }
  private specialTick(){
    const s=this.side;
    if(!s)return;
    if(s.returnIn){if(--s.returnIn===0)this.finishSide();return;}
    if(s.intro){s.intro--;return;}
    if(s.left!==null&&--s.left===0){
      if(s.id===8){
        this.gear.gold+=50000;this.record('Sống sót trước Muradin · +50.000 vàng');
      }
      if(s.id===1||s.id===8)s.returnIn=100;
      else this.finishSide();
    }
  }
  private elapsed=0;
  advance(seconds:number){
    if(!Number.isFinite(seconds)||seconds<=0)return;
    this.elapsed+=seconds*10;
    while(this.elapsed>=1-1e-8&&!this.ended){
      this.elapsed--;this.tick();
    }
  }
  online?:import('./gear.js').OnlineActions;
  teamClock=false;
  private tick(){
    if(!this.teamClock){this.time++;this.phaseTime++;}
    this.gear.tick(.1);
    if(this.dual.tick()){this.positionVersion++;this.record('Đã hồi sinh tại thành');}
    if(this.town&&--this.town===0)this.positionVersion++;
    if(this.armor)this.armor--;
    if(this.invulnerable)this.invulnerable--;
    if(this.antiMagic)this.antiMagic--;
    for(let i=this.summons.length-1;i>=0;i--)if(--this.summons[i]!.left<=0)this.summons.splice(i,1);
    if(this.teamClock)return;
    const wasPaused=this.pausedField;
    this.specialTick();
    if(this.field){if(!wasPaused||this.pausedField)this.timeline();}
    else if(this.stage==='wait'&&this.phaseTime===620){
      this.enter('final');this.dual.active.cooldowns.clear();
    }else if(this.stage==='final'){
      if(this.phaseTime===120){
        for(const k of finalForces)this.spawn(k,9);
        this.spawn('ubdd',2);
        if(!this.rules.easy)for(const k of ['Ubal','Nbbc','Eevi','Hapm'])this.spawn(k,1);
        for(const k of ['nmgr','n00I','e003','h006'])this.spawn(k,20);
        this.record('Vòng quân vây thành');
      }
      if(this.phaseTime===source.enablePortal*10)this.record('Cổng Boss 1 đã mở');
    }else if(this.stage==='boss'&&this.phaseTime===150){
      for(let i=this.troops.length-1;i>=0;i--)if(!this.troops[i]!.wave)this.troops.splice(i,1);
    }
    if(this.rules.extreme&&this.stage!=='boss'){
      // LightningAttack is periodic. Dragon and assassin timers pause in forced events.
      if(this.time>=2400&&this.time%2400<20*this.rules.lightning&&this.time%20===0)this.lightning?.();
      if(!wasPaused)this.extremeAttacks();
    }
  }
}
