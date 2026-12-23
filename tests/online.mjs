import {mock} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {WebSocket} from 'ws';
import {attach} from '../server/rooms.mjs';
import {Match} from '../server/match.mjs';
import {roster} from '../artifacts/simulation.mjs';

const players=Array.from({length:4},(_,i)=>({picks:roster.slice(i*2,i*2+2),ws:true}));
const match=new Match(players,'normal');
const [owner,guest]=match.team;
const act=(i,key,value)=>match.action(players[i],{key,value},i===0);
{
  const duo=[{picks:['Hpal','Obla'],ws:true},{picks:['Otch','Hamg'],ws:true}];
  const game=new Match(duo,'normal');
  const guestAction=(key,value)=>game.action(duo[1],{key,value},false);
  guestAction('learn',0);
  guestAction('cast',0);
  const duration=new Map(game.view(1).active.cooldowns).get('AOsh');
  assert(duration>2);
  guestAction('swap');
  for(let i=0;i<60;i++)game.step(Date.now());
  const frame=game.view(1);
  assert.equal(frame.reserve.id,'Otch');
  assert(Math.abs(new Map(frame.reserve.cooldowns).get('AOsh')-(duration-2))<1e-8);
  assert.deepEqual(frame.active.cooldowns,[]);
  assert.deepEqual(game.view(0).active.cooldowns,[]);
  guestAction('swap');
  assert.deepEqual(game.view(1).active.cooldowns,frame.reserve.cooldowns);
  console.log('PASS online reserve cooldown advances once per step and survives swap back');
}
assert.equal(owner.game.lanes.filter(l=>l.active).length,4);
act(1,'way',false);
assert.equal(owner.game.lanes.filter(l=>l.active).length,4);
act(0,'way',false);
assert.equal(guest.game.lanes.filter(l=>l.active).length,3);
act(0,'way',true);
assert.equal(guest.game.lanes.filter(l=>l.active).length,4);
const gold=owner.game.gear.gold;
act(1,'upgrade');
assert.equal(owner.castle.max,11000);
assert.equal(guest.game.gear.gold,gold-2000);
assert.equal(owner.game.gear.gold,gold);
for(let i=0;i<1200;i++)match.step(Date.now());
assert.equal(guest.game.time,400);
assert.equal(guest.units,owner.units);
assert.ok(guest.units.some(u=>!u.structure&&!u.ally));
const victim=guest.units.find(u=>!u.structure&&!u.ally);
guest.hit(victim,1e9,'Spells');
owner.hit(victim,1e9,'Spells');
assert.equal(guest.game.kills,1);
assert.equal(owner.game.kills,0);
for(let i=0;i<4;i++)assert.deepEqual(match.view(i).party.map(p=>p.kills),[0,1,0,0]);
assert.equal(owner.game.gear.gold,gold);
act(1,'challenge',4);
match.step(Date.now());
assert.equal(owner.game.side.id,4);
assert.equal(guest.game.side,owner.game.side);
assert.equal(guest.units.filter(u=>u.zone==='special').length,1);
console.log('PASS one clock, shared enemies, host lanes, private payments, last hit, arena');

let offset=0;
const server=createServer(),wss=attach(server,()=>Date.now()+offset);
server.listen(0,'127.0.0.1');await once(server,'listening');
const host='127.0.0.1:'+server.address().port;
const clients=[];
async function connect(name,token){
  const ws=new WebSocket('ws://'+host+'/play',{origin:'http://'+host});
  clients.push(ws);
  const messages=[];
  ws.on('message',raw=>messages.push(JSON.parse(raw)));
  const send=(type,data={})=>ws.send(JSON.stringify({type,...data}));
  async function wait(type,predicate=()=>true){
    const end=Date.now()+9000;
    while(Date.now()<end){
      const i=messages.findIndex(m=>m.type===type&&predicate(m));
      if(i>=0)return messages.splice(0,i+1).at(-1);
      await new Promise(done=>setTimeout(done,15));
    }
    throw Error(name+' timeout '+type+' '+messages.at(-1)?.phase);
  }
  assert.deepEqual(await wait('hello'),{type:'hello'});
  if(token)send('resume',{token});
  else{send('login',{name});token=(await wait('login')).token}
  return {send,wait,ws,token};
}
try{
  const group=await Promise.all(['A','B','C','D','E'].map(n=>connect(n)));
  const [a,b,c,d,e]=group;
  a.send('create');
  const {code,players}=await a.wait('room');
  assert.equal(players[0].name,'A');
  assert.ok(!('google' in players[0]));
  for(const p of [b,c,d]){p.send('join',{code});await p.wait('room')}
  e.send('join',{code});await e.wait('error');
  b.send('difficulty',{value:999});b.send('ready');
  assert.equal((await b.wait('room',r=>r.players[1].ready)).difficulty,'normal');
  a.send('difficulty',{value:'easy'});
  assert.ok((await b.wait('room',r=>r.difficulty==='easy')).players.every(p=>!p.ready));
  a.send('start');
  for(const p of [a,b,c,d])p.send('ready');
  const all=await a.wait('room',r=>r.players.every(p=>p.ready));
  assert.equal(all.phase,'wait');
  a.send('start');
  await Promise.all(group.slice(0,4).map(async p=>{
    await p.wait('room',r=>r.phase==='load');p.send('loaded');
    await p.wait('room',r=>r.phase==='draft');
  }));
  a.send('pick',{id:roster[0]});
  await b.wait('room',r=>r.players[0].picks.length===1);
  b.send('pick',{id:roster[0]});await b.wait('error');
  for(let i=1;i<7;i++)group[Math.floor(i/2)].send('pick',{id:roster[i]});
  await d.wait('room',r=>r.players.flatMap(p=>p.picks).length===7);
  offset+=60001;
  const count=await a.wait('room',r=>r.phase==='count');
  assert.equal(new Set(count.players.flatMap(p=>p.picks)).size,8);
  offset+=5001;
  const start=await a.wait('frame');
  assert.equal(start.party.length,4);
  assert.equal(start.world.lanes.filter(l=>l.active).length,4);
  // One live game is hidden from the list but still occupies a room.
  const hosts=await Promise.all(Array.from({length:9},(_,i)=>connect('Host'+i)));
  const waiting=await Promise.all(hosts.map(p=>{p.send('create');return p.wait('room')}));
  const full=await e.wait('list',m=>m.roomCount===10);
  assert.equal(full.roomLimit,10);
  assert.equal(full.rooms.length,9);
  e.send('create');
  assert.match((await e.wait('error')).message,/10 phòng/);
  const joining=await connect('Join at capacity');
  joining.send('join',{code:waiting[0].code});
  assert.equal((await joining.wait('room')).players.length,2);
  hosts[1].send('quit');
  await e.wait('list',m=>m.roomCount===9);
  e.send('create');await e.wait('room');
  e.send('quit');await e.wait('expired');
  e.send('login',{credential:'obsolete'});
  assert.equal((await e.wait('error')).message,'Hãy nhập tên người chơi.');
  e.send('login',{name:' E '});
  assert.equal((await e.wait('login')).name,'E');
  console.log('PASS name-only login, reject credential without a name and allow retry');
  for(const p of [...hosts,joining])p.ws.close();
  await e.wait('list',m=>m.roomCount===1);
  console.log('PASS ten rooms including active games, reject eleventh, allow joining and reuse freed slot');
  b.send('act',{key:'swap'});
  await b.wait('frame',m=>m.active.id===roster[3]);
  b.send('act',{key:'move',value:[1,0,0,false]});
  await a.wait('frame',m=>m.party[1].x>start.party[1].x);
  b.send('ping',{kind:2});await a.wait('ping',m=>m.kind===2);
  a.ws.close();
  await b.wait('room',r=>r.players[1].host&&!r.players[0].connected);
  const back=await connect('A',a.token);
  await back.wait('frame',m=>m.world.time>=start.world.time&&m.active.id===roster[0]);
  e.send('join',{code});await e.wait('error');
  c.ws.close();
  await b.wait('room',r=>!r.players[2].connected);
  offset+=120001;
  const late=await connect('C',c.token);await late.wait('expired');
  await b.wait('frame',m=>m.party.length===4);
  const step=Match.prototype.step;
  mock.method(Match.prototype,'step',function(now){
    step.call(this,now);this.first.game.castle(true);
  },{times:1});
  const result=await b.wait('room',m=>m.phase==='result');
  assert.equal(result.result.goal,'Thành đã thất thủ');
  b.send('again');
  const rematch=await b.wait('room',m=>m.phase==='wait');
  assert.equal(rematch.players.length,3);
  assert.ok(rematch.players.every(p=>!p.ready&&!p.picks.length));
  mock.restoreAll();
  console.log('PASS defeat and return to lobby');
  console.log('PASS draft autofill and expired reconnect');
  console.log('PASS four sockets, eight heroes, full/locked room, ready reset, unique picks, swap, movement, ping, migration, resume');
}finally{
  for(const c of clients)c.terminate();
  for(const c of wss.clients)c.terminate();
  server.close();
}
