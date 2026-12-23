import {Battle} from '../artifacts/simulation.mjs';

// Forward only world state. Gear, cooldowns, position, summons and kills stay private.
function share(target,world,keys){
  for(const key of keys.split(' '))Object.defineProperty(target,key,{
    enumerable:true,get:()=>world[key],set:value=>{world[key]=value}
  });
}
const worldKeys='lanes troops cold used queued stage time wave waveIn spawnIn laneIn heroIn creepIn creepLevel rune runes eventIn nextEvent side gateCheck phaseTime bossDead bossClear rescued score powerUps';
const point=({x,z})=>({x,z});
const valid=n=>Number.isFinite(n)&&Math.abs(n)<10000;
const slot=(n,max)=>Number.isInteger(n)&&n>=0&&n<max;
export class Match {
  ids=new WeakMap();
  next=1;
  ticks=0;
  id=u=>{
    if(!u)return 0;
    if(!this.ids.has(u))this.ids.set(u,this.next++);
    return this.ids.get(u);
  };
  constructor(players,difficulty){
    this.players=players;
    const team=this.team=players.map(p=>new Battle(p.picks,difficulty));
    const first=this.first=team[0];
    first.game.lanes.forEach((lane,i)=>lane.active=lane.gates=i<players.length);
    team.forEach((b,i)=>{
      b.team=team;
      if(i){
        share(b,first,'castle guards units rescue rainCooldown bossPending fallen');
        share(b.game,first.game,worldKeys);
        b.game.teamClock=true;
      }
      b.game.lane=i;
      b.player.x=(i-(players.length-1)/2)*2;
      players[i].input=null;players[i].transaction=0;
    });
    this.stage=first.game.stage;
    this.side=null;
  }
  action(p,{key,value},host,now=Date.now()){
    const b=this.team[this.players.indexOf(p)],g=b.game,h=b.hero,bag=g.gear;
    if(g.ended)return;
    if(key==='move'){
      if(Array.isArray(value)&&value.length===4&&value.slice(0,3).every(valid))
        p.input=[...value.slice(0,3),value[3]===true,now];
      return;
    }
    if(key==='way'&&host&&typeof value==='boolean')g.way(value);
    if(key==='travel'&&slot(value,g.lanes.length))g.travel(value);
    if(key==='challenge'&&[4,5,6,7].includes(value))g.challenge(value);
    if(key==='cross')g.cross();
    if(key==='leave')g.leave();
    if(key==='takeRune')g.takeRune();
    if(key==='swap')g.swap();
    if(key==='target')b.selectTarget(b.units.find(u=>this.id(u)===value));
    if(key==='command'){
      if(['auto','follow','hold'].includes(value))b.command(value);
      else if(valid(value?.x)&&valid(value?.z))b.command(point(value));
    }
    this.transitions(b);
    if(['buy','use','drop','pick'].includes(key))p.transaction++;
    if(g.locked)return;
    if(key==='learn'&&slot(value,5))h.learn(value);
    if(key==='cast'&&slot(value,6)&&h.rank(value))b.cast(value);
    if(key==='repair'&&bag.gold>=500&&b.castle.hp<b.castle.max){
      bag.gold-=500;b.castle.hp=Math.min(b.castle.max,b.castle.hp+b.castle.max*.1);
    }
    if(key==='upgrade'&&bag.gold>=2000){
      bag.gold-=2000;b.castle.max+=1000;b.castle.hp+=1000;
    }
    if(!['buy','use','drop','pick'].includes(key))return;
    const obj=slot(value,Math.max(bag.loot.length,6))?(key==='pick'?bag.loot[value]:bag.slots[value]):null;
    if(key==='buy'&&typeof value==='string'&&bag.buy(value,g.itemEffect))g.gearChanged(key,value);
    if(['use','pick','drop'].includes(key)&&slot(value,key==='pick'?bag.loot.length:6)&&obj&&bag[key](value,g.itemEffect))
      g.gearChanged(key,obj.code);
    this.transitions(b);
  }
  step(now){
    const g=this.first.game;
    if(g.ended)return;
    this.ticks++;
    this.team.forEach((b,i)=>{
      const p=this.players[i];
      if(!p.ws){
        if(this.ticks%30===0){
          for(let n=0;n<5;n++)b.hero.learn(n);
          for(let n=0;n<6;n++)if(b.hero.rank(n)&&b.target(800))b.cast(n);
        }
        const u=b.target();
        if(u&&(!u.structure||!g.protectedStructures))b.selectTarget(u);
        b.step(0,0,true);
      }else{
        const [x,z,yaw,fire,t]=p.input??[0,0,b.player.yaw,false,0];
        b.player.yaw=yaw;
        if(now-t>450)b.step(0,0,false);else b.step(x,z,fire);
      }
      this.transitions(b);
    });
    this.first.worldStep();
    this.transitions(this.first);
  }
  transitions(source){
    const g=source.game;
    if(this.stage===g.stage&&this.side===g.side)return;
    this.stage=g.stage;this.side=g.side;
    for(const b of this.team)if(b!==source){
      b.game.positionVersion++;
      b.game.summons.length=0;
    }
  }
  view(index){
    const b=this.team[index],g=b.game,d=g.dual;
    const hero=h=>({...h,form:h.form??null,cooldowns:[...h.cooldowns]});
    const unit=u=>({...u,id:this.id(u),lifetime:undefined,pet:undefined});
    const world=Object.fromEntries(('lane positionVersion armor antiMagic invulnerable town log message kills waveKills '+worldKeys).split(' ').map(k=>[k,g[k]]));
    world.used=[...g.used];
    const effects=this.team.flatMap(t=>t.effects.map(e=>({...e,unit:unit(e.unit),attacker:e.attacker&&unit(e.attacker)})));
    return {type:'frame',transaction:this.players[index].transaction,world,gear:g.gear,active:hero(d.active),reserve:hero(d.reserve),lock:d.lock,revive:d.revive,
      player:b.player,facing:b.facing,units:b.visible().map(unit),castle:unit(b.castle),target:this.id(b.selectedTarget),
      squad:b.squad.map(this.id),order:b.order,destination:b.destination&&point(b.destination),
      monstersKilled:b.monstersKilled,skillKills:b.skillKills,flash:b.flash,flashOwner:b.flashOwner,tint:b.tint,
      effects,casts:this.team.flatMap(t=>t.casts),summonCasts:b.summonCasts,
      areas:b.areas.map(a=>({...a,point:point(a.point),victim:undefined,drain:a.drain&&point(a.drain)})),
      party:this.team.map(t=>({...t.player,yaw:t.facing,code:t.hero.model,hp:t.hp,max:t.power.hp,mp:t.mp,level:t.hero.level,alive:t.hero.alive,kills:t.monstersKilled}))};
  }
  clear(){
    for(const b of this.team)b.effects.length=b.casts.length=b.summonCasts.length=0;
  }
}
