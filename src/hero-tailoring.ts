import type {Forge,Point} from './actor-forge.js';

type Surface=(u:number,v:number,offset?:number)=>Point;
const sides=[-1,1],hide=0x5b3021,steel=0xa5bccb,black=0x192133,white=0xffedbb;

// The same swept falcon is painted onto the knit and embossed on the shield.
// Coordinates follow the fabric, so even the thin tips stay on the pleats.
function falcon(g:Forge,at:Surface,gold:number,front:boolean){
  for(const s of sides){
    const x=(u:number)=>.5+u*s;
    for(let i=0;i<3;i++){
      const start=.35+i*.06;
      g.panel(i===1?white:gold,g.compact?4:10,2,(u,v)=>
        at(x(.045+u*(.32-.063*i)),start+.043*v*(1-u)-.167*u*u+.012*u,.016),(s>0)===front);
    }
    g.panel(gold,3,5,(u,v)=>at(x((.069-.064*v)*u),.315+.32*v+.05*u,.017),(s>0)===front);
    g.panel(white,3,4,(u,v)=>at(x(.011+v*.135+.035*u*(1-v)),.51+.144*v,.017),(s>0)===front);
  }
  g.panel(white,6,3,(u,v)=>at(.5+(u-.5)*.15,.233+.09*v+.057*Math.abs(2*u-1),.018),front);
}

export function kiteShield(g:Forge,coat:number,gold:number,teal:number){
  // Local +Z is the face. A shallow dish with a rolled return and a padded inside.
  const face:Surface=(u,v,d=0)=>{
    const t=u*2-1;
    const w=.405*(1-.06*v-.92*Math.pow(v,2.85));
    return [t*w,.434-1.065*v-.105*Math.abs(t)*(1-v),.31-.127*t*t*(1-.8*v*v)-.05*v+d];
  };
  const n=g.compact?10:22,m=g.compact?8:16;
  g.panel(coat,n,m,face,true);
  g.panel(hide,n,m,(u,v)=>face(u,v,-.062));
  for(const s of sides){
    const edge=(u:number)=>s===1?1-u:u;
    g.panel(gold,3,m,(u,v)=>face(edge(.064*u),v,.009+.012*Math.sin(Math.PI*u)),s<0);
    g.panel(steel,1,m,(u,v)=>face(edge(0),v,.009-.071*u),s>0);
    g.panel(teal,1,m,(u,v)=>face(edge(.085+.027*u),v,.009),s<0);
    for(let j=1;j<=5;j++)g.oval(white,face(edge(.032),j*.128,.025),.013,.013,.013,5);
    g.rod(hide,[s*.138,.14,.22],[s*.138,.085,-.075],.039);
    g.rod(hide,[s*.138,.085,-.075],[s*.138,-.116,-.076],.04);
    g.rod(hide,[s*.138,-.116,-.076],[s*.138,-.18,.226],.04);
    for(const h of [-.16,.13])g.oval(gold,[s*.138,h,.23],.062,.056,.026);
  }
  g.panel(gold,n,2,(u,v)=>face(u,.041*v,.014),true);
  g.panel(gold,n,1,(u,v)=>face(u,0,.014-.076*v));
  g.panel(gold,n,1,(u,v)=>face(u,1,.008-.07*v),true);
  g.rod(black,[0,-.21,0],[0,.21,0],.04);
  for(const h of [-.19,.19])g.rod(gold,[0,h,0],[0,h,.25],.04);
  falcon(g,face,gold,true);
}

export function lames(g:Forge,s:number,x:number,coat:number,gold:number){
  for(let i=0;i<3;i++){
    const y=1.032+i*.091,r=.207+.022*i;
    const at=(u:number,v:number):Point=>{
      const a=(u-.5)*3.96,rad=r+.018*Math.sin(v*Math.PI)-.037*v;
      return [x+s*(.126-.043*i+rad*Math.cos(a)),y+v*.175-.05*Math.cos(a),rad*Math.sin(a)];
    };
    g.panel(i===1?black:coat,14,5,at,s===1);
    g.panel(i===1?steel:gold,14,1,(u,v)=>{
      const p=at(u,.09*v);p[0]+=s*.01*Math.cos((u-.5)*3.96);p[2]+=.01*Math.sin((u-.5)*3.96);return p;
    },s===1);
    for(const u of [.2,.5,.8])g.oval(gold,at(u,.23),.024,.024,.024,5);
  }
  for(const d of sides){
    g.rod(gold,[x,1.28,.22*d],[x+s*.198,1.392,.102*d],.019,.027);
    g.gem(steel,[x+s*.198,1.392,.102*d],.041,.068,.032);
  }
}

export function cloak(g:Forge,id:string,lining:number,edge:number,jewel:number){
  const n=g.compact?24:48,m=g.compact?8:18;
  const folds=(x:number,v:number)=>Math.cos(x*Math.PI*4+.48*v*Math.sin(5*x));
  const ranger=id==='Hvwd',rider=['Hamg','H000','Emoo'].includes(id);
  const hem=(x:number)=>{
    const scallop=.045*folds(x,1),a=Math.abs(x);
    switch(id){
      case 'Hvwd':return .74+.395*x+.045*Math.sin(11*x);
      case 'H009':return .075+.51*a*a+scallop;
      case 'Hblm':return .08+.76*Math.abs(a-.58);
      case 'Hjai':return .145+.125*a+scallop;
      case 'Oshd':return .37+.32*a+.065*Math.cos(x*17);
      case 'Ulic':return .225+.124*Math.sin(19*x)+.066*Math.cos(31*x);
      case 'Nklj':return .166+.23*a+.065*Math.cos(19*x);
      case 'Ewar':return .12+.28*a+scallop;
      case 'Hmkg':return .41-.14*a+scallop;
      case 'H008':return .65+.24*x+scallop;
      case 'O00B':return .19+.47*a+.104*Math.cos(15*x);
      case 'Emoo':return .66+.4*Math.abs(a-.77);
      case 'H000':return .96-.24*a*a;
      case 'Hamg':return .6+.18*a+scallop;
      default:return .095+.083*x*x+scallop;
    }
  };
  const at:Surface=(u,v,d=0)=>{
    const x=u*2-1,w=.326+(rider?.173:id==='H009'?.249:id==='Hjai'?.44:.374)*v;
    return [x*w-(ranger?.145*v:0),1.33*(1-v)+v*hem(x),
      -.302-(rider?.36:ranger?.19:.4)*v+.123*x*x-(.022+.053*v)*folds(x,v)-d];
  };
  const shade=(u:number,v:number)=>.72+.26*folds(2*u-1,v)+.085*v;
  g.panel(lining,n,m,at,false,shade);
  g.panel(lining,n,m,(u,v)=>at(u,v,-.021),true,()=>.44);
  for(const side of sides){
    const sideU=(d:number)=>side===1?1-d:d;
    g.panel(edge,2,m,(u,v)=>at(sideU(.024*u),v,.01),side===1);
    g.panel(edge,1,m,(u,v)=>at(sideU(0),v,.01-.032*u),side===-1);
    g.panel(edge,1,m,(u,v)=>at(sideU(.042+.006*u),v,.01),side===1);
  }
  g.panel(edge,n,1,(u,v)=>at(u,.956+.016*v,.009));
  g.panel(edge,n,1,(u,v)=>at(u,1,.005-.027*v),true);
  if(id==='Harf')falcon(g,at,edge,false);
  // Patterns are stitched in panel space. Cross-sections follow the folds.
  const stitch=(color:number,x:number,y:number,tx:number,ty:number,size=.018)=>{
    const steps=Math.max(2,Math.ceil(Math.abs(tx-x)*n));
    g.panel(color,steps,1,(u,v)=>{
      const dx=tx-x,dy=ty-y,k=(v-.5)*size/(Math.hypot(dx,dy)||1);
      return at(x+u*dx-dy*k,y+u*dy+dx*k,.018);
    });
  };
  const ring=(color:number,x:number,y:number,r:number,h=r)=>{
    for(let j=0;j<24;j++){
      const a=j*Math.PI/12,b=a+Math.PI/12;
      stitch(color,x+r*Math.cos(a),y+h*Math.sin(a),x+r*Math.cos(b),y+h*Math.sin(b),.024);
    }
  };
  if(id==='Hjai'){
    for(let j=0;j<6;j++){
      const a=j*Math.PI/3,dx=Math.sin(a),dy=Math.cos(a);
      stitch(white,.5,.42,.5+.27*dx,.42+.196*dy,.026);
      for(const s of sides)stitch(jewel,.5+.169*dx,.42+.123*dy,.5+.216*dx+s*.072*dy,.42+.158*dy-s*.052*dx);
    }
    for(let j=0;j<10;j++)stitch(white,.08+.084*j,.95,.122+.084*j,.86);
  }else if(id==='H009'){
    ring(edge,.5,.29,.256,.163);ring(jewel,.5,.29,.15,.095);
    for(const s of sides){
      stitch(white,.5,.19,.5+s*.16,.292);stitch(white,.5,.62,.5+s*.16,.292);
      stitch(edge,.5+s*.26,.29,.5+s*.057,.796);
    }
  }else if(id==='Hblm'||id==='Nklj'){
    const warlock=id==='Nklj';
    for(let k=-2;k<=2;k++){
      const x=.5+k*.167;
      const path=(u:number,v:number)=>at(x+.05*Math.sin(v*7+k)+(.5-u)*.12*(1-v),
        .84-v*(.54+.11*Math.cos(3*k)),.02);
      g.panel(warlock?0x1d1019:edge,3,12,path);
      g.panel(warlock?0xdf5325:jewel,2,12,(u,v)=>{const p=path(.33+.4*u,.77*v);p[2]-=.014;return p});
    }
  }else if(id==='H000'||id==='Emoo'||id==='Hamg'){
    if(id==='H000'){
      ring(edge,.5,.55,.389,.318);
      ring(jewel,.5,.55,.287,.23);
    }else for(const s of sides){
      stitch(edge,.5,.82,.5+s*.41,.25,.045);
      stitch(jewel,.5,.61,.5+s*.34,.21,.028);
      if(id==='Emoo')stitch(white,.5+s*.25,.27,.5+s*.39,.81,.048);
    }
  }else if(id==='Hmkg'){
    for(const s of sides){
      stitch(edge,.5+s*.34,.22,.5+s*.13,.32,.09);
      stitch(edge,.5+s*.13,.32,.5+s*.19,.49,.055);
      stitch(edge,.5+s*.19,.49,.5,.82,.047);
    }
    stitch(steel,.5,.18,.5,.82,.067);
  }else if(id==='Ulic'){
    for(const s of sides)for(let i=1;i<4;i++)stitch(i%2?steel:jewel,.5+s*.103*i,.165,.5+s*.048*i,.68-i*.08,.035);
  }else if(id==='O00B'||ranger||id==='Ewar'){
    for(let i=-1;i<=1;i++)stitch(id==='O00B'?white:edge,.45+i*.147,.236,.3+i*.113,.77,.039);
  }
}

export function banner(g:Forge,cloth:number,trim:number){
  const point:Surface=(u,v,d=0)=>[.41+.54*u-.142*v+.048*Math.sin(v*6),
    2.263-.836*v-.053*Math.sin(Math.PI*u)-.124*v*v*Math.cos(3*Math.PI*u),
    -.538-.089*Math.sin(8*u+v*3)*v-.077*v-d];
  g.panel(cloth,18,11,point,false,u=>.69+.28*Math.sin(9*u));
  g.panel(cloth,18,11,(u,v)=>point(u,v,-.016),true);
  for(const s of sides){
    g.panel(trim,1,12,(u,v)=>point(.5+s*(.5-.04*u),v,.012),s>0);
    for(let j=0;j<3;j++)g.panel(trim,2,5,(u,v)=>point(.5+s*.34*v,.18+j*.19+.07*u-.14*v,.014),s>0);
  }
  for(const x of [.435,.65,.915]){
    g.rod(hide,[x,2.204,-.535],[x,2.321,-.535],.031);
    g.gem(trim,[x,2.225,-.57],.022,.035,.019);
  }
}
