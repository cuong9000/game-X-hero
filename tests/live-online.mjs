import {WebSocket} from 'ws';
import assert from 'node:assert/strict';

const origin='https://game.cuongnm.click';
const clients=[];
async function login(name){
  const socket=new WebSocket('wss://game.cuongnm.click/play/',{origin,handshakeTimeout:8000});
  clients.push(socket);
  const queue=[];
  socket.on('message',data=>queue.push(JSON.parse(data)));
  socket.on('error',err=>console.log(err.message));
  const send=(type,fields={})=>socket.send(JSON.stringify({type,...fields}));
  async function wait(type,ok=()=>true){
    const end=Date.now()+15000;
    while(Date.now()<end){
      while(queue.length){
        const m=queue.shift();
        if(m.type==='error')throw Error(m.message);
        if(m.type===type&&ok(m))return m;
      }
      await new Promise(done=>setTimeout(done,30));
    }
    throw Error(name+' timed out waiting for '+type);
  }
  await wait('hello');
  send('login',{name});
  await wait('login');
  return {wait,send};
}
try{
 const [a,b]=await Promise.all(['QA-1','QA-2'].map(login));
 const lobby=await a.wait('list');
 assert.equal(lobby.roomLimit,10);
 assert.ok(lobby.roomCount>=0&&lobby.roomCount<=10);
 console.log('PASS live room limit',lobby.roomLimit);
 a.send('create',{name:'X-Hero QA'});
 const {code}=await a.wait('room');
 b.send('join',{code});
 await a.wait('room',m=>m.players.length===2);
 console.log('PASS two players in one room');
 a.send('ready');b.send('ready');
 await a.wait('room',m=>m.players.every(x=>x.ready));
 a.send('start');
 await Promise.all([a,b].map(async(p,i)=>{
   await p.wait('room',m=>m.phase==='load');p.send('loaded');
   await p.wait('room',m=>m.phase==='draft');
   for(const id of i?['Otch','Oshd']:['Hpal','Obla'])p.send('pick',{id});
 }));
 const [first,second]=await Promise.all([a.wait('frame'),b.wait('frame')]);
 assert.equal(first.party.length,2);assert.equal(second.active.id,'Otch');
 for(const frame of [first,second]){
   assert.deepEqual(frame.party.map(player=>player.kills),[0,0]);
 }
 console.log('PASS per-player kill counters on both clients');
 b.send('act',{key:'move',value:[1,0,0,false]});
 await a.wait('frame',m=>m.party[1].x>first.party[1].x);
 b.send('act',{key:'learn',value:0});
 b.send('act',{key:'cast',value:0});
 b.send('act',{key:'swap'});
 await a.wait('frame',m=>m.party[1].code==='Oshd');
 const swapped=await b.wait('frame',m=>m.reserve.id==='Otch');
 const initial=new Map(swapped.reserve.cooldowns).get('AOsh');
 assert.ok(initial>0);
 await b.wait('frame',m=>new Map(m.reserve.cooldowns).get('AOsh')<initial-1);
 console.log('PASS live reserve cooldown');
 console.log('PASS WSS shared game, movement and swap');
}finally{
 for(const s of clients)if(s.readyState===1)s.send(JSON.stringify({type:'quit'}));
 await new Promise(done=>setTimeout(done,250));
 for(const s of clients)s.terminate();
}
