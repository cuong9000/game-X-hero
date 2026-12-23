import type {Forge,Point} from './actor-forge.js';

type Kit={id:string;coat:number;lining:number;edge:number;jewel:number;skin:number;hair:number;
  width:number;robe:boolean;bare:boolean;wing:boolean;archer:boolean;riding:boolean;giant:boolean};

// Close-fitting lames and trim sit on the same articulated panels as their owner.
export function armor(g:Forge,kit:Kit){
  const {id,coat,lining,edge,jewel,width:w,robe,bare,wing,archer,riding,giant}=kit;
  const iron=0x1f2734,bronze=0x94633b,leather=0x45231c;
  const part=(name:string)=>g.part(g.pivots.findIndex(p=>p.name===name));
  const ranger=archer||id==='Edem'||id==='Ewar';
  const plate=!robe&&!bare&&!wing&&!ranger&&id!=='Npbm';
  part('body');
  // Neck, gorget and two nested flanges.
  g.loft(robe?lining:iron,[[1.27,.174,.155],[1.41,.148,.145],[1.536,.122,.124]],12);
  for(let k=0;k<2;k++){
    const h=1.328+.061*k,r=.244-.037*k;
    g.loft(robe?lining:coat,[[h-.048,r,.205],[h+.042,r-.031,.177]],12);
    g.loft(edge,[[h-.047,r+.008,.212],[h-.028,r+.006,.209]],12);
  }
  if(!bare&&id!=='Npbm'&&id!=='Nplh'){
    for(let i=0;i<3;i++){
      const y=.812+i*.073,rad=w*(.81+.054*i),d=.225+.014*i;
      g.loft(plate?coat:lining,[[y,rad,d],[y+.034,rad+.006,d+.005],[y+.089,rad-.014,d-.009]],12);
      g.loft(i===0?edge:iron,[[y,rad+.008,d+.009],[y+.016,rad+.009,d+.01]],12);
    }
  }
  for(const s of [-1,1]){
    part('body');
    for(let i=0;i<4;i++){
      const a=.46+.27*i;
      g.rod(edge,[s*w*.803*Math.sin(a),.76,.25*Math.cos(a)],[s*w*.84*Math.sin(a),.76,.275*Math.cos(a)],.016,.022,6);
    }
    if(bare){
      // Crossed hide straps with brass studs and a back clasp.
      for(const z of [-1,1]){
        g.rod(leather,[s*w*.63,1.35,z*.154],[0,1.095,z*.253],.06,.046);
        g.rod(leather,[0,1.095,z*.253],[s*w*.49,.82,z*.181],.048,.041);
        g.rod(edge,[s*w*.08,1.128,z*.287],[s*w*.54,1.305,z*.199],.013,.008);
      }
    }else{
      for(let i=0;i<3;i++){
        const y=1.155+i*.041;
        g.rod(i===1?lining:edge,[0,y-.055,.282],[s*w*.49,y+.029,.239],.018,.015,5);
        g.rod(i===1?lining:edge,[s*w*.49,y+.029,.239],[s*w*.8,y+.052,.165],.016,.006,5);
      }
    }
    if(!riding&&id!=='N00W'){
      part('hips');
      const low=robe?.082:.398;
      g.rod(edge,[s*.111,low,.326],[s*.148,.699,.254],.012,.01);
      if(robe){
        // Pleats and woven hem.
        for(let j=1;j<=4;j++){
          const a=.37*j;
          g.rod(j===2?edge:lining,[s*.416*Math.sin(a),.105,.348*Math.cos(a)-.063],
            [s*.219*Math.sin(a),.787,.194*Math.cos(a)],j===2?.012:.027,.006,5);
        }
      }else if(plate||ranger){
        for(let j=0;j<3;j++){
          const x=s*(w*.72+.055-.018*j),y=.469+.087*j;
          g.loft(j===2?lining:coat,[[y,.112,.17,.021,x],[y+.098,.114,.178,.021,x-s*.023]],9);
          g.loft(j?iron:edge,[[y-.006,.116,.175,.021,x],[y+.016,.119,.182,.021,x]],9);
        }
      }
      if(!robe){
        part('shin'+s);
        const x=s*(giant?.27:.215),z=s*.105;
        g.rod(iron,[x,.172,z],[x,.236,z],.14,.143,10);
        g.rod(edge,[x,.158,z],[x,.182,z],.143,.144,10);
        g.rod(edge,[x,.184,z+.144],[x,.331,z+.164],.009,.016);
        part('boot'+s);
        g.loft(iron,[[.004,.164,.228,z+.056,x],[.04,.167,.231,z+.056,x]],10);
        g.loft(bronze,[[.041,.166,.23,z+.056,x],[.054,.164,.23,z+.056,x]],10);
      }
    }
    part('arm'+s);
    const x=s*w,r=giant?.277:.217;
    // Domed pauldrons, fluted ribs and rivets.
    g.loft(coat,[[1.121,r,.227,0,x],[1.235,r+.015,.256,0,x],[1.33,r,.24,0,x],[1.428,r*.62,.142,0,x],[1.459,.044,.04,0,x]],12);
    for(const [y,ww,d] of [[1.111,r+.003,.229],[1.2,r+.023,.261]] as const)
      g.loft(edge,[[y,ww,d,0,x],[y+.023,ww+.004,d+.004,0,x]],12);
    for(let k=-2;k<=2;k++){
      const a=k*.65,dx=s*Math.sin(a),dz=Math.cos(a);
      g.rod(edge,[x+dx*(r+.017),1.223,dz*.26],[x+dx*r,1.347,dz*.25],.012,.011,5);
      g.rod(edge,[x+dx*r,1.347,dz*.25],[x+dx*.045,1.461,dz*.047],.011,.007,5);
      g.gem(edge,[x+dx*(r+.022),1.163,dz*.248],.021,.022,.023,5);
    }
    g.gem(edge,[x,1.31,.253],.082,.095,.034,5);
    g.gem(jewel,[x,1.31,.276],.055,.066,.028,5);
    part('hand'+s);
    for(let j=0;j<4;j++){
      const y=-.086+j*.054;
      g.rod(plate?coat:leather,[-.062,y,.081],[.062,y,.081],.033,.036,7);
      g.rod(j===2?edge:iron,[s*.052,y,.081],[s*.088,y,.054],.036,.027,6);
    }
    // Each cloak half is driven by its own mantle joint.
    if(!riding&&!wing&&!bare&&!['H002','Npbm','N00W'].includes(id)){
      part('mantle'+s);
      const end=s===1?.16:.055;
      for(let j=0;j<4;j++){
        const x=.084+j*.103;
        const top:Point=[s*(.058+j*.078),1.246,-.297];
        const mid:Point=[s*(x*.78),.789,-.467];
        const tip:Point=[s*(x+.026),end+.041,-.617];
        g.rod(j===3?edge:lining,top,mid,.022,.043,6);
        g.rod(j===3?edge:lining,mid,tip,.043,.012,6);
      }
      const metal=ranger?bronze:edge;
      const a:Point=[s*.088,1.139,-.37],b:Point=[s*.305,.882,-.49],c:Point=[s*.132,.531,-.598];
      g.rod(metal,a,b,.016,.023,5);g.rod(metal,b,c,.023,.008,5);
      g.gem(metal,[s*.144,.842,-.492],.084,.151,.025,4);
      g.gem(jewel,[s*.144,.842,-.511],.047,.092,.018,4);
    }
  }
}
