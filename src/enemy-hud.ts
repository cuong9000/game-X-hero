import {Vector3,type Camera} from 'three';
import type {Battle} from './battle.js';
import './castle-health.css';

type Unit=Battle['units'][number];
// Keep recurring auras and basic attack modifiers out of the cast labels.
const summonLabels:Record<string,string>={
  A00D:'Blink',Awrs:'War Stomp',ACif:'Inner Fire',ACd2:'Abolish Magic',ACff:'Faerie Fire',
  Ambd:'Mana Burn',Avng:'Spirit of Vengeance',Abu2:'Burrow',Abu3:'Burrow',A01Q:'Burrow'
};
const damageText=new Intl.NumberFormat('vi-VN',{maximumFractionDigits:0});
// World-space anchors above the models, including small ground summons and
// the three differently scaled ranks of Water Elemental.
const summonHeights:Record<string,number>={
  'pet:trap':.64,'pet:beetle':.99,'pet:wolf':1.26,'pet:bear':1.43,
  'pet:ward':1.61,'pet:portal':1.8,'pet:tornado':1.79,
  'pet:light':1.68,'pet:frost':1.68,'pet:spirit':1.68,
  'pet:earth':1.94,'pet:fire':1.94,'pet:storm':1.94,'pet:infernal':1.94,
  hwat:1.96,hwt2:2.15,hwt3:2.45
};
function height(unit:Unit){
  if(unit.pet?.hidden)return .55;
  if(unit.summon)return summonHeights[unit.code]??(unit.row.STR?2.65:2.12);
  return unit.structure?3.7:unit.code==='Nmag'?3.5:unit.row.STR?2.65:2.12;
}

export function enemyHud(root:HTMLElement){
  const layer=document.createElement('div');
  layer.className='cp-enemies';
  layer.setAttribute('aria-hidden','true');
  root.prepend(layer);
  const castleBar=document.createElement('div'),castleFill=document.createElement('i');
  castleBar.className='cp-castle-hp';
  castleBar.hidden=true;
  castleBar.append(castleFill);layer.append(castleBar);
  const point=new Vector3(),foot=new Vector3(),bars:HTMLElement[]=[];
  const positions:{x:number,y:number,width:number,bottom:number,depth:number,unit:Unit}[]=[];
  const castLabels:{left:number,right:number,y:number}[]=[];
  const labels:{node:HTMLElement,x:number,y:number,width:number,rise:number,start:number}[]=[];
  const panel=root.querySelector<HTMLElement>('#cp-target')!;
  let version=-1;
  function pick(x:number,y:number){
    // A health bar identifies its owner even if another enemy stands in front.
    let closest:typeof positions[number]|undefined;
    for(const p of positions){
      if(p.unit.ally)continue;
      const offset=Math.abs(p.x-x);
      if(offset<=p.width/2&&Math.abs(y-p.y-3)<=4)return p.unit;
      const bodyWidth=Math.max(p.width/2,(p.bottom-p.y)*.32);
      if(offset<=bodyWidth&&y>p.y&&y<=p.bottom&&(!closest||p.depth<closest.depth))closest=p;
    }
    return closest?.unit;
  }
  function update(battle:Battle,units:Unit[],camera:Camera,time:number){
    if(version!==battle.game.positionVersion){
      version=battle.game.positionVersion;
      for(const {node} of labels)node.remove();
      labels.length=0;
    }
    const small=innerHeight<=550||innerWidth<=930;
    const panelBounds=battle.effects.length?panel.getBoundingClientRect():null;
    const target=battle.displayTarget();
    const selected=battle.selectedTarget;
    function project(unit:Unit){
      point.set(unit.x,height(unit),unit.z).applyMatrix4(camera.matrixWorldInverse);
      const depth=-point.z;
      if(depth<=0)return 0;
      point.applyMatrix4(camera.projectionMatrix);
      if(Math.abs(point.z)>1||Math.abs(point.x)>1||Math.abs(point.y)>1)return 0;
      point.x=(1+point.x)*innerWidth/2;
      point.y=(1-point.y)*innerHeight/2;
      return depth;
    }
    positions.length=0;
    castLabels.length=0;
    const rowHeight=Math.ceil(Math.min(9,Math.max(5,innerHeight*.0084)))+3;
    // The render list already excludes off-zone units, the overview and culled models.
    // Keep the castle out of the selectable unit list and fade it with the field haze.
    const castle=battle.castle;
    const keepDepth=units.includes(castle)&&castle.hp>0?project(castle):0;
    const keepX=Math.round(point.x),keepY=Math.round(point.y);
    const keepWidth=keepDepth?Math.round(Math.max(32,Math.min(small?80:126,innerHeight*3.4/keepDepth))):0;
    const {x,z}=battle.player;
    const distance=keepDepth-Math.hypot(camera.position.x-x,camera.position.z-z);
    castleBar.hidden=!keepDepth||distance>=118;
    if(!castleBar.hidden){
      castleBar.style.width=keepWidth+'px';
      castleBar.style.transform='translate('+Math.round(keepX-keepWidth/2)+'px,'+keepY+'px)';
      castleBar.style.opacity=String(Math.min(1,(118-distance)/52));
      const ratio=Math.min(1,castle.hp/castle.max);
      castleFill.style.transform='scaleX('+ratio+')';
      castleBar.classList.toggle('critical',ratio<=.3);
      castLabels.push({left:keepX-keepWidth/2,right:keepX+keepWidth/2,y:keepY+rowHeight/2});
    }
    let count=0;
    for(const u of units){
      if(u.ally&&!u.summon&&u.code!=='guardTower')continue;
      const depth=project(u);
      if(!depth)continue;
      let bar=bars[count++];
      if(!bar){
        bar=document.createElement('div');bar.className='cp-hp';
        bar.append(document.createElement('i'));layer.append(bar);bars.push(bar);
      }
      bar.hidden=false;
      bar.classList.toggle('summon',u.summon);
      bar.classList.toggle('guard',u.code==='guardTower');
      const left=u.lifetime?.left;
      const remaining=left&&Number.isFinite(left)?Math.ceil(left/10)+'s':'';
      if(bar.dataset.remaining!==remaining)bar.dataset.remaining=remaining;
      bar.classList.toggle('focused',target===u);
      bar.classList.toggle('selected',selected===u);
      const pet=u.pet;
      const label=pet?.lastCast&&pet.clock<pet.busy+.62?summonLabels[pet.lastCast]:undefined;
      if(label!==bar.dataset.cast){
        if(label)bar.dataset.cast=label;
        else delete bar.dataset.cast;
      }
      const w=Math.max(small?16:24,Math.min(small?58:88,innerHeight*(u.structure?1.15:.68)/depth));
      const x=Math.round(point.x);
      let y=Math.round(point.y);
      // Share the same spacing across enemies, summons and their clones.
      for(let row=0;row<4;row++){
        const onKeep=!castleBar.hidden&&Math.abs(keepX-x)<(keepWidth+w)/2+2&&Math.abs(keepY-y)<rowHeight+2;
        if(!onKeep&&!positions.some(p=>Math.abs(p.x-x)<(p.width+w)/2+2&&Math.abs(p.y-y)<rowHeight))break;
        y-=rowHeight;
      }
      if(label){
        const space=12+label.length*Math.min(14,Math.max(10,innerHeight*.016))*.62;
        const leftSide=x+w/2+space>innerWidth||(x<innerWidth/2&&x-w/2>space);
        bar.classList.toggle('cast-left',leftSide);
        const left=leftSide?x-w/2-5-space:x+w/2+5;
        castLabels.push({left,right:left+space,y:y+rowHeight/2});
      }
      foot.set(u.x,0,u.z).project(camera);
      positions.push({x,y,width:w,bottom:(1-foot.y)*innerHeight/2,depth,unit:u});
      bar.style.width=w+'px';
      bar.style.transform='translate('+Math.round(x-w/2)+'px,'+y+'px)';
      (bar.firstElementChild as HTMLElement).style.transform='scaleX('+Math.min(1,u.hp/u.max)+')';
    }
    for(let i=count;i<bars.length;i++)bars[i]!.hidden=true;
    for(let i=labels.length-1;i>=0;i--){
      const label=labels[i]!,age=time-label.start;
      if(age>=.95){label.node.remove();labels.splice(i,1);continue;}
      label.node.style.opacity=String(Math.min(1,(.95-age)*3));
      label.node.style.top=label.y-age*label.rise+'px';
    }
    if(!panelBounds)return;
    const size=Math.min(28,Math.max(15,innerHeight*.028));
    for(const hit of battle.effects){
      if(!project(hit.unit))continue;
      const node=document.createElement('b');
      node.className='cp-pop'+(hit.spell?' magic':'');
      node.textContent=hit.amount<.05?'<0,1':damageText.format(hit.amount);
      const width=(node.textContent.length*.6+.35)*size;
      const center=Math.max(width/2,Math.min(innerWidth-width/2,point.x));
      const top=(center>panelBounds.left-width/2&&center<panelBounds.right+width/2?panelBounds.bottom:0)+size*.7;
      const baseline=Math.max(top+size*1.65,point.y-size*1.4);
      const rise=Math.min(size*2.25,baseline-top-size*1.1);
      let x=center,y=baseline;
      // Two rows keep area damage close to the group of enemies hit.
      place:for(const column of [0,1,-1,2,-2,3,-3,4,-4]){
        const left=center+column*width;
        if(left<width/2||left>innerWidth-width/2)continue;
        for(const row of [0,1]){
          const line=baseline-row*size*1.1;
          if(castLabels.some(l=>left+width/2>l.left&&left-width/2<l.right&&Math.abs(line-l.y)<size+2))continue;
          if(labels.some(l=>Math.abs(l.x-left)<(width+l.width)/2-.1&&Math.abs(l.y-(time-l.start)*l.rise-line)<size))continue;
          x=left;y=line;break place;
        }
      }
      node.style.left=x+'px';node.style.top=y+'px';
      labels.push({node,x,y,width,rise,start:time});layer.append(node);
    }
  }
  return {update,pick};
}
