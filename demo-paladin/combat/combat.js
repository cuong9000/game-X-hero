import {bootCampaign} from '../../src/campaign-main.ts';
import {Battle} from '../../src/battle.ts';

const $=id=>document.getElementById(id);
const battle=new Battle(['Hpal','Hamg'],'normal');
const {game,player}=battle;
// Use standard troop templates and skill requirements. Only this practice opener is staged.
game.dual.levelEvent(3);
for(const slot of [0,2,2])battle.hero.learn(slot);
game.dual.reserve.learn(0);
player.z=-33;
const formation=[['ugho',1.6,-5],['ogru',-2.8,-6.6],['ucry',4.6,-8.1]];
const first=battle.units.length;
for(const [code] of formation)game.troops.push({code,count:1,lane:0,wave:0});
battle.step(0,0,false);
const squad=battle.units.slice(first,first+formation.length);
squad.forEach((u,i)=>{
  const [,x,z]=formation[i];
  u.x=x;u.z=player.z+z;u.yaw=Math.atan2(x,z);u.moving=false;
});
const objective=document.createElement('span');
objective.className='vanguard';
let cleared=0;
function frame(){
  if(!objective.isConnected)$('cp-goal').prepend(objective);
  const down=squad.filter(u=>u.hp<=0).length;
  if(down!==cleared||!objective.textContent){
    cleared=down;
    objective.textContent=down===squad.length?'✓ Đã chặn tiên phong':'Tiên phong · '+down+'/'+squad.length;
    if(down===squad.length)game.notice('Đã chặn quân tiên phong · Tiếp tục bảo vệ thành');
  }
}
async function ready(){
  $('brief').hidden=false;
  $('cp').inert=true;
  if(!document.querySelector('dialog[open]'))$('begin').focus({preventScroll:true});
  await new Promise(resolve=>$('begin').addEventListener('click',resolve,{once:true}));
  $('brief').remove();$('cp').inert=false;
  $('viewport').focus({preventScroll:true});
}
bootCampaign({battle,ready,frame}).catch(error=>{
  $('loading').hidden=false;
  $('loading').textContent='Không mở được trận thử. Hãy kiểm tra WebGL 2 và tải lại.';
  console.error(error);
});
