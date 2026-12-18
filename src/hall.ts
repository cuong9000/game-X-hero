import * as T from 'three';
import { Masonry, facade, side, floor, fireBatch, hallMaterial, type Plane } from './hall-mesh.js';

const stone=0x776a62, cap=0x988374, shadow=0x3b3436, iron=0x30262a, brass=0xc38942;
const signs=[-1,1];

function paving(m:Masonry){
  m.panel(floor,0x342829,1,0,-15,-.033,14.4,43);
  for(let j=0;j<36;j++){
    let left=-7.05;
    while(left<7){
      const w=Math.min(7.1-left,1.1+m.rand()*.92);
      m.block(floor,m.rand()<.6?0x8b6c60:0x7e645b,.74+m.rand()*.32,
        left+w/2,5.55-1.2*j,0,w-.014,1.189,.024);
      left+=w;
    }
  }
  for(const s of signs){
    m.panel(floor,shadow,1,4.72*s,-15,.002,.4,42);
    for(const off of signs)m.panel(floor,brass,.68,(4.72+.13*off)*s,-15,.003,.027,42);
    for(let z=5;z>-36;z-=2){
      const x=4.72*s;
      m.face(brass,.82,[[x,.004,z+.32],[x+.12,.004,z],[x,.004,z-.32],[x-.12,.004,z]]);
    }
  }
}

function wall(m:Masonry,p:Plane,lo:number,hi:number,height:number){
  m.panel(p,shadow,1,(hi+lo)/2,height/2,-.03,hi-lo,height);
  for(let j=0;j<height/.62;j++){
    let u=lo;
    while(u<hi-.02){
      const w=Math.min(hi-u,.84+m.rand()*.86);
      m.block(p,m.rand()<.5?stone:0x736867,.72+m.rand()*.28,u+w/2,.31+j*.62,0,w-.014,.607,.026);
      u+=w;
    }
  }
}

function inset(m:Masonry,p:Plane,u:number,v:number,r:number,h:number,d:number,col:number,k=1){
  m.panel(p,col,k,u,v-h/2,d,2*r,h);
  m.face(col,k,Array.from({length:21},(_,i)=>
    p(u+r*Math.cos(Math.PI*i/20),v+r*Math.sin(Math.PI*i/20),d)));
}

function bowl(m:Masonry,x:number,y:number,z:number,s:number){
  m.lathe(x,y,z,[[0,.27*s],[.14*s,.21*s],[.19*s,.35*s],[.65*s,.54*s],[.74*s,.55*s]],iron);
  m.lathe(x,y,z,[[.5*s,.51*s],[.55*s,.52*s]],0x785032);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    const pt=(t:number,h:number,r:number)=>[x+s*r*Math.sin(t),y+s*h,z+s*r*Math.cos(t)] as [number,number,number];
    m.face(iron,1,[pt(a-.23,.56,.54),pt(a,.95,.59),pt(a+.23,.56,.54)]);
  }
  m.fires.push([x,y+1.02*s,z,s]);
}

function standard(m:Masonry,s:number,z:number){
  const p=facade(z,1),x=4.34*s;
  m.block(p,iron,.8,5.21*s,8.97,.1,3,.095,.02,.12);
  for(const d of [-1,1]){
    const q=facade(z,d);
    const strip=(w:number,t:number,c:number,k:number,depth:number)=>{
      m.face(c,k,[q(x-w,9,depth),q(x+w,9,depth),q(x+w,5.63+t,depth),q(x,5.04+t,depth),q(x-w,5.63+t,depth)]);
    };
    strip(.48,0,0x651323,.85,.12);
    strip(.433,.08,brass,.75,.125);
    strip(.404,.15,0x981a2a,.87,.13);
    for(const h of [7.72,6.29]){
      for(const f of signs)m.face(brass,1,[q(x,h+.48,.145),q(x+.33*f,h,.145),q(x,h-.44,.145),q(x+.18*f,h,.145)]);
    }
    m.panel(q,brass,.9,x,7.06,.15,.045,1.56);
  }
}

function aisle(m:Masonry,s:number){
  const p=side(s*7,s);
  wall(m,p,-36.1,6.1,11.5);
  for(const [y,w,d] of [[.28,.55,.38],[.61,.13,.49],[5.47,.21,.53],[5.7,.34,.83],[5.98,.18,1.1],[6.3,.49,.98],[6.6,.16,1.1],[10.75,.36,.67]] as const){
    m.block(p,cap,.83,-15,y,d,42,w,.035,d);
  }
  for(let z=4;z>=-31;z-=7){
    const mid=z-3.5;
    inset(m,p,mid,3.13,1.89,2.43,.02,0x413c40);
    for(let j=0;j<4;j++)for(let i=-1;i<=1;i++)m.block(p,stone,.48+.11*m.rand(),mid+i*1.24,.99+j*.6,.054,1.22,.58);
    m.arch(p,mid,3.13,.28,1.89,.29,.27,cap);
    m.arch(p,mid,2.86,.67,2.37,.34,.41,stone);
    for(const a of signs){
      m.block(p,cap,.75,mid+a*2.04,1.92,.29,.29,2.42,.035,.29);
      const u=mid+1.28*a;
      inset(m,p,u,8.59,.94,2,.025,0x25252b);
      m.arch(p,u,8.59,.57,.94,.23,.56,cap,9);
      for(const b of signs)m.block(p,stone,.85,u+b*1.06,7.59,.56,.23,2,.035,.54);
    }
    for(let j=0;j<16;j++){
      const wide=j<2||j===7||j===8||j===10;
      m.block(p,wide?cap:stone,.76+m.rand()*.21,z,.34+.68*j,wide?1.15:.89,wide?1.9:1.51,.671,.053,wide?1.17:.91);
    }
    for(const y of [1.29,4.8,5.36,6.82,7.38,10.41]){
      m.block(p,cap,.86,z,y,1.28,2.04,.17,.028,1.28);
    }
    m.block(p,stone,.77,z,.66,1.42,1.37,1.33,.045,.81);
    m.block(p,cap,.82,z,1.39,1.47,1.54,.19,.035,.81);
    bowl(m,6*s,1.48,z,.84);
    bowl(m,5.65*s,6.21,z,.47);
    if(z<-3)standard(m,s,z+.4);
  }
}

function gate(m:Masonry,z:number,dir:number){
  const p=facade(z,dir);
  wall(m,p,-7,7,11.5);
  inset(m,p,0,2.21,2.58,2.21,.04,0x172430);
  m.arch(p,0,2.21,.67,2.59,.56,.67,cap);
  m.arch(p,0,2.21,.77,3.16,.14,.77,stone);
  for(const s of signs){
    for(let j=0;j<4;j++)m.block(p,cap,.85,2.93*s,.275+.55*j,.68,.71,.54,.03,.68);
    m.block(p,cap,1,2.93*s,2.21,.84,.93,.24,.03,.84);
    m.block(p,stone,.9,s*3.77,1.13,.82,.68,2.26,.04,.82);
    bowl(m,3.77*s,2.26,z+dir*.84,.49);
  }
  for(let i=-5;i<=5;i++){
    const u=i*.433,top=2.21+Math.sqrt(2.58**2-u*u);
    m.panel(p,iron,.86,u,(top+2.13)/2,.19,.137,top-2.13);
    m.face(iron,1,[p(u-.117,2.14,.2),p(u+.117,2.14,.2),p(u,1.68,.2)]);
  }
  for(const y of [2.45,3.05,5.65,6.04,10.97]){
    m.block(p,y<4?iron:cap,.83,0,y,y<4?.29:.49,y<4?5.09:14,.19,.03,y<4?.06:.49);
  }
  for(const x of [-3.5,-1.75,0,1.75,3.5]){
    const top=x===0?9.47:8.99;
    inset(m,p,x,top,.655,top-6.51,.05,0xffb32a,2.11);
    m.arch(p,x,top,.31,.656,.21,.31,cap,9);
    for(const s of signs){
      m.block(p,stone,.98,x+s*.76,(top+6.51)/2,.31,.2,top-6.51,.024,.31);
      for(let j=0;j<3;j++){
        const y=6.6+.79*j;
        m.face(0x793d26,.85,[p(x,y,.11),p(x+.62*s,y+.7,.11),p(x+.62*s,y+.8,.11),p(x,y+.1,.11)]);
      }
    }
    m.panel(p,iron,1,x,7.97,.14,.05,2.94);
    m.face(0x26aeae,1.15,[p(x,7.26,.15),p(x-.42,8,.15),p(x,8.69,.15),p(x+.42,8,.15)]);
    m.panel(p,0xffda59,2,x,7.97,.16,.1,.62);
  }
}

export function createHall(scene:T.Scene){
  const m=new Masonry(),time={value:0};
  paving(m);
  aisle(m,-1);
  aisle(m,1);
  gate(m,-36,1);
  gate(m,6,-1);
  // Canopy beyond the highest parapet. Only visible through the roof opening.
  m.panel(floor,0xffffff,1,0,-15,13,14.4,43);
  for(const s of signs){
    m.panel(side(7*s,s),0xffffff,1,-15,12.25,-.06,43,1.5);
    m.panel(facade(-15+s*21,-s),0xffffff,1,0,12.25,-.06,14.4,1.5);
  }
  const body=new T.Mesh(m.geometry(),hallMaterial(time));
  const fire=fireBatch(m.fires,time);
  const oldBackground=scene.background,oldFog=scene.fog;
  scene.background=new T.Color(0xe99578);
  scene.fog=new T.FogExp2(0x707d83,.0145);
  const root=new T.Group();
  root.name='Sunward keep';
  const sun=new T.DirectionalLight(0xffd1a2,1.73);
  sun.position.set(5,7,3);
  const rim=new T.DirectionalLight(0x95d9ff,1.49);
  rim.position.set(-3,4,-7);
  root.add(body,fire,sun,rim,new T.HemisphereLight(0xfff4e4,0xc58170,1.53));
  scene.add(root);
  return {
    update(seconds:number){time.value=seconds;},
    dispose(){
      scene.remove(root);
      scene.background=oldBackground;
      scene.fog=oldFog;
      for(const mesh of [body,fire]){
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
    }
  };
}
