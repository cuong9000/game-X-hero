import {language,tr} from './language.js';
import {gameText} from './game-text.js';
import {itemLabel} from './descriptions.js';
import type {Battle} from './battle.js';
import {items} from './gear.js';
import {emblem} from './gear-ui.js';
import {desktopHint,touchUI} from './campaign-skill-icon.js';
import {enterLandscape} from './mobile-display.js';
import './field-tools.css';
import {castle,roads,boss,ice} from './world.js';

export function fieldTools(hud:HTMLElement,b:Battle){
  const g=b.game;
  const bar=document.createElement('div'),box=document.createElement('div');
  bar.id='field-bag';box.id='field-radar';
  box.innerHTML='<canvas width="300" height="300" aria-label="Bản đồ khu vực"></canvas><div id="field-stage"></div>';
  bar.setAttribute('role','group');
  bar.setAttribute('aria-label','Hòm đồ');
  const profile=hud.querySelector<HTMLElement>('.cp-profile')!;
  const party=hud.querySelector<HTMLElement>('#cp-party')!;
  if(touchUI){
    hud.classList.add('touch-hud');
    const fullscreen=hud.querySelector<HTMLButtonElement>('#cp-fullscreen')!;
    const hint=document.createElement('div');
    hint.id='cp-display-tip';hint.setAttribute('role','status');
    hint.innerHTML='<span>Bật tự động xoay rồi xoay ngang thiết bị.</span> <span>Bật toàn màn hình trong menu trình duyệt.</span>';
    hud.append(hint);
    fullscreen.onclick=()=>{
      hint.classList.remove('manual-rotation','manual-fullscreen');
      const webkitDocument=document as Document & {webkitFullscreenElement?:Element;webkitExitFullscreen?:()=>Promise<void>|void};
      if(document.fullscreenElement||webkitDocument.webkitFullscreenElement){
        const exit=document.exitFullscreen??webkitDocument.webkitExitFullscreen;
        if(exit)void Promise.resolve(exit.call(document)).catch(()=>hint.classList.add('manual-fullscreen'));
      }else void enterLandscape(hint);
    };
    const tabs=document.createElement('div');
    tabs.id='field-switch';
    tabs.innerHTML='<button aria-controls="field-radar">Bản đồ</button><button aria-controls="field-info">Thông tin</button>';
    profile.id='field-info';
    party.prepend(tabs,box,profile);
    hud.append(bar,profile.querySelector('#cp-buffs')!);
    const buttons=tabs.querySelectorAll('button');
    function showInfo(info:boolean){
      box.hidden=info;
      profile.hidden=!info;
      buttons.forEach((button,i)=>button.setAttribute('aria-pressed',String(info===(i===1))));
    }
    buttons.forEach((button,i)=>button.onclick=()=>showInfo(i===1));
    showInfo(false);
  }else{
    profile.append(bar);
    party.prepend(box);
  }
  const canvas=box.querySelector('canvas')!,ctx=canvas.getContext('2d')!;
  const overview=document.createElement('button');
  overview.id='world-view';overview.title='Toàn cảnh'+desktopHint(' · V');overview.textContent='⛶';
  overview.setAttribute('aria-label','Toàn cảnh bản đồ');
  box.append(overview);
  const orders=hud.querySelector<HTMLElement>('#cp-orders')!;
  const labels={auto:'Tự đánh',follow:'Theo',hold:'Giữ',move:'Di chuyển',attack:'Tấn công'};
  const status=document.createElement('strong');
  const cycle=document.createElement('button');
  const nextMode=()=>b.order==='auto'?'follow':b.order==='follow'?'hold':'auto';
  cycle.onclick=()=>b.command(nextMode());
  orders.append(status,cycle);
  const x=(v:number)=>12+(v-b.bounds.left)*276/(b.bounds.right-b.bounds.left);
  const z=(v:number)=>12+(v-b.bounds.top)*276/(b.bounds.bottom-b.bounds.top);
  canvas.onpointerdown=e=>{
    const r=canvas.getBoundingClientRect();
    if(!b.squad.length){g.notice('Chưa có quân triệu hồi di chuyển được');return;}
    const {left,right,top,bottom}=b.bounds;
    const point={x:left+((e.clientX-r.left)*300/r.width-12)*(right-left)/276,
      z:top+((e.clientY-r.top)*300/r.height-12)*(bottom-top)/276};
    const near=b.visible().filter(u=>!u.ally).map(u=>({u,d:Math.hypot(x(u.x)-x(point.x),z(u.z)-z(point.z))}))
      .sort((a,b)=>a.d-b.d)[0];
    b.command(near&&near.d<12?near.u:point);
    g.notice('Triệu hồi · '+labels[b.order]);
  };
  function use(i:number){
    if(g.locked)return;
    const item=g.gear.slots[i];
    if(!item)return g.notice('Ô '+(i+1)+' trống');
    const def=items[item.code]!;
    if(g.online){g.online.act('use',i);return}
    const ok=g.gear.use(i,g.itemEffect);
    g.notice(def.label+(ok?'':item.cooldown?' · '+Math.ceil(item.cooldown)+'s':
      def.mode==='death'?' · Tự hồi sinh':def.mode==='wear'?' · Đang trang bị':' · Chưa thể dùng'));
  }
  const buttons=g.gear.slots.map((_,i)=>{
    const btn=document.createElement('button');
    btn.onclick=()=>use(i);bar.append(btn);return btn;
  });
  function update(){
    buttons.forEach((btn,i)=>{
      const obj=g.gear.slots[i],cd=Math.ceil(obj?.cooldown??0);
      const key=[language,obj?.code,obj?.charges,cd].join('/');
      if(btn.dataset.state===key)return;
      btn.dataset.state=key;
      btn.title=desktopHint((i+1)+' · ')+(obj?itemLabel(obj.code):tr('Trống','Empty'));
      btn.setAttribute('aria-label',btn.title);
      btn.setAttribute('aria-keyshortcuts',String(i+1));
      btn.innerHTML=(obj?emblem(obj.code):desktopHint('<kbd>'+(i+1)+'</kbd>'))+
        (obj?.charges?'<small>'+obj.charges+'</small>':'')+(cd?'<b>'+cd+'</b>':'');
    });
    const count=b.squad.length;
    orders.hidden=!count;
    if(count){
      const text=count+tr(' quân',count===1?' unit':' units');
      if(status.textContent!==text)status.textContent=text;
      if(cycle.dataset.mode!==b.order||cycle.lang!==language){
        cycle.lang=language;
        cycle.dataset.mode=b.order;
        cycle.textContent=gameText(labels[b.order])+' ↻';
        cycle.title=tr('Chuyển sang ','Switch to ')+gameText(labels[nextMode()]);
        cycle.setAttribute('aria-label',tr('Quân triệu hồi · ','Summons · ')+gameText(labels[b.order])+'. '+cycle.title);
      }
    }
    ctx.clearRect(0,0,300,300);
    ctx.fillStyle='#163139';ctx.fillRect(8,8,284,284);
    if(!g.side){
      for(const [i,r] of roads.entries()){
        ctx.strokeStyle=g.lanes[i]!.active?'#d8ac62':'#537174';ctx.lineWidth=5;
        ctx.beginPath();ctx.moveTo(x(castle.x),z(castle.z));ctx.lineTo(x(r.base.x),z(r.base.z));ctx.stroke();
      }
      for(const p of ice){
        ctx.strokeStyle='#628497';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x(castle.x),z(castle.z));
        ctx.lineTo(x(p.x),z(p.z));ctx.lineTo(x(boss.x),z(boss.z));ctx.stroke();
      }
      ctx.fillStyle='#d098f5';ctx.fillRect(x(boss.x)-6,z(boss.z)-6,12,12);
      if(g.portal){ctx.strokeStyle='#83ffdc';ctx.beginPath();ctx.arc(x(b.portal.x),z(b.portal.z),10,0,2*Math.PI);ctx.stroke();}
    }
    for(const u of b.visible()){
      const a=x(u.x),c=z(u.z);
      ctx.fillStyle=u.ally?'#67ffe0':'#ff605e';ctx.strokeStyle='#070e19';
      ctx.beginPath();
      if(u.structure)ctx.rect(a-6,c-6,12,12);else ctx.arc(a,c,5,0,2*Math.PI);
      ctx.fill();ctx.stroke();
    }
    for(const a of g.online?.allies??[]){
      ctx.fillStyle=a.color;ctx.strokeStyle='#071423';ctx.lineWidth=3;
      ctx.beginPath();ctx.arc(x(a.x),z(a.z),9,0,Math.PI*2);ctx.fill();ctx.stroke();
    }
    if(count&&b.destination){
      ctx.strokeStyle='#fff199';ctx.lineWidth=4;ctx.beginPath();
      ctx.arc(x(b.destination.x),z(b.destination.z),15,0,2*Math.PI);ctx.stroke();
    }
    if(b.hero.alive){
      ctx.save();ctx.translate(x(b.player.x),z(b.player.z));ctx.rotate(-b.player.yaw);
      ctx.beginPath();ctx.moveTo(0,-17);ctx.lineTo(12,11);ctx.lineTo(0,7);ctx.lineTo(-12,11);ctx.closePath();
      ctx.fillStyle='#ffdc64';ctx.fill();ctx.strokeStyle='#271508';ctx.stroke();ctx.restore();
    }
  }
  return {use,update};
}
