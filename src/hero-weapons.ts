import * as T from 'three';
import type {Forge,Point} from './actor-forge.js';

const steel=0xa5bccb,iron=0x192133,hide=0x5b3021;
export const rifleTip:Point=[-.294,.617,1.068],marineTip:Point=[-.337,.445,.812];
export const rifleBase:Point=[-.023,.191,.134],marineBase:Point=[-.113,.185,.225];

// Orient the barrel line, not just the hand, at the world-space contact.
// The bore is offset from the grip so a hand.lookAt() would miss at short range.
export function gunAim(id:string,muzzle:T.Object3D){
  const axis=muzzle.position.clone().sub(new T.Vector3(...(id==='H008'?rifleBase:marineBase))
    .multiply(new T.Vector3(.82,.94,.88))).normalize();
  const offset=muzzle.position.clone().addScaledVector(axis,-muzzle.position.dot(axis));
  const goal=new T.Vector3(),ray=new T.Vector3(),delta=new T.Quaternion(),base=new T.Quaternion();
  return (hand:T.Bone,target:{x:number;y:number;z:number},weight:number)=>{
    hand.parent!.worldToLocal(goal.copy(target)).sub(hand.position);
    const along=Math.sqrt(Math.max(0,goal.lengthSq()-offset.lengthSq()));
    if(along<=muzzle.position.dot(axis))return;
    ray.copy(offset).addScaledVector(axis,along).normalize().applyQuaternion(hand.quaternion);
    goal.normalize();
    if(ray.dot(goal)<.5)return;
    base.copy(hand.quaternion);
    delta.setFromUnitVectors(ray,goal).multiply(base);
    hand.quaternion.slerp(delta,weight);
  };
}

export function barrel(g:Forge,start:Point,end:Point,r:number,edge:number){
  const axis=new T.Vector3(...end).sub(new T.Vector3(...start)).normalize();
  const side=new T.Vector3(0,1,0).cross(axis).normalize();
  const top=new T.Vector3().crossVectors(axis,side);
  const section=(u:number,depth:number,radius:number):Point=>{
    const a=u*2*Math.PI;
    return new T.Vector3(...end).addScaledVector(axis,-depth)
      .addScaledVector(side,radius*Math.cos(a)).addScaledVector(top,radius*Math.sin(a)).toArray();
  };
  const n=g.compact?10:20;
  g.rod(0x0d1118,start,section(0,.158,0),r*.76,r*.84,n);
  g.panel(edge,n,1,(u,v)=>section(u,.224-.198*v,r*(.93+.07*v)));
  g.panel(steel,n,1,(u,v)=>section(u,.026*(1-v),r*(1-.12*v)));
  g.panel(iron,n,1,(u,v)=>section(u,0,r*(.88-.258*v)));
  g.panel(steel,n,1,(u,v)=>section(u,.033*v,r*(.622-.053*v)));
  g.panel(0x070712,n,1,(u,v)=>section(u,.033+.13*v,r*.569));
}

export function crescent(g:Forge,s:number,id:string,edge:number,jewel:number){
  const closed=id==='Ewar',r=closed?.333:.458,n=g.compact?22:48;
  const at=(u:number,radius:number,z:number):Point=>{
    const a=(u*(closed?2:1)-.5)*Math.PI;
    return [s*Math.cos(a)*radius,Math.sin(a)*radius,z];
  };
  const cut=(u:number)=>r+.106+(id==='Ewar'?.061*Math.sin(u*6*Math.PI):.023*Math.cos(u*8*Math.PI));
  for(const d of [-1,1]){
    g.panel(edge,n,1,(u,v)=>at(u,r-.057+.069*v,.135+d*(.022+.038*v)),s===d);
    g.panel(steel,n,2,(u,v)=>at(u,r+.012+v*(cut(u)-r-.012),.135+d*.06*(1-v)),s===d);
    g.panel(jewel,n,1,(u,v)=>at(u,r-.033+.018*v,.135+d*(.04+.011*v)),s===d);
    if(!closed)g.rod(edge,[0,r*d,.135],[-s*.182,d*.723,.14],.081,0);
  }
  g.panel(iron,n,1,(u,v)=>at(u,r-.057,.113+.044*v),s>0);
  g.rod(hide,[0,-r,.065],[0,r,.065],.044);
  g.gem(jewel,[0,0,.127],.094,.119,.045);
}

export function maul(g:Forge,edge:number,jewel:number){
  // Clipped rectangular striking faces, recessed poll and tapered ferrule.
  const profile=[[1,.72],[.72,1],[-.72,1],[-1,.72],[-1,-.72],[-.72,-1],[.72,-1],[1,-.72]] as const;
  const at=(u:number,x:number,r:number):Point=>{
    const [y,z]=profile[Math.round(u*8)%8]!;
    return [x,.616+r*y,r*.76*z];
  };
  for(const s of [-1,1]){
    const band=(color:number,from:number,to:number,r:number,q:number)=>
      g.panel(color,8,1,(u,v)=>at(u,s*(from+(to-from)*v),r+(q-r)*v),s<0);
    band(iron,0,.225,.207,.216);
    band(edge,.225,.26,.216,.264);
    band(edge,.26,.31,.264,.264);
    band(steel,.31,.393,.248,.218);
    band(iron,.393,.393,.218,0);
    band(steel,.394,.394,.183,.165);
    g.gem(edge,[0,.616,.16*s],.16,.211,.064,4);
    g.gem(jewel,[0,.616,.21*s],.084,.124,.033,4);
  }
  g.rod(edge,[0,.248,0],[0,.442,0],.081,.137,10);
  g.rod(iron,[0,.284,0],[0,.336,0],.108,.118,10);
}

export function blade(g:Forge,edge:number,jewel:number){
  const at=(u:number,v:number,d:number):Point=>{
    const w=.083*(1-v**5)+.044*Math.sin(v*Math.PI);
    return [-.263*v**1.39+w*u,.316+.944*v,-.072*v+d*.056*(1-Math.abs(u))*(1-v*v)];
  };
  for(const d of [-1,1]){
    for(const s of [-1,1]){
      g.panel(s===1?steel:iron,2,12,(u,v)=>at(.78*u*s,v,d),d!==s);
      g.panel(0xd9eeff,1,12,(u,v)=>at((.78+.22*u)*s,v,d),d!==s);
      if(d<0)continue;
      g.rod(edge,[0,.308,0],[.166*s,.308,0],.053,.038);
      g.rod(edge,[.166*s,.308,0],[.264*s,.369,0],.044,.016);
    }
    g.gem(jewel,[0,.309,.049*d],.072,.094,.044);
  }
  for(let j=0;j<6;j++)g.rod(hide,[0,-.154+j*.05,0],[0,-.111+j*.05,0],.055);
}
