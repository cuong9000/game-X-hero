import * as T from 'three';
import {Defense,tools,waveLimit,type Enemy,type Trap,type Effect} from './defense.js';
import {setToolArt} from './attack-art.js';
import {statusHud} from './status-ui.js';

export const el=(id:string)=>document.getElementById(id)!;
const text=(node:Element,value:string)=>{if(node.textContent!==value)node.textContent=value;};
const mobile=matchMedia('(pointer:coarse)');
const gem='<svg aria-hidden="true"><use href="#gem"/></svg>';
function meter(id:string){
  const root=el(id),hp=root.querySelector<HTMLElement>('.hp i')!,mp=root.querySelector<HTMLElement>('.mp i');
  return (health:number,mana=0)=>{
    hp.style.transform='scaleX('+health+')';
    if(mp)mp.style.transform='scaleX('+mana+')';
    root.classList.toggle('dead',health<=0);
  };
}
function drawMap(g:CanvasRenderingContext2D,game:Defense,locked:Enemy|undefined){
  const x=(n:number)=>116+n*6,y=(n:number)=>39+(n+36)*4.52;
  g.clearRect(0,0,232,244);
  g.lineWidth=3;g.strokeStyle='#e9cbb8';g.fillStyle='#84504a';
  g.beginPath();
  g.moveTo(100,20);g.lineTo(132,20);g.lineTo(132,39);
  for(const side of [1,-1]){
    for(let i=0;i<6;i++){
      const py=39+(side>0?i:6-i)*29,dir=side*29;
      g.lineTo(116+side*42,py);g.lineTo(116+side*42,py+dir*.34);
      g.lineTo(116+side*48,py+dir*.34);g.lineTo(116+side*48,py+dir*.7);
      g.lineTo(116+side*42,py+dir*.7);g.lineTo(116+side*42,py+dir);
    }
    if(side===1){g.lineTo(184,213);g.lineTo(184,230);g.lineTo(48,230);g.lineTo(48,213);}
  }
  g.lineTo(100,39);g.closePath();g.fill();g.stroke();
  g.fillStyle='#91edff';g.fillRect(100,218,32,8);
  for(const t of game.traps){
    g.fillStyle=t.kind===3?'#b6dc5a':'#eed38f';const w=t.kind===3?80:10;
    g.fillRect(x(t.x)-w/2,y(t.z)-2,w,4);
  }
  g.lineWidth=2;g.strokeStyle='#2a120d';
  for(const e of game.enemies){
    g.fillStyle=e.frozen?'#63e2ff':e.heavy?'#ff9022':'#ff201c';
    g.beginPath();g.arc(x(e.x),y(e.z),e.heavy?9:6,0,Math.PI*2);g.fill();g.stroke();
  }
  if(locked){
    g.save();
    g.strokeStyle='#ffde72';g.lineWidth=4;
    g.beginPath();g.arc(x(locked.x),y(locked.z),13,0,Math.PI*2);g.stroke();
    g.restore();
  }
  for(const p of [game.ally,game.hero]){
    if(!p.hp)continue;
    g.save();g.translate(x(p.x),y(p.z));g.rotate(-p.yaw);
    if(p===game.ally)g.scale(.75,.75);
    g.fillStyle=p===game.hero?'white':'#34eaff';g.lineWidth=3;
    g.beginPath();g.moveTo(0,-14);g.lineTo(10,9);g.lineTo(0,5);g.lineTo(-10,9);g.closePath();
    g.fill();g.stroke();g.restore();
  }
}

export function hud(select:(index:number)=>void){
  const hero=meter('hero'),ally=meter('ally'),enemy=meter('enemy');
  const enemyPanel=el('enemy'),name=enemyPanel.querySelector('strong')!;
  const statuses=statusHud(el('jaina-progress'),enemyPanel);
  const lock=el('enemy-lock');
  const map=(el('radar') as HTMLCanvasElement).getContext('2d')!;
  const buttons=tools.map(({name,cost,note},i)=>{
    const node=document.createElement('button');
    node.innerHTML='<i></i><kbd>'+(i+1)+'</kbd><em></em>'+(cost?'<span>'+gem+cost+'</span>':'');
    node.title=name+' · '+note;
    node.setAttribute('aria-label',name+(cost?' · '+cost+' tinh thể':''));
    setToolArt(node.querySelector('i')!,i);
    node.onclick=()=>select(i);
    el('tools').append(node);return node;
  });
  const ice=buttons[1]!.querySelector('em')!;
  const fire=el('fire');
  fire.innerHTML='<b aria-hidden="true"></b><kbd>A</kbd><span></span>';
  fire.setAttribute('aria-keyshortcuts','A');
  const weapon=fire.querySelector('b')!;
  const caption=fire.querySelector('span')!;
  let equipped=-1;
  function update(game:Defense,target:Enemy|undefined,cell:Trap|null,auto:boolean,camera:T.Camera){
    const {hero:h,ally:a,slot}=game;
    hero(h.hp/game.jaina.maxHp,h.mp/game.jaina.maxMp);ally(a.hp/100,a.mp/100);
    const building=slot>=2;
    if(building)target=undefined;
    enemyPanel.hidden=!target;
    const id=String(target?.id??'');
    if(enemyPanel.dataset.targetId!==id)enemyPanel.dataset.targetId=id;
    if(fire.dataset.auto!==String(auto))fire.dataset.auto=String(auto);
    const locked=auto?target:undefined;
    if(locked){
      v.set(locked.x,locked.heavy?1.3:1.03,locked.z).project(camera);
      lock.style.left=(v.x*50+50)+'%';lock.style.top=(50-v.y*50)+'%';
    }
    lock.toggleAttribute('hidden',!locked||v.z<0||v.z>1||Math.abs(v.x)>1||Math.abs(v.y)>1);
    statuses(game,target);
    if(target){
      text(name,target.heavy?'Orc giáp nặng':'Chiến binh Orc');
      enemy(target.hp/target.max);
    }
    text(el('gate'),String(game.gate));text(el('money'),game.money.toLocaleString('vi-VN'));
    text(el('wave'),game.wave+' / '+waveLimit);
    drawMap(map,game,locked);
    el('aim').dataset.mode=building?'build':slot===1?'ice':auto?'auto':'arcane';
    el('aim').dataset.hit=target?.hurt?'yes':'no';
    el('hud').style.boxShadow=h.hurt>0?'inset 0 0 14vh rgba(211,20,0,'+h.hurt+')':'';
    buttons.forEach((node,i)=>{
      const selected=String(i===slot);
      if(node.getAttribute('aria-pressed')!==selected)node.setAttribute('aria-pressed',selected);
      node.classList.toggle('poor',tools[i]!.cost>game.money);
      node.classList.toggle('cool',i===1&&(game.ice>0||h.mp<30));
    });
    text(ice,game.ice>0?String(Math.ceil(game.ice)):h.mp<30?'MP':'');
    const ready=game.phase==='ready';
    el('campaign-link').hidden=!ready||building;
    const action=mobile.matches?'Chạm':'Nhấp';
    text(el('start'),ready?(building?'':'Giữ cổng  ·  '+action+' để bắt đầu'):game.phase==='break'?'Đợt '+(game.wave+1)+' sau '+Math.ceil(game.rest)+'s  ·  Gọi ngay':'');
    if(equipped!==slot){
      equipped=slot;
      const label=building?'Đặt '+tools[slot]!.name:slot?'Băng phong':'Đánh thường · '+tools[0].name+' · '+tools[0].note;
      fire.title=label;
      fire.setAttribute('aria-label',label);
      fire.classList.toggle('equipped',slot!==0);
      setToolArt(weapon,slot);
      text(caption,building?'Đặt':slot?'Băng':'');
    }
    text(el('info'),cell?tools[slot]!.name+'  ·  '+(game.invalid(cell)||action+' để đặt'):
      building?'Ngắm xuống sàn':game.tipTime>0?game.message:slot===1?'Băng phong  ·  30 MP':'');
    el('hud').dataset.phase=game.phase;
  }
  const v=new T.Vector3();
  function number(f:Effect,camera:T.Camera){
    if(f.kind!=='strike'&&f.kind!=='kill')return;
    v.set(f.x,2.1,f.z).project(camera);
    if(v.z<0||v.z>1||Math.abs(v.x)>1||Math.abs(v.y)>1)return;
    const n=document.createElement('span'),gain=f.kind==='kill';
    n.className=gain?'gain':'';
    n.textContent=(gain?'+':'')+f.amount;
    n.style.left=(v.x*50+50)+'%';n.style.top=(50-v.y*50)+'%';
    n.onanimationend=()=>n.remove();el('numbers').append(n);
  }
  return {update,number};
}
