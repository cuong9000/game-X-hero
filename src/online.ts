import * as T from 'three';
import {Battle} from './battle.js';
import {names,type Id,type Pair} from './dual.js';
import {roster,abilities} from './hero-skills.js';
import {difficulties,difficultyRules,type Difficulty} from './difficulty.js';
import {escapeText as esc} from './campaign-skill-icon.js';
import {rosterModel} from './roster-model.js';
import {createField} from './world-art.js';
import './online.css';

type Player={name:string,host:boolean,connected:boolean,ready:boolean,picks:Id[],google:boolean};
type Room={players:Player[],me:number,name:string,code:string,phase:string,difficulty:Difficulty,remaining:number,result?:{goal:string,kills:number[]}};
type Pose=Battle['player']&{code:string,alive:boolean,max:number,mp:number,level:number,kills:number};
const colors=['#6cbaff','#ff8472','#74edaa','#ffcf62'];
const signals=['Đánh dấu','Tấn công','Phòng thủ','Cần hỗ trợ','Nguy hiểm','Rút lui','Đánh Boss'];
const $=(id:string)=>document.getElementById(id)!;
const key='xhero.room';
const page=location.pathname;
const invite=new URLSearchParams(location.search).get('room')?.toUpperCase();
const showDifficulty=(d:Difficulty)=>difficultyRules(d).name;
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
    const label=this.room.players[m.i]!.name+' · '+signals[m.kind];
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

// Reuse the campaign miniatures in both mode cards without opening a second WebGL context.
function previewModes(renderer:T.WebGLRenderer){
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-3.5,3.5,1.65,-1.65,.1,40);
  camera.position.set(0,2.1,9);camera.lookAt(0,1.08,0);
  const light=new T.DirectionalLight(0xffe7be,2.3);
  light.position.set(3,6,4);
  scene.add(light,new T.HemisphereLight(0xe6ffff,0x81729f,1.8));
  const figures=['Hpal','Obla','Hamg','Hvwd'].map(id=>rosterModel(id));
  figures.forEach((model,i)=>{
    model.position.x=[0,-1.7,0,1.7][i]!;
    model.rotation.y=[.35,.48,.13,-.46][i]!;
    scene.add(model);
  });
  const cards=Array.from(document.querySelectorAll<HTMLCanvasElement>('.net-start canvas'));
  renderer.setSize(640,300,false);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let last=-1000;
  function paint(time:number){
    if(time-last<65)return;
    last=time;
    figures.forEach((m,i)=>m.rotation.y=[.35,.48,.13,-.46][i]!+.15*Math.sin(time*.001+i));
    cards.forEach((canvas,i)=>{
      figures.forEach((m,n)=>{m.visible=(n===0)===(i===0)});
      renderer.setClearColor(i?0x143e50:0x492e21,1);
      renderer.render(scene,camera);
      canvas.getContext('2d')!.drawImage(renderer.domElement,0,0,640,300);
    });
  }
  paint(0);
  if(!reduced)renderer.setAnimationLoop(paint);
  return ()=>{
    renderer.setAnimationLoop(null);renderer.setClearColor(0);
    for(const m of figures){m.material.dispose();m.geometry.dispose()}
  };
}

export function chooseMode(renderer:T.WebGLRenderer):Promise<Online|null>{
 return new Promise(resolve=>{
  const root=document.createElement('main');root.id='net';document.body.append(root);
  $('loading').hidden=true;
  let ws:WebSocket,room:Room|undefined,game:Online|undefined,user='',googleId='',leaving=false;
  let scene:T.Scene,camera:T.OrthographicCamera,field:ReturnType<typeof createField>|undefined;
  let models:ReturnType<typeof rosterModel>[]=[];
  let focus:Id|undefined,end=0;
  const send=(m:object)=>{if(ws?.readyState===1)ws.send(JSON.stringify(m))};
  const button=(id:string,label:string,disabled=false)=>'<button id="'+id+'" '+(disabled?'disabled':'')+'>'+label+'</button>';
  function quit(){
    leaving=true;sessionStorage.removeItem(key);send({type:'quit'});location.replace(page);
  }
  function clearScene(){
    if(!field)return;
    renderer.setAnimationLoop(null);
    field.dispose();field=undefined;
    for(const model of models){model.geometry.dispose();model.material.dispose()}
    models=[];scene.clear();
  }
  function screen(title:string,html:string){
    root.hidden=false;root.className='';
    root.innerHTML='<section class="net-box"><header>'+button('net-back','‹ Trở về')+'<h2>'+title+'</h2><small>X-HERO</small></header>'+html+'</section>';
    $('net-back').onclick=quit;
  }
  function login(){
    screen('Chơi Online','<div class="net-auth"><div id="net-google"></div><p>Chơi với tư cách khách</p><form id="guest"><input maxlength="24" placeholder="Tên người chơi" required autocomplete="nickname"><button>Vào sảnh</button></form></div>');
    $('guest').onsubmit=e=>{e.preventDefault();send({type:'login',name:root.querySelector('input')!.value})};
    if(!googleId){$('net-google').textContent='Đăng nhập Google chưa được cấu hình';return}
    const script=document.createElement('script');script.src='https://accounts.google.com/gsi/client';
    script.onload=()=>{
      const sdk=(window as any).google.accounts.id;
      sdk.initialize({client_id:googleId,callback:({credential}:{credential:string})=>send({type:'login',credential})});
      sdk.renderButton($('net-google'),{theme:'filled_blue',size:'large'});
    };
    document.head.append(script);
  }
  function lobby(){
    screen('Sảnh Online','<p>Xin chào, '+esc(user)+' <span id="room-count" role="status"></span></p><div class="net-row"><form id="create"><input maxlength="24" placeholder="Tên phòng"><button>Tạo phòng</button></form><form id="join"><input maxlength="6" placeholder="Mã phòng" required><button>Tham gia</button></form></div><h3>Phòng đang chờ</h3><div id="rooms"></div>');
    $('create').onsubmit=e=>{e.preventDefault();send({type:'create',name:$('create').querySelector('input')!.value})};
    $('join').onsubmit=e=>{e.preventDefault();send({type:'join',code:$('join').querySelector('input')!.value.trim().toUpperCase()})};
    if(invite){history.replaceState({},'',page);send({type:'join',code:invite})}
  }
  function waiting(r:Room){
    const me=r.players[r.me]!,custom=typeof r.difficulty==='number';
    screen(esc(r.name),'<div class="net-row"><b>Mã phòng · '+r.code+'</b>'+button('copy','Sao chép link')+
      '<label>Độ khó <select id="diff" '+(me.host?'':'disabled')+'>'+Object.entries(difficulties).map(([k,v])=>'<option value="'+k+'">'+v.name+'</option>').join('')+
      '<option value="custom">Extreme 5–999</option></select></label><form id="level" hidden><input type="number" required min="5" max="999" value="'+(custom?r.difficulty:5)+'"><button>Áp dụng</button></form></div>'+
      '<div class="net-grid">'+Array.from({length:4},(_,i)=>{
        const p=r.players[i];
        return '<article style="--tone:'+colors[i]+'"><small>'+(p?.host?'♛ CHỦ PHÒNG':'P'+(i+1))+'</small><strong>'+(p?esc(p.name)+(p.google?' ✓':''):'Trống')+'</strong>'+(p?p.ready?'✓ Sẵn sàng':'Chưa sẵn sàng':'')+'</article>';
      }).join('')+'</div><footer>'+button('ready',me.ready?'Hủy sẵn sàng':'Sẵn sàng')+
      (me.host?button('begin','Bắt đầu',r.players.length<2||!r.players.every(p=>p.ready)):'')+'</footer>');
    $('copy').onclick=async()=>{
      const link=location.origin+page+'?room='+r.code;
      try{await navigator.clipboard.writeText(link);notice('Đã sao chép link mời')}catch{prompt('Link mời',link)}
    };
    const diff=$('diff') as HTMLSelectElement;
    diff.value=custom?'custom':String(r.difficulty);
    const level=$('level');level.hidden=!custom||!me.host;
    diff.onchange=()=>{level.hidden=diff.value!=='custom';if(level.hidden)send({type:'difficulty',value:diff.value})};
    level.onsubmit=e=>{e.preventDefault();send({type:'difficulty',value:level.querySelector('input')!.valueAsNumber})};
    $('ready').onclick=()=>send({type:'ready'});
    if(me.host)$('begin').onclick=()=>send({type:'start'});
  }
  function draft(r:Room){
    root.hidden=false;root.className='net-draft';
    root.innerHTML='<header>'+button('net-back','‹ Rời phòng')+'<strong id="timer"></strong><small>'+showDifficulty(r.difficulty)+'</small></header><div id="court"></div><footer><div id="picks"></div><span id="choice"></span>'+button('pick','Chọn tướng',true)+'</footer>';
    $('net-back').onclick=quit;
    if(!field){
      scene=new T.Scene();camera=new T.OrthographicCamera(-1,1,1,-1,.1,200);
      field=createField(scene);
      camera.position.set(0,48,32);camera.lookAt(0,0,0);
      models=roster.map(id=>{const model=rosterModel(id);scene.add(model);return model});
    }
    const targets=roster.map(id=>{
      const btn=document.createElement('button');
      btn.dataset.hero=id;btn.setAttribute('aria-label',names[id]);
      const owner=r.players.findIndex(p=>p.picks.includes(id));
      btn.disabled=owner>=0||r.phase!=='draft'||r.players[r.me]!.picks.length===2;
      if(owner>=0){btn.style.color=colors[owner]!;btn.textContent='P'+(owner+1)}
      btn.onclick=()=>{focus=id;inspect()};
      $('court').append(btn);return btn;
    });
    function inspect(){
      if(focus&&targets[roster.indexOf(focus)]!.disabled)focus=undefined;
      ($('pick') as HTMLButtonElement).disabled=!focus;
      $('choice').textContent=focus?names[focus]+' · '+abilities[focus].slice(0,2).map(s=>s.name).join(', '):'Chạm vào tướng trên bản đồ';
    }
    inspect();
    $('pick').onclick=()=>{if(focus)send({type:'pick',id:focus})};
    $('picks').innerHTML=r.players.map((p,i)=>'<span style="color:'+colors[i]+'">'+esc(p.name)+' '+p.picks.length+'/2</span>').join(' ');
    let width=0,height=0;
    function resize(){
      width=innerWidth;height=innerHeight;
      const w=innerWidth,h=innerHeight,rect=$('court').getBoundingClientRect();
      const cols=w>h?9:5,rows=Math.ceil(roster.length/cols);
      const size=Math.min(rect.width/cols,rect.height/rows),scale=size/3.6;
      renderer.setSize(w,h,false);renderer.setPixelRatio(Math.min(1.5,devicePixelRatio));
      camera.left=-w/2/scale;camera.right=-camera.left;camera.top=h/2/scale;camera.bottom=-camera.top;camera.updateProjectionMatrix();
      models.forEach((model,i)=>{
        const x=(i%cols-(cols-1)/2)*size,y=(Math.floor(i/cols)-(rows-1)/2)*size;
        model.position.set(x/scale,.1,(y/scale+.52)/.832);
        Object.assign(targets[i]!.style,{width:size*.93+'px',height:size*.96+'px',left:w/2+x+'px',top:h/2+y+'px'});
      });
    }
    resize();
    renderer.setAnimationLoop(now=>{
      if(width!==innerWidth||height!==innerHeight)resize();
      $('timer').textContent=(r.phase==='load'?'Đang tải bản đồ':r.phase==='count'?'Vào trận':'Chọn 2 tướng')+' · '+Math.max(0,Math.ceil((end-Date.now())/1000))+'s';
      models.forEach((m,i)=>{
        m.rotation.y=.22*Math.sin(now*.001+i);
        m.material.emissive.setHex(focus===roster[i]?0x24766c:targets[i]!.textContent?0x341c07:0);
      });
      field!.update(camera,{x:0,z:0},false);
      renderer.render(scene,camera);
    });
    if(r.phase==='load'){renderer.render(scene,camera);send({type:'loaded'})}
  }
  function state(r:Room){
    const previous=room;room=r;end=Date.now()+r.remaining;
    if(r.phase==='wait'){
      if(game){location.reload();return}
      clearScene();waiting(r);return;
    }
    if(['load','draft','count'].includes(r.phase)){draft(r);return}
    clearScene();
    if(r.phase==='result'){
      if(game)game.room=r;
      document.querySelector<HTMLDialogElement>('#cp-panel')?.close();
      screen(esc(r.result!.goal),r.players.map((p,i)=>'<p>'+esc(p.name)+' · '+(r.result!.kills[i]??0)+' mạng</p>').join('')+
        (r.players[r.me]!.host?button('again','Về phòng chờ'):'Chờ chủ phòng'));
      if($('again'))$('again').onclick=()=>send({type:'again'});
      return;
    }
    root.hidden=true;
    if(!game){game=new Online(r,send);resolve(game)}
    else{
      game.room=r;game.battle.game.online!.host=r.players[r.me]!.host;
      if(previous)r.players.forEach((p,i)=>{if(p.connected!==previous.players[i]?.connected)notice(p.name+(p.connected?' đã trở lại':' · AI tiếp quản'))});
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
      if(room)notice('Đang kết nối lại…');
      else screen('Mất kết nối','<p>Đang thử lại máy chủ Online…</p>');
      setTimeout(connect,1800);
    };
    ws.onmessage=e=>{
      const m=JSON.parse(e.data);
      switch(m.type){
        case 'hello':{
          googleId=m.googleId;
          const token=sessionStorage.getItem(key);
          if(token)send({type:'resume',token});else login();
          break;
        }
        case 'expired':
          sessionStorage.removeItem(key);
          if(game||room)location.replace(page);else login();
          break;
        case 'login':sessionStorage.setItem(key,m.token);user=m.name;lobby();break;
        case 'error':notice(m.message);break;
        case 'room':state(m);break;
        case 'frame':game?.frame(m);break;
        case 'ping':game?.signal(m);break;
        case 'list':
          if(!$('rooms'))break;
          if(m.roomLimit){
            const full=m.roomCount>=m.roomLimit;
            $('room-count').textContent=' · '+m.roomCount+'/'+m.roomLimit+' phòng'+(full?' · Đã đủ phòng':'');
            $('create').querySelector('button')!.disabled=full;
          }
          $('rooms').textContent=m.rooms.length?'':m.roomCount?'Chưa có phòng nào đang chờ.':'Chưa có phòng. Hãy tạo phòng đầu tiên.';
          for(const item of m.rooms){
            const btn=document.createElement('button');
            btn.textContent=item.name+'  ·  '+showDifficulty(item.difficulty)+'  ·  '+item.count+'/4   ›';
            btn.disabled=item.count>=4;btn.onclick=()=>send({type:'join',code:item.code});$('rooms').append(btn);
          }
      }
    };
  }
  if(invite)sessionStorage.removeItem(key);
  if(invite||sessionStorage.getItem(key)){connect();return}
  root.innerHTML='<section class="net-start"><img src="/siege/emblem.svg" alt=""><h1>X-HERO</h1><small>THỦ THÀNH 3D</small><div><button id="solo"><canvas width="640" height="300"></canvas>Chơi 1 người<span>Chiến dịch cá nhân</span></button><button id="online"><canvas width="640" height="300"></canvas>Chơi Online<span>Phối hợp 2–4 người</span></button></div></section>';
  const dispose=previewModes(renderer);
  $('solo').onclick=()=>{dispose();root.remove();resolve(null)};
  $('online').onclick=()=>{dispose();screen('Chơi Online','Đang kết nối…');connect()};
 });
}
