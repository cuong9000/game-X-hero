import type {Forge,Point} from './actor-forge.js';

// Local coordinates around the head. The lower face stays clear of each
// cowl and the plume sits behind the eye line even at the draft camera angle.
export function crest(g:Forge,id:string,hair:number,coat:number,edge:number,lining:number,jewel:number){
  const night=0x171929,hide=0x4c2820,ivory=0xf6e8c7;
  const ranger=id==='Hvwd'||id==='H009';
  const veil=ranger||id==='Edem'||id==='Ewar'||id==='Oshd';
  const knight=id==='Harf',wild=id==='Nbst';
  const flame=id==='Hblm'||id==='Nklj';
  const lunar=id==='H000'||id==='Emoo'||id==='H007';
  const sage=id==='Hjai'||id==='Hamg';
  if(veil){
    const f=ranger?.154:0;
    g.loft(lining,[[-.365,.067,.098,f+.096],[-.24,.225,.176,f+.118],
      [-.146,.253,.183,f+.142],[-.07,.269,.143,f+.155]],12);
    for(const s of [-1,1]){
      for(let k=0;k<3;k++){
        const y=-.029-.069*k,z=.342-k*.014+f;
        g.rod(k?coat:edge,[0,y,z],[s*.178,y-.069,z-.045],.013,.021);
        g.rod(k?coat:edge,[s*.178,y-.069,z-.045],[s*.268,y-.012,z-.17],.022,.011);
      }
      if(id==='Oshd')g.rod(ivory,[s*.165,-.247,.261],[s*.276,-.066,.367],.047,0);
    }
    g.gem(jewel,[0,-.163,.323+f],.034,.068,.021,4);
  }
  if(knight||id==='Hmkg'){
    g.loft(coat,[[.078,.322,.33],[.148,.342,.323],[.251,.298,.288],[.35,.196,.191],[.386,.058,.065]],14);
    g.loft(edge,[[.076,.325,.335],[.108,.338,.338]],14);
    for(let j=-3;j<=3;j++){
      const a=j*.48;
      g.rod(edge,[.331*Math.sin(a),.096,.338*Math.cos(a)],[.063*Math.sin(a),.39,.066*Math.cos(a)],.017,.008);
    }
    g.gem(edge,[0,.135,.328],.095,.155,.041,4);
    g.gem(jewel,[0,.134,.359],.058,.099,.028,4);
    if(knight)for(const s of [-1,1]){
      g.rod(coat,[s*.256,.108,.142],[s*.215,-.245,.192],.086,.048);
      g.rod(edge,[s*.215,-.245,.229],[s*.196,.078,.257],.016,.026);
      for(let k=0;k<4;k++)g.rod(ivory,[s*.293,.084+k*.058,-.012],
        [s*(.49-.043*k),.293+.057*k,-.203],.064,.006);
    }
  }
  if(wild){
    g.loft(hair,[[.105,.285,.273,-.028],[.24,.29,.248,-.06],[.368,.18,.181,-.09]],11);
    for(let j=-4;j<=4;j++){
      const x=j*.052;
      g.rod(hair,[x,.237,.061],[x*1.34,.482-.019*Math.abs(j),-.314],.082,.007);
      g.rod(hair,[x,-.161,.191-Math.abs(x)*.37],[x*.71,-.413+Math.abs(x)*.66,.252],.068,.018);
    }
    g.loft(hide,[[.066,.29,.287],[.142,.301,.291]],12);
    g.gem(ivory,[0,.124,.301],.069,.089,.04);
  }
  if(lunar||flame||sage||id==='H008'||ranger){
    const f=ranger||sage&&id==='Hjai'||id==='H008'?.154:0;
    const y=lunar?.116:.142;
    for(const s of [-1,1]){
      const mid:Point=[s*.147,y+.042,.253+f];
      g.rod(edge,[0,y,.301+f],mid,.022,.034);
      g.rod(edge,mid,[s*.283,y+.014,.099+f],.034,.016);
      if(lunar||flame){
        for(let k=0;k<3;k++){
          const x=s*(.091+k*.072);
          g.rod(k%2?coat:edge,[x,y+.015,.28-k*.055],[x*1.35,y+.31-.063*k,.128-k*.086],.04,.003,5);
        }
      }
      if(ranger||lunar||id==='Hjai'){
        const braid=ranger?lining:hair;
        for(let k=0;k<7;k++){
          const x=s*(.267+.018*Math.sin(k*2)),h=.071-k*.079;
          g.rod(k===4?edge:braid,[x,h,.142+f],[x+s*.017,h-.103,.156+f],.051,.039,6);
        }
      }
    }
    g.gem(edge,[0,y,.298+f],.073,.124,.034,5);
    g.gem(jewel,[0,y,.326+f],.042,.078,.021,4);
  }
  if(id==='Otch'||id==='Npbm'||id==='O00B'||id==='Udre'||id==='Nplh'){
    for(const s of [-1,1]){
      const beast=id==='Otch'||id==='Npbm';
      for(let k=0;k<4;k++){
        const z=.03-.091*k;
        g.rod(beast?hair:coat,[s*.219,.073,z],[s*(beast?.489:.363),-.178-.09*k,z-.037],.103,.006);
      }
      g.rod(edge,[s*.31,.019,.033],[s*.318,-.201,.038],.019,.017);
      g.gem(jewel,[s*.318,-.205,.038],.05,.089,.045);
    }
  }
}
