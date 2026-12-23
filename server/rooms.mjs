import {randomBytes,randomInt} from 'node:crypto';
import {WebSocketServer} from 'ws';
import {OAuth2Client} from 'google-auth-library';
import {difficulties,roster} from '../artifacts/simulation.mjs';
import {Match} from './match.mjs';

const clean=value=>typeof value==='string'?value.replace(/[<>\x00-\x1f]/g,'').trim().slice(0,24):'';
const send=(ws,data)=>{if(ws?.readyState===1)ws.send(JSON.stringify(data))};
const google=new OAuth2Client();
const ROOM_LIMIT=10;
export function attach(server,googleId=process.env.GOOGLE_CLIENT_ID,clock=Date.now){
  const sockets=new WebSocketServer({noServer:true,maxPayload:8192,perMessageDeflate:{threshold:512}});
  const rooms=new Map(),sessions=new Map();
  server.on('upgrade',(req,socket,head)=>{
    if(!['/play','/play/'].includes(req.url)&&!(process.env.XHERO_MOUNTED==='1'&&req.url==='/'))return;
    const origin=req.headers.origin;
    if(!origin||!(process.env.GAME_ORIGIN?origin===process.env.GAME_ORIGIN:
      ['https://'+req.headers.host,'http://'+req.headers.host].includes(origin)))return socket.destroy();
    sockets.handleUpgrade(req,socket,head,ws=>sockets.emit('connection',ws));
  });
  function list(){
    const data={type:'list',roomCount:rooms.size,roomLimit:ROOM_LIMIT,rooms:[...rooms.values()].filter(r=>r.phase==='wait').map(r=>({
      code:r.code,name:r.name,count:r.players.length,difficulty:r.difficulty
    }))};
    for(const ws of sockets.clients)if(ws.user&&!ws.user.room)send(ws,data);
  }
  function publish(r){
    const players=r.players.map(p=>({name:p.name,google:p.google,ready:p.ready,connected:!!p.ws,picks:p.picks,host:r.host===p}));
    r.players.forEach((p,me)=>send(p.ws,{type:'room',code:r.code,name:r.name,phase:r.phase,difficulty:r.difficulty,
      players,me,remaining:Math.max(0,r.deadline-clock()),result:r.result}));
  }
  function detach(p,quit){
    p.ws=null;
    if(quit)sessions.delete(p.token);
    const r=p.room;
    if(!r){sessions.delete(p.token);return;}
    if((r.phase==='wait'&&(quit||!r.returning))||r.phase==='result'){
      r.players.splice(r.players.indexOf(p),1);
      sessions.delete(p.token);
    }else p.until=quit?0:clock()+(r.phase==='wait'?15000:120000);
    if(r.host===p&&!(r.phase==='wait'&&r.returning&&!quit))r.host=r.players.find(x=>x.ws);
    if(!r.players.some(x=>x.ws||x.until>clock())){
      rooms.delete(r.code);for(const x of r.players)sessions.delete(x.token);
    }
    publish(r);list();
  }
  function phase(r,next,duration=0){
    r.phase=next;r.deadline=clock()+duration;
    publish(r);list();
  }
  function countdown(r){
    const free=roster.filter(id=>!r.players.some(p=>p.picks.includes(id)));
    for(const p of r.players)while(p.picks.length<2)p.picks.push(free.splice(randomInt(free.length),1)[0]);
    phase(r,'count',5000);
  }
  sockets.on('connection',ws=>{
    send(ws,{type:'hello',googleId});
    const error=message=>send(ws,{type:'error',message});
    ws.alive=true;ws.on('pong',()=>ws.alive=true);
    ws.on('error',()=>ws.terminate());
    ws.on('close',()=>{if(ws.user?.ws===ws)detach(ws.user,false)});
    let since=0,n=0,busy=false;
    ws.on('message',async raw=>{
      const now=clock();
      if(now-since>=1000){since=now;n=0;}
      if(++n>80||busy)return;
      try{
        const msg=JSON.parse(raw);
        if(!msg||typeof msg!=='object')return;
        const {type}=msg;
        let p=ws.user;
        if(!p){
          if(type==='resume'){
            p=sessions.get(msg.token);
            if(!p||p.until<=now||!p.room?.players.includes(p))return send(ws,{type:'expired'});
            const old=p.ws;
            p.ws=ws;ws.user=p;p.until=Infinity;p.input=null;
            old?.close(4001);
            p.room.host??=p;
            if(p.room.phase==='wait')list();
            publish(p.room);return;
          }
          if(type!=='login')return;
          let name=clean(msg.name);
          if(msg.credential){
            if(!googleId)return error('Chưa cấu hình Google.');
            busy=true;
            const ticket=await google.verifyIdToken({idToken:msg.credential,audience:googleId});
            name=clean(ticket.getPayload()?.name);
            busy=false;
            if(ws.readyState!==1)return;
          }
          if(!name)return error('Hãy nhập tên người chơi.');
          const token=randomBytes(32).toString('hex');
          p=ws.user={name,token,ws,google:!!msg.credential,until:Infinity};
          sessions.set(token,p);
          send(ws,{type:'login',token,name});list();return;
        }
        if(p.ws!==ws)return;
        if(type==='quit'){detach(p,true);ws.user=null;send(ws,{type:'expired'});return;}
        let r=p.room;
        if(!r){
          if(type==='create'){
            if(rooms.size>=ROOM_LIMIT)return error(`Đã đủ ${ROOM_LIMIT} phòng. Hãy tham gia phòng có sẵn hoặc chờ một phòng đóng.`);
            let code;
            do{code=randomBytes(3).toString('hex').toUpperCase()}while(rooms.has(code));
            r={name:clean(msg.name)||'Đội '+p.name,host:p,players:[],phase:'wait',code,difficulty:'normal',deadline:0};
            rooms.set(code,r);
          }else if(type==='join'){
            r=rooms.get(msg.code);
            if(!r||r.phase!=='wait'||r.players.length>=4)return error('Phòng đã đầy, đang chơi hoặc không tồn tại.');
          }else return;
          Object.assign(p,{room:r,picks:[],ready:false,loaded:false});
          r.players.push(p);publish(r);list();return;
        }
        const host=r.host===p;
        if(r.phase==='wait'){
          if(type==='ready')p.ready=!p.ready;
          else if(type==='difficulty'&&host){
            const d=msg.value;
            if(!(typeof d==='string'&&Object.hasOwn(difficulties,d)||Number.isInteger(d)&&d>=5&&d<=999))return;
            r.difficulty=d;r.players.forEach(x=>x.ready=false);list();
          }else if(type==='start'&&host&&r.players.length>=2&&r.players.every(x=>x.ready&&x.ws)){
            return phase(r,'load',45000);
          }else return;
          publish(r);
        }else if(r.phase==='load'&&type==='loaded'){
          p.loaded=true;
          if(r.players.every(x=>x.loaded))phase(r,'draft',60000);
        }else if(r.phase==='draft'&&type==='pick'){
          if(!roster.includes(msg.id)||p.picks.length>=2||r.players.some(x=>x.picks.includes(msg.id)))return error('Tướng đã được chọn.');
          p.picks.push(msg.id);
          if(r.players.every(x=>x.picks.length===2))countdown(r);else publish(r);
        }else if(r.phase==='play'){
          if(type==='act')r.match.action(p,msg,host,now);
          if(type==='ping'&&Number.isInteger(msg.kind)&&msg.kind>=0&&msg.kind<7&&now-(p.lastPing??0)>1200){
            p.lastPing=now;
            const i=r.players.indexOf(p),{x,z}=r.match.team[i].player;
            const valid=Number.isFinite(msg.x)&&Number.isFinite(msg.z)&&Math.abs(msg.x)<=110&&msg.z>=-202&&msg.z<=110;
            for(const xPlayer of r.players)send(xPlayer.ws,{type:'ping',i,kind:msg.kind,x:valid?msg.x:x,z:valid?msg.z:z});
          }
        }else if(r.phase==='result'&&type==='again'&&host){
          for(const x of r.players)if(!x.ws)sessions.delete(x.token);
          r.players=r.players.filter(x=>x.ws);
          r.players.forEach(x=>Object.assign(x,{ready:false,picks:[],loaded:false}));
          r.returning=true;delete r.result;delete r.match;phase(r,'wait');
        }
      }catch(e){busy=false;error('Không xử lý được yêu cầu. Hãy thử lại.');}
    });
  });
  const heartbeat=setInterval(()=>{
    for(const ws of sockets.clients){if(!ws.alive)ws.terminate();else{ws.alive=false;ws.ping()}}
  },15000);
  const loop=setInterval(()=>{
    const now=clock();
    for(const r of rooms.values()){
      for(const p of [...r.players])if(!p.ws&&p.until<=now){
        sessions.delete(p.token);
        if(r.phase==='wait'||r.phase==='result')detach(p,true);
      }
      if(!r.players.some(p=>p.ws||p.until>now)){
        if(rooms.delete(r.code))list();
        continue;
      }
      try{
        if(now>=r.deadline){
          if(r.phase==='load'){
            if(r.players.some(p=>p.ws&&!p.loaded)){
              for(const p of r.players)if(!p.ws)sessions.delete(p.token);
              r.players=r.players.filter(p=>p.ws);
              r.players.forEach(p=>{p.ready=p.loaded=false;send(p.ws,{type:'error',message:'Quá thời gian tải bản đồ.'})});
              phase(r,'wait');
            }else phase(r,'draft',60000);
          }else if(r.phase==='draft')countdown(r);
          else if(r.phase==='count'){r.match=new Match(r.players,r.difficulty);phase(r,'play');}
        }
        if(r.phase!=='play')continue;
        const m=r.match;m.step(now);
        if(m.ticks%2===0||m.first.game.ended){
          r.players.forEach((p,i)=>{if(p.ws&&p.ws.bufferedAmount<131072)send(p.ws,m.view(i))});
          m.clear();
        }
        if(m.first.game.ended){
          r.result={goal:m.first.game.goal,kills:m.team.map(b=>b.monstersKilled)};
          phase(r,'result');
        }
      }catch(e){
        console.error(e);
        r.result={goal:'Trận đấu bị gián đoạn',kills:[]};phase(r,'result');
      }
    }
  },1000/30);
  server.on('close',()=>{clearInterval(loop);clearInterval(heartbeat);sockets.close()});
  return sockets;
}
