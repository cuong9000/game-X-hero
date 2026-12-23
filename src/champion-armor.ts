import {lames} from './hero-tailoring.js';
import type {Forge,Point} from './actor-forge.js';

type Kit={id:string;coat:number;lining:number;edge:number;jewel:number;skin:number;hair:number;
  width:number;robe:boolean;bare:boolean;wing:boolean;archer:boolean;riding:boolean;giant:boolean};

// Close-fitting lames and trim sit on the same articulated panels as their owner.
export function armor(g:Forge,kit:Kit){
  const {id,coat,lining,edge,jewel,width:w,robe,bare,wing,archer,riding,giant}=kit;
  const steel=0xa5bccb,iron=0x1f2734,bronze=0x94633b,leather=0x45231c;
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
    if(id==='Harf'){
      // Curved overlapping breastplate. Each leaf has a raised lip and a return.
      for(let i=0;i<4;i++){
        const y=.901+i*.081;
        const plate=(u:number,v:number,offset=0):Point=>{
          const a=u*1.125,d=.281+.016*i+.017*Math.sin(v*Math.PI)+offset;
          return [s*.384*Math.sin(a),y+.176*u+.125*v,d*Math.cos(a)];
        };
        const cols=g.compact?7:14;
        g.panel(i===3?coat:0x657991,cols,4,plate,s<0);
        g.panel(i===3?edge:iron,cols,1,(u,v)=>plate(u,v*.155,.008),s<0);
        g.panel(iron,cols,1,(u,v)=>plate(u,0,-.046*v),s<0);
        for(const u of [.64,.85])g.oval(edge,plate(u,.313,.008),.014,.015,.014,6);
      }
      g.rod(edge,[0,1.176,.338],[s*.188,1.282,.291],.025,.033);
      g.rod(edge,[s*.188,1.282,.291],[s*.263,1.367,.221],.034,.008);
      if(s===1){
        g.oval(edge,[0,1.183,.344],.091,.094,.022,12);
        g.oval(jewel,[0,1.185,.366],.061,.066,.021,12);
      }
    }else if(bare){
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
        if(id==='Harf'){
          g.loft(0x657991,[[.121,.132,.137,z,x],[.274,.144,.169,z,x],[.349,.132,.15,z,x]],14);
          g.rod(edge,[x,.147,z+.144],[x,.314,z+.174],.014,.02);
          g.oval(steel,[x,.354,z+.138],.112,.096,.054);
          g.oval(edge,[x,.354,z+.189],.029,.029,.018);
        }
        part('boot'+s);
        if(id==='Harf')for(let j=0;j<3;j++){
          const toe=z+.235-j*.062;
          g.oval(j===1?0x657991:steel,[x,.102+j*.014,toe],.149,.048,.085,10);
        }
        g.loft(iron,[[.004,.164,.228,z+.056,x],[.04,.167,.231,z+.056,x]],10);
        g.loft(bronze,[[.041,.166,.23,z+.056,x],[.054,.164,.23,z+.056,x]],10);
      }
    }
    part('arm'+s);
    const x=s*w,r=giant?.277:.217;
    if(id==='Harf')lames(g,s,x,coat,edge);
    if(!['Otch','O00B','Npbm','Hvwd','H009','Oshd','Hjai','Hblm','Ulic','N00W'].includes(id)){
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
    }else if(robe||archer){
      // Draped sleeves taper over a small clasp.
      for(let i=0;i<3;i++){
        const y=1.037+i*.093,px=x+s*(.106-.04*i);
        g.loft(id==='Hvwd'?0x5b3021:lining,[[y,.197,.204,0,px],[y+.137,.175,.193,0,px-s*.057]],10);
        g.loft(edge,[[y,.205,.21,0,px],[y+.019,.205,.207,0,px]],10);
      }
      g.gem(edge,[x,1.316,.243],.095,.079,.042);
      g.gem(jewel,[x,1.32,.271],.061,.064,.031);
    }
    part('hand'+s);
    for(let j=0;j<4;j++){
      const y=-.086+j*.054;
      g.rod(plate?coat:leather,[-.062,y,.081],[.062,y,.081],.033,.036,7);
      g.rod(j===2?edge:iron,[s*.052,y,.081],[s*.088,y,.054],.036,.027,6);
    }
    g.rod(plate?coat:leather,[s*.084,.076,.028],[s*.012,.052,.122],.045,.033);
  }
}
