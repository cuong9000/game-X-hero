import type {Defense} from './defense.js';
import {level20Skill,maxLevel,skills} from './jaina.js';
import {isMelee} from './range.js';
import {spellArt} from './spell-art.js';
import './jaina-ui.css';
import './combat-wheel.css';

export function jainaUI(game:Defense,callbacks:{cast:(index:number)=>void;pause:(value:boolean)=>void}){
  const status=document.createElement('section');
  status.id='jaina-progress';
  status.setAttribute('aria-label','Cấp và kinh nghiệm Jaina');
  status.innerHTML=`<strong>Jaina <small>· Đại pháp sư</small></strong>
    <div id="jaina-xp" role="progressbar" aria-label="Kinh nghiệm"><i></i><span id="jaina-level"></span></div>
    <div class="jaina-combat">
      <div><i class="tool-art"></i><div>Công<b data-stat="attack"></b></div></div>
      <div><i>${spellArt(6)}</i><div>Khiên<b data-stat="shield"></b></div></div>
    </div>
    <div class="jaina-attributes">
      <div>Sức mạnh <b data-stat="str"></b></div>
      <div>Nhanh nhẹn <b data-stat="agi"></b></div>
      <div>Trí tuệ <b data-stat="int"></b></div>
    </div>
    <button id="jaina-open" aria-haspopup="dialog">Kỹ năng · K</button>`;
  document.getElementById('party')!.append(status);
  const stat=(name:string)=>status.querySelector('[data-stat="'+name+'"]')!;
  const fields={attack:stat('attack'),shield:stat('shield'),str:stat('str'),agi:stat('agi'),int:stat('int')};
  const hotbar=document.getElementById('jaina-actions')!;
  const keys=['Q','W','E','R'];
  function action(key:string,label:string,index:number){
    const button=document.createElement('button');
    button.type='button';button.dataset.skill=String(index);
    button.setAttribute('aria-label',label+' · '+key);
    button.setAttribute('aria-keyshortcuts',key);
    button.className='spell';
    button.innerHTML='<kbd>'+key+'</kbd><b>'+spellArt(index)+'</b><span></span>';
    button.onclick=()=>{callbacks.cast(index);update();};
    hotbar.append(button);return button;
  }
  const actions=keys.map((key,i)=>action(key,skills[i]!.label,i));
  const shield=action('S','Khiên mana',6);
  const rain=action('D',level20Skill.label,5);
  const health=document.createElement('span'),mana=document.createElement('span');
  document.querySelector('#hero .hp')!.append(health);
  document.querySelector('#hero .mp')!.append(mana);
  const panel=document.createElement('dialog');
  panel.id='jaina-panel';
  panel.setAttribute('aria-labelledby','jaina-title');
  panel.innerHTML=`<header><i class="face"></i><div><small>ĐẠI PHÁP SƯ</small><h2 id="jaina-title">Jaina</h2></div>
    <div class="jaina-points"></div><button id="jaina-close" aria-label="Đóng kỹ năng">×</button></header>
    <div id="jaina-stats"></div><div id="jaina-skills"></div>
    <footer>
      <div><i>${spellArt(6)}</i><div><b>S · Khiên mana</b><p>Bật hoặc tắt khiên. Mỗi MP chặn 2 sát thương. Tốn 25 MP để bật, hồi 10 giây.</p></div></div>
      <div><i>${spellArt(5)}</i><div><b>D · Mưa băng</b><p>Tự mở ở cấp 20. Gọi 20 vụ nổ băng gây choáng. Tốn 500 MP, hồi 120 giây.</p></div></div>
    </footer>`;
  document.body.append(panel);
  const rows=skills.map((skill,i)=>{
    const row=document.createElement('article');
    row.dataset.skillRow=String(i);
    row.innerHTML='<i>'+spellArt(i)+'</i><div class="jaina-description"><strong>'+skill.label+'</strong><span class="jaina-original">'+skill.name+'</span><p>'+skill.description+'</p><span class="jaina-requirement"></span></div><div class="jaina-learn"><b class="jaina-rank"></b><button type="button" data-learn="'+i+'">Học</button></div>';
    row.querySelector('button')!.onclick=()=>{game.jaina.learn(i);update();};
    panel.querySelector('#jaina-skills')!.append(row);
    return row;
  });
  function close(){
    if(!panel.open)return;
    panel.close();
  }
  function toggle(){
    if(panel.open){close();return;}
    if(game.ended)return;
    callbacks.pause(true);
    panel.showModal();
    update();
  }
  status.querySelector('button')!.onclick=toggle;
  panel.querySelector<HTMLButtonElement>('#jaina-close')!.onclick=close;
  panel.oncancel=e=>{e.preventDefault();close();};
  panel.onclose=()=>{if(!panel.open)callbacks.pause(false);};
  panel.addEventListener('click',e=>{if(e.target===panel){const r=panel.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();}});
  function write(node:Element,value:string){if(node.textContent!==value)node.textContent=value;}
  function spellState(button:HTMLButtonElement,remaining:number,duration:number,caption:string){
    const cooling=remaining>0;
    button.classList.toggle('cooling',cooling);
    if(cooling){
      const angle=Math.round(360*(1-remaining/duration))+'deg';
      if(button.style.getPropertyValue('--recovered')!==angle)button.style.setProperty('--recovered',angle);
    }
    write(button.querySelector('span')!,cooling?Math.ceil(remaining)+'s':caption);
  }
  function update(){
    const p=game.jaina;
    write(fields.attack,String(p.attack));
    write(fields.shield,game.magic.shield?'Bật':'Tắt');
    write(fields.str,String(Number(p.str.toFixed(1))));
    write(fields.agi,String(p.agi));
    write(fields.int,String(Number(p.int.toFixed(1))));
    const capped=p.level>=maxLevel;
    write(health,Math.ceil(game.hero.hp)+' / '+p.maxHp);
    write(mana,Math.floor(game.hero.mp)+' / '+p.maxMp);
    write(status.querySelector('#jaina-level')!,'Cấp '+p.level+' · '+(capped?'Tối đa':Math.floor(p.xp)+' / '+p.nextXp+' XP'));
    const xp=status.querySelector<HTMLElement>('#jaina-xp')!;
    xp.setAttribute('aria-valuemin','0');xp.setAttribute('aria-valuemax',String(capped?1:p.nextXp));
    xp.setAttribute('aria-valuenow',String(capped?1:Math.floor(p.xp)));
    xp.querySelector<HTMLElement>('i')!.style.width=(capped?100:p.xp/p.nextXp*100)+'%';
    write(status.querySelector('button')!,'Kỹ năng  [K]'+(p.points?'  +'+p.points:''));
    status.querySelector('button')!.classList.toggle('available',p.points>0&&skills.some((_,i)=>p.level>=p.requirement(i)));
    actions.forEach((button,i)=>{
      const rank=p.ranks[i]??0,cool=p.cooldowns[i]??0,skill=skills[i]!,cost=skill.cost[Math.max(0,rank-1)]??0;
      button.disabled=game.ended||!rank||cool>0||game.hero.mp<cost;
      button.classList.toggle('unlearned',!rank);
      button.title=skill.label+' · '+(rank?'Bậc '+rank+' · '+cost+' MP':'Chưa học · cấp '+skill.requiredLevel);
      const required=p.level<skill.requiredLevel;
      spellState(button,cool,skill.cooldown[rank-1]??1,!rank?(required?'Cấp '+skill.requiredLevel:'Chưa học'):game.hero.mp<cost?'MP':'');
    });
    const magic=game.magic;
    shield.disabled=game.ended||(!magic.shield&&(magic.shieldCooldown>0||game.hero.mp<25));
    shield.classList.toggle('active',magic.shield);
    shield.setAttribute('aria-pressed',String(magic.shield));
    shield.title='Khiên mana · '+(magic.shield?'Đang bật · nhấn để tắt':'25 MP · hồi 10s');
    spellState(shield,magic.shield?0:magic.shieldCooldown,10,magic.shield?'Bật':game.hero.mp<25?'MP':'');
    rain.hidden=p.level<20;
    rain.disabled=game.ended||p.level<20||magic.rainCooldown>0||game.hero.mp<500;
    rain.title='Mưa băng · 500 MP · hồi 120s';
    spellState(rain,magic.rainCooldown,level20Skill.cooldown,game.hero.mp<level20Skill.cost?'MP':'');
    if(!panel.open)return;
    write(panel.querySelector('#jaina-stats')!,'Cấp '+p.level+' / 30  ·  STR '+Number(p.str.toFixed(1))+'  ·  AGI '+p.agi+'  ·  INT '+Number(p.int.toFixed(1))+'  ·  Công '+p.attack+'  ·  HP '+Math.ceil(game.hero.hp)+' / '+p.maxHp+'  ·  MP '+Math.floor(game.hero.mp)+' / '+p.maxMp+'\n'+(isMelee(game.weapon)?'Cận chiến':'Đánh xa')+' · '+game.weapon.type+'  ·  Tầm đánh '+game.weapon.attack+'  ·  Tự nhận mục tiêu '+game.weapon.acquire);
    write(panel.querySelector('.jaina-points')!,p.points+' điểm còn lại');
    rows.forEach((row,i)=>{
      const skill=skills[i]!,rank=p.ranks[i]??0,required=p.requirement(i),max=rank>=skill.maxRank;
      const n=Math.min(skill.maxRank-1,Math.max(0,rank));
      const cost=skill.cost[n]??0,cool=skill.cooldown[n]??0;
      const passive=i===4;
      write(row.querySelector('.jaina-rank')!,rank+' / '+skill.maxRank);
      const effect=['Sát thương '+[50,100,200,400][n],(n===3?2:1)+' thủy linh · 60s',
        [25,50,100,200][n]+' HP và MP/s',(n+1)*10+' đợt · 30s','Giảm '+(n+1)*10+'%'][i];
      const spell=(passive?'Nội tại':keys[i]+' · '+cost+' MP · Hồi '+cool+'s');
      write(row.querySelector('.jaina-requirement')!,spell+' · '+(max?'Tối đa':'Bậc '+(rank+1)+' từ cấp '+required)+' · '+effect);
      const button=row.querySelector<HTMLButtonElement>('button')!;
      button.disabled=max||!p.points||p.level<required;
      write(button,max?'Tối đa':rank?'Nâng bậc':'Học');
    });
  }
  update();
  return {update,toggle,close};
}
