import {Vector3,type Camera} from 'three';
import type {Battle} from './battle.js';

type Enemy=Battle['units'][number];
const damageText=new Intl.NumberFormat('vi-VN',{maximumFractionDigits:1});
const height=(unit:Enemy)=>unit.structure?3.7:unit.code==='Nmag'?3.5:unit.row.STR?2.65:2.12;

export function enemyHud(root:HTMLElement){
  const layer=document.createElement('div');
  layer.className='cp-enemies';
  layer.setAttribute('aria-hidden','true');
  root.prepend(layer);
  const point=new Vector3(),foot=new Vector3(),bars:HTMLElement[]=[];
  const positions:{x:number,y:number,width:number,bottom:number,depth:number,unit:Enemy}[]=[];
  const labels:{node:HTMLElement,x:number,y:number,width:number,rise:number,start:number}[]=[];
  const panel=root.querySelector<HTMLElement>('#cp-target')!;
  let version=-1;
  function pick(x:number,y:number){
    // A health bar identifies its owner even if another enemy stands in front.
    let closest:typeof positions[number]|undefined;
    for(const p of positions){
      if(Math.abs(p.x-x)>p.width/2)continue;
      if(Math.abs(y-p.y-3)<=4)return p.unit;
      if(y>p.y&&y<=p.bottom&&(!closest||p.depth<closest.depth))closest=p;
    }
    return closest?.unit;
  }
  function update(battle:Battle,units:Enemy[],camera:Camera,time:number){
    if(version!==battle.game.positionVersion){
      version=battle.game.positionVersion;
      for(const {node} of labels)node.remove();
      labels.length=0;
    }
    const small=innerHeight<=550||innerWidth<=930;
    const panelBounds=battle.effects.length?panel.getBoundingClientRect():null;
    const target=battle.displayTarget();
    function project(unit:Enemy){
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
    const rowHeight=Math.ceil(Math.min(9,Math.max(5,innerHeight*.0084)))+3;
    let count=0;
    for(const u of units){
      if(u.ally)continue;
      const depth=project(u);
      if(!depth)continue;
      let bar=bars[count++];
      if(!bar){
        bar=document.createElement('div');bar.className='cp-hp';
        bar.append(document.createElement('i'));layer.append(bar);bars.push(bar);
      }
      bar.hidden=false;
      bar.classList.toggle('focused',target===u);
      const w=Math.max(small?16:24,Math.min(small?58:88,innerHeight*(u.structure?1.15:.68)/depth));
      const x=Math.round(point.x);
      let y=Math.round(point.y);
      // Stagger bars when several enemies approach along the same line.
      for(let row=0;row<4&&positions.some(p=>Math.abs(p.x-x)<(p.width+w)/2+2&&Math.abs(p.y-y)<rowHeight);row++)y-=rowHeight;
      foot.set(u.x,0,u.z).project(camera);
      positions.push({x,y,width:w,bottom:(1-foot.y)*innerHeight/2,depth,unit:u});
      bar.style.width=w+'px';
      bar.style.transform='translate('+Math.round(x-w/2)+'px,'+y+'px)';
      (bar.firstElementChild as HTMLElement).style.transform='scaleX('+u.hp/u.max+')';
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
