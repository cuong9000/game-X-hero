import type {Forge,Point} from './actor-forge.js';

const sides=[-1,1],bone=0xe6d5ac,hide=0x5b3021,night=0x192133;
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;

// A continuous membrane between five fingers. Both skins terminate at the
// shared knuckles. The two species fold from different shoulder sockets.
export function wing(g:Forge,s:number,pit:boolean,edge:number,cloth:number){
  const root:Point=[s*.234,1.17,-.18],elbow:Point=[s*.57,pit?1.36:1.59,-.49];
  const wrist:Point=[s*(pit?.94:1.178),pit?1.665:2.077,pit?-.872:-.534];
  const tips:Point[]=pit?
    [[.45,.876,-1.15],[.767,.534,-1.15],[1.184,.579,-1.04],[1.606,.718,-.782],[1.68,1.242,-.611]]:
    [[.318,.716,-.479],[.701,.316,-.559],[1.031,.612,-.61],[1.327,.788,-.482],[1.602,1.258,-.233]];
  const thick=pit?.127:.081;
  g.oval(night,root,.152,.167,.127);
  g.rod(night,root,elbow,thick*1.46,thick);
  g.rod(night,elbow,wrist,thick,thick*.71);
  for(const p of [elbow,wrist]){
    g.oval(edge,p,thick,thick*1.21,thick);
    g.rod(bone,p,[p[0]+s*.119,p[1]+(pit?.159:.26),p[2]-.082],thick*.79,0);
  }
  function finger(i:number,v:number):Point{
    const tip=tips[i]!,arc=Math.sin(v*Math.PI);
    return [lerp(wrist[0],s*tip[0],v)+s*arc*(i-2)*.062,
      lerp(wrist[1],tip[1],v)+arc*.072,lerp(wrist[2],tip[2],v)-.07*arc];
  }
  const count=g.compact?4:8;
  for(let i=0;i<tips.length;i++){
    for(let j=0;j<count;j++){
      const t=j/count;
      g.rod(night,finger(i,t),finger(i,t+1/count),thick*(.56-.45*t),thick*(.56-.45*(t+1/count)),6);
    }
    const tip=finger(i,1);
    g.rod(bone,tip,[tip[0]+s*.037,tip[1]-.108,tip[2]],thick*.23,0);
    if(!i)continue;
    const web=(u:number,v:number,d:number):Point=>{
      const tear=pit?0:.11*Math.max(0,1-Math.abs(u-(i%2?.33:.67))*11);
      const sag=Math.sin(u*Math.PI);
      const t=v-(.145*sag+tear)*v**4;
      const a=finger(i-1,t),b=finger(i,t);
      return [lerp(a[0],b[0],u),lerp(a[1],b[1],u),lerp(a[2],b[2],u)-.122*sag*Math.sin(v*2.7)+d];
    };
    const shade=(u:number,v:number)=>.37+.41*Math.sin(u*Math.PI)+.18*v;
    for(const d of sides){
      g.panel(cloth,count*3,count,(u,v)=>web(u,v,.012*d),s===d,shade);
      if(!g.compact)for(const h of [.21,.79])
        g.panel(pit?0x704775:0x337972,1,10,(u,v)=>web(.5+(h-.5)*v+.021*u,v,.016*d),s===d);
    }
    g.panel(edge,count*3,1,(u,v)=>web(u,1,(v-.5)*.024),s<0);
  }
  if(pit){
    for(let j=0;j<3;j++){
      const y=.72+j*.107;
      g.loft(j%2?0x574360:night,[[y,.201,.436,-.411,s*.289],[y+.095,.176,.415,-.391,s*.286],
        [y+.13,.109,.376,-.376,s*.26]],10);
      g.rod(edge,[s*.475,y+.039,-.32],[s*.405,y+.064,-.736],.025,.014);
    }
  }
}

// Tapered spectral tails use their own finish marker and screen-door fade.
export function wisps(g:Forge,s:number,cloth:number,jewel:number){
  for(let j=0;j<3;j++){
    const z=(j-1)*.155;
    const at=(u:number,v:number):Point=>{
      const a=u*2*Math.PI,r=(1-v)**.78;
      return [s*(.103+.14*v+.083*Math.sin(6*v+j*2)*v)+.153*r*Math.cos(a),
        .872-v*(.726-.118*j+(s===1?.044:0)),z-.475*v*v+.12*r*Math.sin(a)];
    };
    g.panel(j===1?0x9861cb:cloth,10,14,at,false,(_,v)=>1.18-.72*v);
    g.panel(jewel,1,14,(u,v)=>at(.22+.052*u,v));
  }
}

export function pelt(g:Forge,s:number,w:number,hair:number,edge:number,bear:boolean){
  for(let layer=0;layer<2;layer++){
    const n=g.compact?8:14;
    for(let j=0;j<n;j++){
      const a=-1.62+3.24*j/(n-1),x=s*Math.cos(a),z=Math.sin(a);
      const y=1.39-.141*layer+.039*Math.cos(j*4);
      const tip:Point=[s*w+x*(.384-layer*.029),y-.229-.072*Math.sin(j*5),z*.328];
      g.rod(j%3?hair:bear?0x695342:0x503025,[s*w+x*.145,y,z*.157],tip,.105,0,5);
      if(bear&&j%3===1)g.rod(bone,[tip[0]-.08*x,y-.091,z*.27],tip,.053,0);
    }
  }
  g.rod(edge,[s*w,1.388,-.18],[s*w,1.387,.175],.033);
}

export function shell(g:Forge,s:number){
  for(let j=0;j<5;j++){
    const y=1.568-.136*j,w=.356+.27*Math.sin((j+.44)*Math.PI/6);
    const at=(u:number,v:number,d=0):Point=>{
      const a=u*1.46;
      const r=.415+.362*Math.sin((j+v*.87+.25)*.353)+d;
      return [s*(.009+w*Math.sin(a)),y-.17*v-.09*u+.038*Math.sin(u*Math.PI),
        -.272-r*Math.cos(a)-.042*v];
    };
    g.panel(j%2?0x147e9a:0x0e9082,16,4,at,s<0,(_,v)=>.57+v*.53);
    g.panel(night,16,1,(u,v)=>at(u,1,-.078*v),s>0);
    g.panel(0xd4a45e,16,2,(u,v)=>at(u,.881+.115*v,.007),s<0);
    g.panel(0x74ffab,1,4,(u,v)=>at(.027*u,v,.014),s<0);
    for(let k=1;k<=3;k++)g.gem(bone,at(.15*k,.95,.016),.023,.026,.023);
  }
}
export function cask(g:Forge,trim:number){
  for(let j=0;j<12;j++){
    const at=(u:number,v:number):Point=>{
      const a=(j+.026+.948*u)*Math.PI/6,r=.222+.062*Math.sin(Math.PI*v);
      return [r*Math.sin(a),.508+.698*v,-.438+r*Math.cos(a)];
    };
    g.panel(j%2?0x874321:0xab6338,3,7,at);
    if(!g.compact)g.panel(hide,1,6,(u,v)=>at(.49+.046*u,v));
  }
  for(const y of [.508,.639,1.01,1.145])g.rod(trim,[0,y,-.438],[0,y+.06,-.438],y<.56||y>1.1?.247:.287);
  g.rod(hide,[0,1.19,-.438],[0,1.254,-.438],.102,.081);
  for(const s of sides){
    g.rod(hide,[s*.294,1.34,-.146],[s*.207,1.031,-.636],.044);
    g.rod(hide,[s*.207,1.031,-.636],[s*.294,.78,-.135],.043);
    g.gem(trim,[s*.207,1.031,-.663],.055,.059,.031);
  }
}
