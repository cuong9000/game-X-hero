import {bindLabels,tr} from './language.js';
import {gameText} from './game-text.js';
import * as T from 'three';
import {Battle} from './battle.js';
import type {Id,Pair} from './dual.js';
import type {Difficulty} from './difficulty.js';
import {escapeText as esc} from './campaign-skill-icon.js';
import './online.css';
import {createHall} from './online-lobby.js';
import {createOnlineDraft} from './online-draft.js';
import {mountModeSelect} from './mode-select.js';

type Player={name:string,host:boolean,connected:boolean,ready:boolean,picks:Id[]};
export type Room={players:Player[],me:number,name:string,autoName?:boolean,code:string,phase:string,difficulty:Difficulty,remaining:number,result?:{goal:string,kills:number[]}};
type Pose=Battle['player']&{code:string,alive:boolean,max:number,mp:number,level:number,kills:number};
const colors=['#6cbaff','#ff8472','#74edaa','#ffcf62'];
const signals=['Đánh dấu','Tấn công','Phòng thủ','Cần hỗ trợ','Nguy hiểm','Rút lui','Đánh Boss'];
const $=(id:string)=>document.getElementById(id)!;
const key='xhero.room';
const page=location.pathname;
const invite=new URLSearchParams(location.search).get('room')?.toUpperCase();
function notice(text:string){
  const el=document.createElement('aside');el.className='net-note';el.textContent=text;
  document.body.append(el);setTimeout(()=>el.remove(),3400);
}

// A server frame updates existing objects so target tracking and inventory selection survive.
export class Online {
  battle:Battle;
  party:Pose[]=[];
  private units=new Map<number,Battle['castle']>();
  private sent=0;
  private transaction=0;
  private labels:HTMLElement[]=[];
  private goal?:{x:number,z:number};
  private ping?:{x:number,z:number,until:number};
  aiming=-1;
  constructor(public room:Room,readonly send:(m:object)=>void){
    const mine=room.players[room.me]!;
    const b=this.battle=new Battle(mine.picks as unknown as Pair,room.difficulty);
    const g=b.game;
    const scoreboard=room.players.map((p,i)=>({name:p.name,color:colors[i]!,me:i===room.me,kills:null}));
    g.online={name:mine.name,host:mine.host,scoreboard,act:(k,v)=>{if(k==='quit'){sessionStorage.removeItem(key);send({type:'quit'});location.replace(page);return true}return this.act(k,v)}};
    const panel=document.createElement('section');
    panel.id='net-party';
    panel.innerHTML='<button id="net-toggle">Đồng đội</button><div id="net-stats" hidden></div><button id="net-call">Ping · P</button><div id="net-menu" hidden></div><span id="net-aim" hidden>Chạm bản đồ</span>';
    document.body.append(panel);
    const marker=document.createElement('span');marker.id='net-mark';marker.hidden=true;document.body.append(marker);
    $('net-toggle').onclick=()=>$('net-stats').hidden=!$('net-stats').hidden;
    const toggle=()=>{
      this.aiming=-1;$('net-aim').hidden=true;
      $('net-menu').hidden=!$('net-menu').hidden;
    };
    $('net-call').onclick=toggle;
    window.addEventListener('keydown',e=>{if(e.code==='KeyP'&&!e.repeat&&!(e.target instanceof HTMLInputElement))toggle()});
    signals.forEach((s,i)=>{
      const btn=document.createElement('button');btn.textContent=s;
      btn.onclick=()=>{
        toggle();
        if(!i){this.aiming=i;$('net-aim').hidden=false}
        else send({type:'ping',kind:i});
      };
      $('net-menu').append(btn);
    });
    bindLabels(panel,{
      'Đồng đội':'Team','Chạm bản đồ':'Tap the map','Đánh dấu':'Mark','Tấn công':'Attack',
      'Phòng thủ':'Defend','Cần hỗ trợ':'Need help','Nguy hiểm':'Danger','Rút lui':'Retreat','Đánh Boss':'Attack boss'
    });
  }
  act(key:string,value?:unknown){this.send({type:'act',key,value});return true}
  aim(e:PointerEvent,camera:T.Camera){
    if(this.aiming<0)return false;
    const ray=new T.Raycaster();
    ray.setFromCamera(new T.Vector2(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2),camera);
    const pos=ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),new T.Vector3());
    this.send({type:'ping',kind:this.aiming,x:pos?.x,z:pos?.z});
    this.aiming=-1;$('net-aim').hidden=true;return true;
  }
  signal(m:any){
    const label=this.room.players[m.i]!.name+' · '+$('net-menu').children[m.kind]!.textContent;
    notice(label);$('net-mark').textContent='◆ '+label;
    this.ping={x:m.x,z:m.z,until:performance.now()+4500};
    const ctx=new AudioContext(),tone=ctx.createOscillator(),gain=ctx.createGain();
    tone.frequency.value=660;gain.gain.value=.06;tone.connect(gain).connect(ctx.destination);
    tone.start();tone.stop(ctx.currentTime+.14);tone.onended=()=>void ctx.close();
  }
  draw(camera:T.Camera,now:number){
    const el=$('net-mark'),p=this.ping;
    this.party.forEach((pose,i)=>{
      if(i===this.room.me)return;
      let label=this.labels[i];
      if(!label){
        label=document.createElement('span');label.className='net-ally';
        label.style.color=colors[i]!;
        $('cp').before(label);this.labels[i]=label;
      }
      const v=new T.Vector3(pose.x,2.55,pose.z).project(camera);
      label.hidden=!pose.alive||v.z>1||v.z<0||Math.abs(v.x)>1||Math.abs(v.y)>1;
      label.textContent=this.room.players[i]!.name+' · '+Math.ceil(pose.hp/pose.max*100)+'%';
      label.style.left=(1+v.x)*50+'%';label.style.top=(1-v.y)*50+'%';
    });
    el.hidden=true;
    if(p&&now<p.until){
      const v=new T.Vector3(p.x,1,p.z).project(camera);
      el.hidden=v.z>1;
      el.style.left=Math.max(10,Math.min(90,(1+v.x)*50))+'%';
      el.style.top=Math.max(8,Math.min(92,(1-v.y)*50))+'%';
    }
  }
  move(now:number,x:number,z:number,held:boolean){
    if(this.goal){
      const p=this.battle.player;
      p.x+=(this.goal.x-p.x)*.55;p.z+=(this.goal.z-p.z)*.55;
    }
    if(now-this.sent<42)return;
    this.sent=now;
    this.act('move',[x,z,this.battle.player.yaw,held]);
  }
  frame(f:any){
    const b=this.battle,g=b.game,d=g.dual;
    Object.assign(g,f.world,{used:new Set(f.world.used)});
    for(const k of ['slots','loot'] as const){
      const list=g.gear[k];
      f.gear[k].forEach((item:any,i:number)=>{
        if(item&&list[i]?.code===item.code)Object.assign(list[i]!,item);else list[i]=item;
      });
      list.length=f.gear[k].length;
    }
    g.gear.gold=f.gear.gold;g.gear.lumber=f.gear.lumber;
    if(d.active.id!==f.active.id)[d.active,d.reserve]=[d.reserve,d.active];
    d.lock=f.lock;d.revive=f.revive;
    for(const k of ['active','reserve'] as const)Object.assign(d[k],f[k],{cooldowns:new Map(f[k].cooldowns)});
    const {yaw,x,z}=b.player;
    this.goal=f.player;
    const snap=Math.hypot(x-f.player.x,z-f.player.z)>2||!this.party.length;
    Object.assign(b.player,f.player,{yaw},snap?{}:{x,z});
    Object.assign(b.castle,f.castle);
    const next=new Map<number,Battle['castle']>();
    b.units=f.units.map((u:any)=>{
      const obj=u.id===f.castle.id?b.castle:Object.assign(this.units.get(u.id)??{},u);
      next.set(u.id,obj);return obj;
    });
    this.units=next;
    b.remoteSquad=f.squad.map((id:number)=>next.get(id)).filter(Boolean);
    // Restore skill identity for the HUD's channel indicators after JSON transport.
    for(const event of [...f.casts,...f.effects,...f.areas]){
      if(event.skill&&event.caster===b.hero.id)event.skill=b.hero.skills.find(s=>s.code===event.skill.code)??event.skill;
    }
    Object.assign(b,{selected:next.get(f.target),order:f.order,destination:f.destination,monstersKilled:f.monstersKilled,
      skillKills:f.skillKills,flash:f.flash,flashOwner:f.flashOwner,tint:f.tint,pulses:f.areas});
    if(!document.hidden){
      b.effects.push(...f.effects);b.casts.push(...f.casts);b.summonCasts.push(...f.summonCasts);
    }
    this.party=f.party;
    const state=g.online!;
    state.scoreboard.forEach((row,i)=>{row.kills=this.party[i]?.kills??(row.me?b.monstersKilled:null)});
    state.allies=this.party.flatMap((p,i)=>i===this.room.me||!p.alive?[]:[{x:p.x,z:p.z,color:colors[i]!}]);
    if(f.transaction!==this.transaction){
      this.transaction=f.transaction;
      state.onGear?.();delete state.onGear;
    }
    if(!$('net-stats').hidden)$('net-stats').innerHTML=this.party.map((p,i)=>{
      const user=this.room.players[i]!;
      return '<div style="color:'+colors[i]+'">'+esc(user.name)+(user.connected?'':' · AI')+' · Lv '+p.level+'<br>'+Math.ceil(p.hp)+' HP · '+Math.ceil(p.mp)+' MP</div>';
    }).join('');
  }
}

export function chooseMode(renderer:T.WebGLRenderer):Promise<Online|null>{
 return new Promise(resolve=>{
  const root=document.createElement('main');root.id='net';document.body.append(root);
  $('loading').hidden=true;
  let ws:WebSocket,room:Room|undefined,game:Online|undefined,leaving=false;
  let draft:ReturnType<typeof createOnlineDraft>|undefined;
  const send=(m:object)=>{if(ws?.readyState===1)ws.send(JSON.stringify(m))};
  function quit(){
    leaving=true;sessionStorage.removeItem(key);send({type:'quit'});location.replace(page);
  }
  const hall=createHall(root,renderer,send,quit,notice);
  function state(r:Room){
    const previous=room;room=r;
    if(['load','draft','count'].includes(r.phase)){
      hall.clear();
      draft??=createOnlineDraft(root,renderer,send,quit);
      draft.update(r);return;
    }
    draft?.dispose();draft=undefined;
    if(r.phase==='wait'){
      if(game){location.reload();return}
      hall.waiting(r);return;
    }
    if(r.phase==='result'){
      if(game)game.room=r;
      document.querySelector<HTMLDialogElement>('#cp-panel')?.close();
      hall.results(r);return;
    }
    hall.clear();
    root.hidden=true;
    if(!game){game=new Online(r,send);resolve(game)}
    else{
      game.room=r;game.battle.game.online!.host=r.players[r.me]!.host;
      if(previous)r.players.forEach((p,i)=>{if(p.connected!==previous.players[i]?.connected)notice(p.name+(p.connected?tr(' đã trở lại',' reconnected'):tr(' · AI tiếp quản',' · AI in control')))});
    }
  }
  function connect(){
    ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/play/');
    const socket=ws;
    const timeout=setTimeout(()=>{if(socket.readyState===WebSocket.CONNECTING)socket.close()},7000);
    ws.onopen=()=>clearTimeout(timeout);
    ws.onclose=e=>{
      clearTimeout(timeout);
      if(leaving)return;
      if(e.code===4001){sessionStorage.removeItem(key);location.replace(page);return}
      if(room)notice(tr('Đang kết nối lại…','Reconnecting…'));
      else hall.message(tr('Đang kết nối lại…','Reconnecting…'));
      setTimeout(connect,1800);
    };
    ws.onmessage=e=>{
      const m=JSON.parse(e.data);
      switch(m.type){
        case 'hello':{
          const token=sessionStorage.getItem(key);
          if(token)send({type:'resume',token});else hall.entry(invite);
          break;
        }
        case 'expired':
          sessionStorage.removeItem(key);
          if(game||room)location.replace(page);else hall.entry(invite);
          break;
        case 'login':
          sessionStorage.setItem(key,m.token);
          hall.lobby(m.name);
          if(invite){history.replaceState({},'',page);send({type:'join',code:invite})}
          break;
        case 'error':notice(gameText(m.message));break;
        case 'room':state(m);break;
        case 'frame':game?.frame(m);break;
        case 'ping':game?.signal(m);break;
        case 'list':hall.list(m);break;
      }
    };
  }
  function enterOnline(){
    hall.message(tr('Đang kết nối…','Connecting…'));connect();
  }
  if(invite)sessionStorage.removeItem(key);
  if(invite||sessionStorage.getItem(key)){enterOnline();return}
  const dispose=mountModeSelect(root,renderer);
  $('solo').onclick=()=>{dispose();root.remove();resolve(null)};
  $('online').onclick=()=>{dispose();enterOnline()};
 });
}
