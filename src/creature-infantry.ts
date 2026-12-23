import {Forge,type Point} from './actor-forge.js';
import {sculpt} from './actor-sculpt.js';

export type Infantry='orc'|'heavy'|'ghoul'|'hunter';

// Same bind skeleton as the campaign bosses. A raider carries an axe, the
// huntsman a windlass crossbow, and a corpse-eater fights with both hands.
export function infantry(kind:Infantry,distant=false){
  const heavy=kind==='heavy',dead=kind==='ghoul',archer=kind==='hunter';
  const ref=sculpt(heavy?'heavy':'orc');
  const g=distant?new DistantForge():new Forge(),joints=new Map<string,number>();
  const steel=0x758498,iron=0x262735,leather=0x502c24,black=0x100e1b,ivory=0xe5d3a9;
  const trim=dead?0x986036:archer?0xb1bcd5:0xd29741;
  const accent=dead?0x732234:archer?0x196773:heavy?0x372445:0x921b2c;
  const skin=dead?0x998577:archer?0x526f82:heavy?0x536034:0x768441;
  const eyes=dead?0xff5224:archer?0x68d9ff:0xffbb3b;
  const sides=[-1,1];
  for(const p of ref.pivots)joints.set(p.name,g.joint(p.name,-1,p.at));
  const part=(name:string)=>g.part(joints.get(name)!);
  const band=(color:number,y:number,r:number,d:number,h=.03,z=0)=>
    g.loft(color,[[y,r,d,z],[y+h,r*.985,d*.995,z]],8);
  part('hips');
  g.loft(leather,[[-.14,.22,.14],[.02,.252,.151],[.16,.165,.114]],9);
  band(iron,.016,.265,.17,.076);
  for(const y of [.014,.082])band(trim,y,.268,.176,.013);
  g.gem(trim,[0,.054,-.181],.069,.066,.018,4);
  g.gem(accent,[0,.054,-.201],.039,.041,.013,4);
  if(!dead){
    const hem=heavy?-.394:-.263;
    g.loft(accent,[[hem,.031,.014,-.22],[hem+.059,.108,.012,-.211],[-.024,.125,.021,-.146]],6);
    for(const s of sides)g.rod(trim,[s*.098,-.052,-.171],[s*.067,hem+.044,-.228],.011,.007,5);
  }

  part('spine');
  g.loft(skin,[[-.041,.198,.12],[.133,.185,.119],[.314,.345,.193,-.025],
    [.42,.325,.166],[.48,.161,.111,-.031],[.587,.09,.107,-.124]],10);
  for(const s of sides){
    if(dead){
      for(let i=0;i<5;i++){
        const k=.036*i,y=.11+i*.054;
        g.rod(ivory,[s*.02,y,-.128-k*.53],[s*(.135+k),y+.054,-.092-k*.28],.021,.036,5);
        g.rod(ivory,[s*(.135+k),y+.054,-.092-k*.28],[s*(.158+k),y+.103,.028],.034,.017,5);
      }
      g.rod(iron,[s*.16,.424,.082],[s*.29,.726,.31],.071,0,5);
    }else{
      g.rod(leather,[s*.22,.454,-.118],[-s*.146,.08,-.148],.046,.038,6);
      g.rod(trim,[s*.22,.453,-.159],[-s*.146,.08,-.181],.01,.009,4);
      g.rod(iron,[s*.19,.412,.09],[s*.08,.1,.113],.066,.034,6);
    }
    const side=s>0?'R':'L';
    part('tail'+side);
    g.loft(accent,[[-.39,.062,.025,.16,s*.084],[-.32,.112,.03,.145,s*.083],
      [-.17,.129,.064,.103,s*.057],[.048,.154,.076,.01,s*.045]],6);
    g.rod(trim,[s*.166,-.056,.112],[s*.153,-.338,.176],.011,.006,4);
    part('thigh'+side);
    g.loft(dead?skin:iron,[[-.402,.078,.081],[-.19,.098,.107],[-.038,.131,.117],[.013,.116,.106]],8);
    if(!dead)band(leather,-.19,.113,.124,.045);
    part('shin'+side);
    g.loft(dead?skin:leather,[[-.355,.071,.076],[-.22,.073,.084],[-.119,.099,.101],[.028,.072,.084]],7);
    g.gem(dead?ivory:steel,[0,-.081,-.078],.093,.158,.063,5);
    g.rod(trim,[0,.017,-.108],[0,-.219,-.106],.013,.009,4);
    band(iron,-.274,.09,.098,.042);
    part('foot'+side);
    g.loft(dead?skin:black,[[-.093,.122,.178,-.05],[-.024,.106,.166,-.044],[.051,.082,.098]],8);
    if(dead)for(let j=-1;j<=1;j++)g.rod(ivory,[.047*j,-.052,-.147],[.054*j,-.082,-.29],.033,0,5);
    else g.gem(steel,[0,-.025,-.126],.124,.067,.119,6);
    part('arm'+side);
    const r=dead?.098:.131;
    g.loft(skin,[[-.347,r*.68,r*.72],[-.205,r,r],[-.094,r*1.11,r],[.032,r,r]],8);
    if(!dead||s===1){
      const w=heavy?.231:archer?.145:.188;
      g.loft(iron,[[-.118,w,w],[-.046,w*1.125,w*1.09],[.063,w,w],[.126,w*.59,w*.63]],9);
      band(trim,-.115,w*1.07,w*1.05,.028);
      for(let i=0;i<(heavy?3:archer?0:1);i++){
        const z=.111*(i-1);
        g.rod(ivory,[s*.09,.048,z],[s*.24,.27,z*2],.067,0,6);
      }
      g.gem(steel,[s*w,-.026,0],.059,.086,.104,5);
      g.gem(accent,[s*(w+.048),-.026,0],.018,.059,.067,4);
      if(heavy){
        g.rod(steel,[s*.037,-.012,-.215],[s*.284,.057,-.152],.069,.093,6);
        g.rod(trim,[s*.267,.054,-.155],[s*.435,.147,-.222],.099,0,6);
      }
    }
    part('elbow'+side);
    g.loft(skin,[[-.314,r*.63,r*.68],[-.114,r,r],[.037,r*.73,r*.7]],8);
    band(dead?leather:iron,-.257,r*.91,r*.94,.103);
    band(trim,-.179,r*1.04,r*1.04,.025);
    part('hand'+side);
    g.oval(dead?skin:leather,[0,0,0],r*.84,r,r*.78,6);
    if(dead)for(let j=-1;j<=1;j++){
      g.rod(skin,[j*.057,0,0],[j*.076,-.107,-.044],.048,.025,5);
      g.rod(ivory,[j*.076,-.107,-.044],[j*.091,-.218,-.127],.031,0,5);
    }
    part('spine');
  }
  if(!dead){
    g.loft(archer?leather:iron,[[.182,.277,.171,-.024],[.328,.367,.207,-.028],[.406,.317,.184]],9);
    for(const s of sides)for(const i of [0,1]){
      g.rod(i?trim:steel,[0,.219+i*.051,-.242],[s*.267,.369+i*.041,-.165],.014,.023,5);
    }
    g.gem(trim,[0,.308,-.231],.071,.084,.026,4);
    g.gem(accent,[0,.312,-.259],.041,.06,.018,4);
  }
  band(accent,.444,.225,.171,.059,-.046);
  part('head');
  g.loft(skin,[[-.161,.081,.079,-.087],[-.084,.144,.146,-.057],[-.015,.152,.152,-.031],
    [.095,.136,.138],[.162,.091,.108]],10);
  g.rod(black,[-.109,-.07,-.176],[.109,-.07,-.176],.026,.026,5);
  g.gem(skin,[0,-.013,-.189],.047,.06,.049);
  for(const s of sides){
    g.gem(black,[s*.068,.032,-.147],.071,.047,.031);
    g.gem(eyes,[s*.07,.028,-.178],.037,.012,.01,4);
    g.rod(dead?ivory:iron,[s*.012,.047,-.173],[s*.154,.083,-.097],.019,.033,5);
    if(dead){
      for(let i=0;i<3;i++)g.rod(ivory,[s*(.024+i*.034),-.046,-.194],[s*(.02+i*.032),-.098,-.218],.014,0,4);
    }else{
      g.rod(skin,[s*.111,.012,0],[s*.245,.092,.053],.059,0,5);
      g.rod(ivory,[s*.096,-.107,-.165],[s*.114,.004,-.238],.026,0,6);
    }
  }
  if(archer){
    g.loft(accent,[[-.163,.192,.091,.057],[.053,.186,.118,.037],[.156,.16,.152],[.257,.037,.037,.147]],9);
    for(const s of sides)g.rod(trim,[s*.162,.017,-.072],[0,.139,-.177],.017,.025,5);
  }else if(!dead){
    g.loft(iron,[[.072,.166,.173],[.136,.153,.155],[.211,.077,.101],[.227,.046,.054]],10);
    band(trim,.072,.169,.174,.027);
    g.rod(trim,[0,.019,-.198],[0,.192,-.079],.021,.025,5);
    if(heavy){
      g.loft(iron,[[-.148,.103,.091,-.108],[-.074,.161,.169,-.041],[-.015,.158,.16,-.039]],8);
      for(let j=-2;j<=2;j++)g.rod(steel,[j*.044,-.107,-.201],[j*.041,-.018,-.211],.012,.009,4);
      for(const s of sides)g.rod(ivory,[s*.122,-.09,-.156],[s*.159,.067,-.258],.037,0,6);
    }
    for(const s of sides){
      g.rod(ivory,[s*.14,.107,0],[s*.25,.181,0],.054,.037,6);
      g.rod(ivory,[s*.25,.181,0],[s*.271,heavy?.413:.286,-.11],.038,0,6);
    }
  }else{
    g.oval(ivory,[0,.093,.019],.139,.107,.149,7);
    for(let i=-2;i<=2;i++)g.rod(black,[i*.043,.138,.049],[i*.074,-.157,.192],.031,.013,4);
  }
  part('handR');
  let muzzle:Point=[0,-.19,-.089];
  if(archer){
    g.rod(leather,[0,0,.198],[0,.073,-.648],.066,.047);
    for(const s of sides){
      g.rod(steel,[0,.065,-.529],[s*.276,.063,-.553],.036,.029);
      g.rod(trim,[s*.276,.063,-.553],[s*.432,.067,-.381],.029,.015);
      g.rod(ivory,[s*.432,.067,-.381],[0,.071,-.069],.006,.006,4);
    }
    g.rod(trim,[0,.095,-.07],[0,.114,-.688],.015,.015,5);
    g.gem(eyes,[0,.127,-.658],.039,.044,.144,5);
    muzzle=[0,.114,-.688];
  }else if(!dead){
    g.rod(leather,[0,-.26,0],[0,.674,0],.034,.031,7);
    for(const s of heavy?sides:[-1]){
      g.loft(iron,[[.214,.017,.019,s*.285],[.38,.052,.163,s*.159],[.491,.066,.166,s*.15],[.636,.031,.074,s*.208]],6);
      g.loft(steel,[[.214,.019,.02,s*.285],[.381,.031,.046,s*.306],[.492,.034,.048,s*.307],[.636,.016,.025,s*.27]],6);
      g.rod(trim,[.048,.457,0],[.054,.457,s*.218],.012,.008,5);
    }
    band(trim,.327,.057,.055,.053);
    g.rod(steel,[0,.603,0],[0,.774,0],.056,0,6);
    muzzle=[0,.487,-.28];
  }
  ref.geometry.dispose();
  return {pivots:ref.pivots,geometry:g.finish(),muzzle};
}

// At a distance the fine seam bands and face studs are subpixel. Retain
// the same joints, weapons, armour outlines and skin weights on both meshes.
class DistantForge extends Forge {
  override loft(color:number,bands:Parameters<Forge['loft']>[1],sides=10){
    if(bands.length===2&&bands[1]![0]-bands[0]![0]<.048)return;
    super.loft(color,bands,Math.min(sides,5));
  }
  override rod(color:number,a:Point,b:Point,base:number,tip=base,n=7){
    if(Math.max(base,tip)<.025)return;
    super.rod(color,a,b,base,tip,Math.min(n,4));
  }
  override gem(color:number,at:Point,w:number,h:number,d:number,n=6){
    if(Math.max(w,h,d)<.06)return;
    super.gem(color,at,w,h,d,Math.min(n,4));
  }
}
