import * as T from 'three';
import {Forge,type Point} from './actor-forge.js';
import {barrel,blade,crescent,gunAim,maul,marineBase,marineTip,rifleBase,rifleTip} from './hero-weapons.js';
import {pelt,wing as buildWing,wisps} from './hero-wild.js';
import {cloak,kiteShield} from './hero-tailoring.js';
import {mount} from './hero-mount.js';
import {carapace,focus,insignia} from './hero-regalia.js';
import {armor} from './champion-armor.js';
import {crest} from './champion-crest.js';
import {proportions,polish} from './champion-form.js';
import {finishes,heroFinish} from './hero-surface.js';
import {knightActor,knightStatue} from './knight.js';

const ink=0x18172b,leather=0x583140,gold=0xffb936,ivory=0xffefca,silver=0xc1d8f1,
  frost=0x5cfaff,peach=0xee9970,ember=0xff5029,mint=0x5bffac;
type Weapon='hammer'|'blade'|'totem'|'axe'|'bow'|'claws'|'wand'|'staff'|'glaive'|'ring'|'gun';
// Enamel, lining, metal trim, crystal, skin, hair, weapon.
type Livery=[number,number,number,number,number,number,Weapon];
const liveries: Record<string,Livery>={
  Hpal:[0x6589ad,0x285282,0xceaa57,0x8adcff,0xc08761,0x826046,'hammer'],
  Obla:[0x704028,0x07887a,0xe8a343,mint,0x91b642,0xd4d0be,'blade'],
  Oshd:[0x0d7069,0x6f3027,0xc2955e,mint,0x439aba,0xbe2116,'totem'],
  Otch:[0x64453c,0x157a76,0xcd9557,0x00ecef,0x775445,0x32201e,'axe'],
  Emoo:[0x337897,0x243b68,silver,frost,0x977ebd,0x14313d,'bow'],
  Harf:[0x3e4b62,0x078775,0xdca855,0x8de9db,0xd69a79,0xf4d384,'blade'],
  Nbst:[0x3c3d4b,0x4f352e,0xadb5bf,ivory,0xab8067,0x2c2226,'axe'],
  Udre:[0x30263b,0x05b495,0xdfb778,0xbaff80,0xb486ab,ink,'claws'],
  Ulic:[0x21234a,0x155776,0xdbaf6c,0x15ffda,ivory,ink,'staff'],
  Ucrl:[0x0b918c,0x462883,0xdba652,mint,0x3e3572,ink,'claws'],
  Nplh:[0x30283d,0x483064,0xbaa07a,0xbaff33,0x784980,0x36223e,'glaive'],
  N00W:[0x4a2b76,0x7023a7,0xc064ff,0xff72ef,0x555373,0x323248,'claws'],
  Npbm:[0x3f505f,0x714734,0xc39457,mint,0xeee5d7,0x503932,'staff'],
  Nklj:[0x692521,0x3b1725,0xa69187,0xffb53d,0xcf4621,0xfe5b17,'wand'],
  Hamg:[0x3356ae,0x332363,0xd7ae64,0x60b5ff,peach,0xc6d4ef,'staff'],
  H002:[0x164444,0x1c2536,0xb18f4f,0xa1d6dc,0x7597a1,0x233652,'gun'],
  O00B:[0x38766e,0x5c3824,0xbaa48a,0x1cf4c2,0x947dc2,0x383034,'claws'],
  Hblm:[0x047e7c,0x361947,0xd4a14d,0x7dff41,peach,0xd9aa63,'wand'],
  Hvwd:[0x252534,0x171320,0xb99e85,0xff2928,0x668ba0,0x393340,'bow'],
  Ewar:[0x263e3c,0x163429,0xd5b581,0xb7ff42,0x9591c8,0x352842,'ring'],
  Edem:[0x127564,0x473449,0x8bd39e,0xd4ffb4,0x996a9e,ink,'glaive'],
  H000:[0x0a9f96,0x2b2242,silver,0x50dfcc,0xae88c3,0x211b33,'glaive'],
  H007:[0x728d43,0x1a635a,0x27caba,mint,0xc1a6d3,0x3c552a,'staff'],
  H008:[0x2250a1,0x4a3022,0xb59760,0xffb435,peach,0xe0dee6,'gun'],
  Hjai:[0x6430aa,0x462175,0xe6b048,frost,peach,0xffdf96,'staff'],
  H009:[0x0f908a,0x332846,0x597384,0x5cffff,0x8883ad,0x1c2331,'bow'],
  Hmkg:[0x008e7c,0x49362f,0xe2ad51,frost,peach,0x94572e,'hammer']
};

export function rosterWeapon(id:string){return (liveries[id]??liveries.Hpal!)[6];}
const sides=[-1,1];
function sculpt(id:string,animated:boolean,compact=false){
  // Only the comparison viewer requests the old knight. Live Hpal uses knight.ts.
  const legacy=id==='Hpal';
  const [coat,lining,edge,jewel,skin,hair,weapon]=liveries[id]??liveries.Hpal!;
  const is=(...codes:string[])=>codes.includes(id);
  const giant=is('Otch','O00B','Ucrl','Nplh','Npbm','Hmkg','H008','H002');
  const robe=is('Hamg','Hjai','Hblm','N00W','Ulic','Oshd');
  const wing=is('Udre','Nplh');
  const riding=is('Hamg','Emoo','H000','H007');
  const archer=weapon==='bow';
  const bare=is('Obla','Otch','Edem','Nbst');
  const g=new Forge(finishes(coat,lining,edge,jewel,skin,hair),compact);
  // Most parts are authored in model space. Keep their animation pivot separate
  // from the drafting origin used for the grip-local weapons and head.
  const bind:Point[]=[];
  function pivot(name:string,parent:number,point:Point,local=false){
    bind.push(point);
    return g.joint(name,parent,local?point:[0,0,0]);
  }
  const hips=pivot('hips',-1,[0,.69,0]);
  const base=pivot('body',hips,[0,.775,0]);
  if(id==='Ucrl'){
    carapace(g,hips,base,pivot);
    const geometry=g.finish();
    polish(geometry);
    const material=heroFinish(geometry);
    return {geometry,material,pivots:g.pivots,bind,weapon,robe,wing,giant};
  }
  const width=giant?.47:robe||archer?.29:.365;
  const gripX=width+.265;
  const gripY=weapon==='hammer'?1.05:weapon==='claws'?.84:.98;
  const gripZ=.43;
  // Broad V-shaped cuirass with segmented skirt and a raised jeweled collar.
  g.loft(bare?skin:coat,[[.61,.21,.19],[.86,width*.75,.205],[1.16,width,.26],[1.31,width*.91,.225],[1.37,.17,.16]]);
  g.part(hips);
  if(robe&&!riding&&id!=='N00W') {
    g.loft(coat,[[.045,.42,.35,-.07],[.2,.4,.33,-.06],[.8,.215,.2]]);
    g.loft(edge,[[.07,.425,.355,-.07],[.126,.416,.347,-.07]]);
  }
  if(!riding&&id!=='N00W'){
    g.loft(lining,[[robe?.08:.39,.13,.04,.3],[.64,.157,.036,.224],[.85,.19,.035,.198]],6);
    g.gem(edge,[0,robe?.23:.53,.32],.087,.118,.023,4);
  }
  g.loft(ink,[[.687,width*.82,.26],[.815,width*.79,.245]]);
  g.gem(edge,[0,.755,.264],.142,.113,.041,4);
  g.gem(jewel,[0,.765,.294],.078,.066,.035,4);
  for(const s of sides){
    const foot=s*(giant?.27:.215),z=s*.105;
    const thigh=pivot('thigh'+s,hips,[s*.15,.682,0]);
    if(is('H007','N00W')){
      const shin=pivot('shin'+s,thigh,[s*.155,.341,0]);
      pivot('boot'+s,shin,[s*.155,.15,0]);
    }else if(riding){
      const knee:Point=[s*.391,.552,.163],ankle:Point=[s*.406,.214,.088];
      g.rod(lining,[s*.114,.702,0],knee,.158,.128);
      pivot('shin'+s,thigh,knee);
      g.rod(coat,knee,ankle,.123,.088);
      g.gem(edge,knee,.126,.131,.132);
      pivot('boot'+s,thigh,ankle);
      g.oval(leather,[s*.411,.187,.141],.109,.102,.179);
      g.rod(edge,[s*.407,.22,.095],[s*.407,.26,.096],.111);
    }else if(!robe||animated){
      g.rod(ink,[s*.13,.69,0],[foot,.23,z],.146,.12);
      g.rod(lining,[s*.15,.71,0],[foot,.525,z*.55],.148,.173);
      const shin=pivot('shin'+s,thigh,[foot,.341,z]);
      if(!legacy){
        g.loft(coat,[[.136,.119,.12,z,foot],[.364,.149,.156,z,foot]],8);
        pivot('boot'+s,shin,[foot,.15,z]);
        g.loft(coat,[[0,.16,.224,z+.054,foot],[.109,.162,.235,z+.057,foot],[.204,.127,.14,z,foot]],8);
      }else{
        g.loft(coat,[[0,.16,.224,z+.054,foot],[.109,.162,.235,z+.057,foot],[.19,.123,.135,z,foot],[.364,.149,.156,z,foot]],8);
      }
      g.gem(ink,[foot,.08,z+.213],.131,.077,.093);
      g.part(shin);
      g.rod(edge,[foot,.317,z],[foot,.36,z],.161,.156);
      g.gem(edge,[foot,.347,z+.127],.101,.119,.052,5);
    }
    pivot('mantle'+s,base,[s*.136,1.279,-.2]);
    if(id==='H002'){
      // Paired cooling packs and heat vents replace the cloth cloak.
      const x=s*.219;
      g.loft(ink,[[.776,.173,.127,-.3,x],[1.322,.182,.159,-.3,x],[1.467,.127,.121,-.3,x]],6);
      g.rod(coat,[x,.863,-.316],[x,1.342,-.316],.175,.174,8);
      for(let i=0;i<3;i++)g.rod(i===0?jewel:edge,[x-.099,.976+i*.101,-.48],[x+.099,.976+i*.101,-.48],.025);
    }else if(id==='H007'||id==='N00W'){
      g.rod(edge,[s*.216,1.284,-.128],[s*.44,1.602,-.283],.096,0);
    }
    if(wing)buildWing(g,s,id==='Nplh',edge,lining);
    if(id==='N00W')wisps(g,s,lining,jewel);
    const palm:Point=[s*gripX,gripY+(s===1&&robe?.19:0),gripZ];
    const elbow:Point=[s*(width+.17),.867,.016];
    const shoulder=pivot('arm'+s,base,[s*width,1.23,0]);
    g.rod(id==='Hvwd'?0x5b3021:bare?skin:lining,[s*width,1.23,0],elbow,.158,.123);
    pivot('elbow'+s,shoulder,elbow);
    g.rod(ink,elbow,palm,.118,.119);
    g.rod(coat,elbow,[palm[0],palm[1]-.026,.32],.166,.125);
    g.rod(edge,[palm[0],palm[1]-.042,.29],[palm[0],palm[1]-.021,.329],.152,.133);
    // Palm and fingers share the weapon pivot, including during wrist roll.
    g.part(shoulder);
    g.oval(edge,[s*width,1.229,0],giant?.286:.227,.153,.249);
    g.oval(coat,[s*width,1.298,-.01],giant?.277:.216,.157,.245);
    g.gem(jewel,[s*width,1.31,.238],.07,.084,.039,4);
    if(is('Otch','O00B','Npbm'))pelt(g,s,width,hair,edge,id==='O00B');
    if(wing||is('Nbst','Nklj','Hblm')){
      for(let j=0;j<3;j++)
        g.rod(edge,[s*(width+.095),1.34,.126-j*.124],[s*(width+.27+j*.048),1.52+j*.081,.082-j*.168],.085,0,5);
    }
    g.part(base);
    if(id==='Harf')continue;
    if(id==='O00B'){
      for(let j=0;j<3;j++)g.rod(ivory,[s*(.21+j*.053),1.31,.184],[s*(.035+j*.042),1.014+j*.066,.296],.056,0);
      continue;
    }
    g.rod(edge,[s*(width-.024),1.287,.128],[0,1.038,.269],.047,.025);
    g.rod(lining,[s*(width-.024),1.147,.099],[0,.946,.241],.055,.025);
  }
  if(!is('O00B','Npbm','Nplh','Harf')){
    g.gem(edge,[0,1.118,.258],.125,.168,.048,4);
    g.gem(jewel,[0,1.127,.295],.082,.1,.04,4);
  }

  if(!legacy&&!wing&&!bare&&!is('H002','Npbm','H007','N00W')){
    const mantle=g.pivots.findIndex(p=>p.name==='mantle-1');
    const hem=pivot('hem',mantle,[0,.82,-.434]);
    g.part(mantle);
    g.drape={joint:hem,from:1.02,to:.18};
    cloak(g,id,lining,edge,jewel);
    delete g.drape;
  }

  // Local head coordinates allow the face to tilt toward the overhead camera.
  const head=pivot('head',base,[0,1.648,.067],true);
  const beast=is('Npbm','Otch');
  const helm=is('Ewar','H002');
  const hood=is('Hvwd','Hjai','Ulic','N00W','H008','H009');
  const horn=wing||is('Otch','Nklj','Hmkg');
  if(id==='H009'){
    g.loft(lining,[[-.36,.37,.295,-.035],[.154,.352,.315],[.325,.328,.291,-.044],
      [.53,.184,.221,-.19],[.676,.052,.064,-.492],[.657,.002,.003,-.674]],16);
    g.loft(edge,[[.201,.356,.319,-.03],[.239,.351,.312,-.038]],16);
    for(const s of sides)g.rod(jewel,[s*.3,.18,-.178],[s*.482,.586,-.348],.062,0);
    g.oval(ink,[0,-.025,.16],.304,.312,.222);
  }else if(hood){
    g.loft(coat,[[-.35,.406,.297,-.045],[-.183,.354,.32],[.162,.334,.307],[.352,.241,.208,-.02],[.447,.033,.056,-.241]]);
    g.oval(ink,[0,-.025,.16],.304,.312,.222);
  }
  const f=hood?.154:0;
  if(legacy)g.oval(skin,[0,0,0],.286,.325,.282,10);
  else if(beast||helm)g.oval(helm?ink:skin,[0,0,f],beast?.379:.286,.325,.282,12);
  else{
    // Chin, jaw, cheeks, temples, cranium. Keep the nose bridge clear of the eye sockets.
    g.loft(skin,[[-.323,.076,.093,f+.098],[-.277,.159,.142,f+.063],[-.191,.212,.209,f+.033],
      [-.062,.263,.254,f+.019],[.008,.253,.258,f+.009],[.09,.269,.272,f+.007],
      [.208,.241,.255,f],[.291,.161,.168,f-.021],[.324,.042,.061,f-.033]],16);
    g.loft(skin,[[-.111,.042,.024,f+.292],[-.081,.051,.052,f+.294],[.054,.023,.024,f+.26]],9);
    if(!is('Ulic','N00W','Edem','H008','Oshd')){
      for(const s of sides){
        g.rod(leather,[0,-.161,f+.249],[s*.083,-.17,f+.218],.013,.006);
        g.rod(skin,[0,-.181,f+.243],[s*.062,-.175,f+.224],.017,.009);
      }
    }
  }
  for(const s of sides){
    if(beast){
      g.oval(hair,[s*.263,.234,-.053],.141,.159,.099);
      g.oval(id==='Otch'?leather:ink,[s*.14,.045,.244],.109,.125,.042);
    }
    if(!helm&&!beast&&!hood&&id!=='Nbst'){
      const elf=is('Hblm','Edem','Udre','H009','Obla','H000','H007','O00B','Emoo','Oshd');
      g.rod(skin,[s*.216,-.026,0],[s*(elf?.439:.32),elf?.138:.01,.02],.106,elf?0:.052);
      if(s===1)g.oval(hair,[0,.161,-.065],id==='Harf'?.288:.319,id==='Harf'?.14:.226,id==='Harf'?.219:.307);
      if(id!=='Harf'){
        g.rod(hair,[s*.26,.167,.076],[s*.322,-.215,.067],.099,.015);
        g.rod(hair,[s*.117,.248,.123],[s*.249,.061,.239],.126,.012);
      }
      if(is('Harf','H000','Hblm','H007','O00B')){
        for(let k=0;k<4;k++){
          const z=-.204+k*.071,x=.129+k*.049;
          g.loft(k===1&&id==='Harf'?0xb68339:hair,[
            [-.719+.052*k,.013,.027,z-.09,s*(x+.159)],[-.454,.067,.073,z-.076,s*(x+.094)],
            [-.161,.089,.094,z-.019,s*(x+.046)],[.084,.069,.068,z,s*x]],8);
        }
        g.rod(hair,[s*.247,.07,.09],[s*.319,-.431,.182],.069,.042);
        g.rod(edge,[s*.311,-.301,.167],[s*.32,-.361,.178],.062);
      }
    }
    if(helm){
      g.loft(coat,[[.066,.344,.337],[.24,.32,.285],[.341,.177,.158]],10);
      g.rod(edge,[0,.066,.344],[s*.284,.158,.205],.041,.049);
      g.rod(coat,[s*.245,.124,.142],[s*.209,-.264,.219],.097,.05);
      g.gem(edge,[s*.308,.063,.018],.064,.12,.123);
      g.rod(edge,[s*.261,-.041,.201],[0,-.12,.319],.052,.047);
    }
    const eyes=helm||beast||wing||is('Ulic','Edem','N00W','Obla','Ewar','Hvwd','Nklj');
    if(legacy){
      g.oval(ink,[s*.119,.002,.261],.093,.061,.04);
      g.rod(ink,[s*.045,.028,.306],[s*.214,.089,.233],.034,.018);
      g.oval(ivory,[s*.119,.004,.29],.059,.041,.022);
      g.oval(ink,[s*.119,.009,.307],.027,.039,.011);
      g.gem(0xffffff,[s*.106,.024,.316],.013,.012,.007);
    }else{
      const eyeX=beast?.134:.109,eyeZ=f+(beast||helm?.272:.237);
      g.oval(ink,[s*eyeX,.002,eyeZ],.071,.034,.028);
      if(!helm&&!eyes){
        g.rod(skin,[s*.061,-.046,eyeZ+.006],[s*.192,-.064,eyeZ-.06],.019,.032,8);
      }
      g.rod(ink,[s*.042,.029,eyeZ+.032],[s*.183,.067,eyeZ-.021],.024,.014);
      g.oval(eyes?jewel:ivory,[s*eyeX,.001,eyeZ+.019],.055,.022,.016);
      if(!eyes){
        g.oval(0x473323,[s*eyeX,.001,eyeZ+.032],.024,.021,.011);
        g.oval(ink,[s*eyeX,.002,eyeZ+.04],.014,.018,.007);
      }
      g.gem(0xffffff,[s*eyeX-.007,.011,eyeZ+.048],.007,.007,.005);
    }
    if(horn){
      const bend:Point=[s*.491,.201,-.051];
      const color=id==='Edem'?ink:edge;
      g.rod(color,[s*.226,.144,-.075],bend,.127,.084);
      g.rod(color,bend,[s*(id==='Otch'?.656:.458),.501,id==='Edem'?-.27:.044],.085,0);
    }
    if(is('Nplh','Obla','Otch','Oshd'))
      g.rod(ivory,[s*.154,-.209,.217],[s*.251,-.052,.335],.066,0);
    if(is('Hamg','Hmkg','Obla','H008','O00B','Hpal')){
      g.rod(hair,[s*.193,-.103,.138+f],[s*.071,-.571,.271+f],.137,.043);
      g.rod(hair,[0,-.116,.26+f],[s*.247,-.187,.296+f],.078,.034);
      g.rod(edge,[s*.096,-.492,.242+f],[s*.087,-.526,.26+f],.069);
    }
  }
  if(beast){
    g.oval(id==='Otch'?0xe1915e:ivory,[0,-.134,.26],.212,.143,.166);
    g.oval(ink,[0,-.108,.404],.107,.065,.052);
  }else if(helm){
    g.gem(edge,[0,.053,.333],.049,.218,.048,5);
    g.gem(jewel,[0,.179,.329],.064,.093,.045,4);
    g.gem(coat,[0,-.16,.213],.217,.175,.109);
  }
  if(id==='Ulic'){
    // Hollow cheekbones and individual teeth, visible inside the hood.
    for(const s of sides){
      g.gem(ink,[s*.115,-.15,.391],.065,.082,.026);
      g.rod(silver,[s*.244,.171,.24],[s*.22,.544,.06],.084,0);
      g.rod(frost,[s*.141,.218,.27],[s*.108,.431,.224],.061,0);
    }
    g.gem(ink,[0,-.079,.467],.043,.048,.014);
    for(let i=-2;i<=2;i++)g.rod(ivory,[i*.039,-.14,.407],[i*.035,-.226,.376],.018,.014,4);
    g.gem(frost,[0,.349,.262],.076,.255,.058,4);
  }else if(id==='N00W'){
    // Wisps and a long, split veil beneath a spectral cowl.
    for(const s of sides){
      g.rod(edge,[0,.262,.362],[s*.312,.032,.217],.032,.017);
      g.rod(lining,[s*.183,-.073,.384],[s*.104,-.421,.312],.096,.027);
      g.rod(jewel,[s*.158,-.028,.434],[s*.12,-.245,.397],.025,0);
      g.rod(jewel,[s*.32,-.178,.084],[s*.45,.204,-.25],.078,0);
      g.gem(edge,[s*.482,.301,-.286],.041,.104,.052);
    }
  }else if(is('O00B','H007')){
    for(const s of sides){
      const t=id==='O00B'?1:.76;
      const branch:Point=[s*.435*t,.339,-.059];
      g.rod(edge,[s*.202,.178,.039],branch,.072*t,.045*t);
      g.rod(edge,branch,[s*.61*t,.487,-.205],.052*t,0);
      g.rod(ivory,branch,[s*.418*t,.557,-.038],.047*t,0);
      g.rod(ivory,[s*.31*t,.257,-.012],[s*.287*t,.443,.032],.04*t,0);
      g.rod(lining,[0,.133,.316],[s*.269,.187,.161],.042,.064);
      for(let i=0;i<3;i++)g.rod(i===1?mint:hair,[s*.275,.103,0],[s*(.47+i*.024),.286-i*.112,.036],.073,0,5);
    }
    g.gem(jewel,[0,.178,.333],.073,.122,.042,4);
  }else if(id==='H000'){
    for(const s of sides){
      g.rod(edge,[0,.144,.306],[s*.285,.203,.153],.048,.026);
      g.rod(edge,[0,.178,.322],[s*.117,.256,.3],.041,.023);
      g.rod(edge,[s*.117,.256,.3],[s*.141,.382,.279],.028,0);
      g.rod(hair,[0,.197,-.219],[s*.132,-.397,-.605],.156,.067);
    }
    g.gem(jewel,[0,.131,.325],.051,.088,.036);
  }else if(id==='Oshd'){
    const plume=hair;
    for(let i=0;i<5;i++)
      g.rod(plume,[0,.262,.165-i*.062],[.035*i,.503-i*.034,.06-i*.141],.078,.047,5);
  }else if(id==='Hamg'){
    g.loft(coat,[[.085,.331,.306],[.29,.344,.32,-.026],[.547,.289,.158,-.164,.049],[.65,.123,.059,-.28,.124]],10);
    g.loft(edge,[[.091,.344,.321],[.132,.352,.334]],10);
    g.gem(jewel,[0,.238,.31],.07,.118,.059,4);
    for(const s of sides)g.rod(edge,[s*.274,.196,.209],[.117,.638,-.26],.018);
  }else if(id==='H002'){
    g.oval(ink,[0,.018,.267],.322,.151,.116,10);
    g.oval(jewel,[0,.023,.301],.286,.097,.103,10);
    g.rod(ivory,[-.141,.061,.391],[.061,.061,.396],.015);
    for(const s of sides){
      g.rod(edge,[s*.249,-.029,0],[s*.374,-.029,0],.138,.122,8);
      g.rod(ink,[s*.118,-.147,.293],[s*.169,-.19,.367],.062,.046);
    }
  }else if(id==='H008'){
    g.rod(leather,[-.242,.195,.234],[0,.116,.447],.041);
    g.gem(edge,[0,.124,.453],.072,.08,.019,4);
    g.rod(edge,[0,.116,.447],[.25,.207,.232],.025);
    g.rod(ember,[.221,.145,-.059],[.426,.507,-.177],.061,0,5);
  }else if(!horn&&!beast&&!is('Nbst','Obla','Edem','Harf','Hjai','Hpal','H009','Hvwd')){
    for(const s of sides){
      g.rod(edge,[0,.134,f+.331],[s*.307,.214,f+.069],.031,.047);
      g.rod(edge,[s*.255,.203,f+.133],[s*.336,.417,f+.09],.059,0);
    }
    g.gem(jewel,[0,.201,f+.332],.067,.102,.039,4);
  }
  if(legacy){
    g.gem(skin,[0,-.073,.267],.056,.071,.057);
    g.rod(leather,[-.073,-.155,.25],[.073,-.155,.25],.015);
  }else crest(g,id,hair,coat,edge,lining,jewel);
  insignia(g,id,base,head,lining,edge,hair);

  // Grip-local blades, charms and shields. Left hand is the primary weapon.
  for(const s of sides){
    const elbow=g.pivots.findIndex(p=>p.name==='elbow'+s);
    pivot('hand'+s,elbow,[s*gripX,gripY+(s===1&&robe?.19:0),gripZ],true);
    g.oval(bare||robe?skin:leather,[0,0,0],.127,.125,.112);
    if(s===1&&id==='Hmkg'){
      g.rod(leather,[0,-.24,0],[0,.67,0],.055);
      g.loft(silver,[[.19,.018,.012,0,.31],[.396,.184,.07,0,.173],[.663,.225,.078,0,.144],[.78,.014,.01,0,.342]],6);
      g.gem(edge,[0,.552,.075],.087,.126,.044,4);
      continue;
    }
    if(s===1&&is('Ewar','H000'))continue;
    if(s===1&&id!=='Nbst'&&!['claws','ring','glaive'].includes(weapon)){
      if(robe){
        g.gem(jewel,[0,.301,0],.127,.181,.127);
        g.gem(ivory,[0,.32,.082],.061,.103,.061);
        for(let i=0;i<3;i++)g.gem(jewel,[.148-i*.161,.466+i*.053,-.05],.03,.06,.03);
      }else if(archer){
        g.rod(edge,[.139,-.365,.091],[-.303,.431,.091],.018);
        g.gem(jewel,[-.315,.438,.091],.06,.105,.044);
      }else if(id==='Harf'){
        kiteShield(g,coat,edge,lining);
      }else if(legacy){
        g.loft(edge,[[-.55,.015,.011,.235],[-.234,.298,.079,.196],[.212,.342,.08,.187],[.353,.036,.063,.186]],6);
        g.loft(coat,[[-.469,.015,.012,.257],[-.207,.26,.081,.22],[.181,.305,.089,.219],[.305,.021,.061,.217]],6);
        g.gem(edge,[0,-.028,.3],.159,.27,.052,4);
        g.gem(jewel,[0,-.011,.343],.095,.169,.044,4);
      }
      continue;
    }
    if(weapon==='claws'){
      for(let i=0;i<3;i++){
        const x=s*(i-.5)*.101;
        g.rod(edge,[x,0,0],[x+s*.162,.226,.279],.056,.043,5);
        g.rod(jewel,[x+s*.162,.226,.279],[x+s*.269,.433,.296],.044,0,5);
      }
    }else if(weapon==='bow'){
      for(const d of sides){
        const mid:Point=[-.22,d*.427,.089],tip:Point=[-.096,d*.773,.126];
        g.rod(coat,[0,0,0],mid,.049,.063);
        g.rod(edge,mid,tip,.068,.021);
        g.rod(ivory,tip,[.115,0,.089],.009);
        g.rod(edge,mid,[-.361,d*.651,.106],.045,0);
        g.gem(jewel,[-.22,d*.427,.132],.071,.113,.058);
        if(is('Hvwd','H009'))g.oval(id==='Hvwd'?0xc76534:jewel,tip,.076,.076,.076);
      }
    }else if(id==='H008'){
      // Long brass barrel, dark wooden stock and a raised sight.
      g.rod(0x6e371d,[.126,-.177,-.481],[-.066,.135,.352],.125,.071);
      g.rod(edge,[.116,-.184,-.501],[.105,-.162,-.441],.14,.14);
      barrel(g,rifleBase,rifleTip,.136,edge);
      g.rod(ink,[0,.191,.003],[-.084,.39,.305],.058,.059);
      g.rod(edge,[-.075,.367,.269],[-.093,.41,.334],.076,.081);
    }else if(weapon==='gun'){
      g.rod(leather,[.13,0,-.287],[-.113,.185,.225],.097,.116);
      barrel(g,marineBase,marineTip,.185,edge);
      for(let i=0;i<3;i++){
        const p:Point=[-.13-i*.039,.207+i*.045,.277+i*.094];
        g.rod(i===1?jewel:coat,p,[p[0]-.012,p[1]+.014,p[2]+.03],.172,.174,12);
      }
    }else if(id==='Nplh'){
      if(s===1)continue;
      g.rod(ink,[0,-.79,0],[0,.879,0],.065);
      for(const y of [-.75,-.32,.35,.66])g.rod(edge,[0,y,0],[0,y+.09,0],.084,.079);
      g.loft(silver,[[.324,.01,.01,0,-.451],[.664,.23,.064,0,-.207],[.934,.234,.074,0,-.18],[1.276,.003,.01,0,-.087]],6);
      g.gem(edge,[0,.685,.078],.086,.172,.042,5);
    }else if(weapon==='ring'||weapon==='glaive'){
      crescent(g,s,id,edge,jewel);
    }else{
      const staff=robe||id==='Npbm',low=staff?(animated?-.812:-.916):-.318;
      g.rod(ink,[0,low,0],[0,staff?.799:.604,0],.044,.052);
      for(const h of [low,-.181,.157,.249,.45])g.rod(edge,[0,h,0],[0,h+.046,0],.065,.057);
      g.gem(jewel,[0,low,0],.067,.061,.067);
      switch(weapon){
        case 'blade':
          blade(g,edge,jewel);
          break;
        case 'hammer':
          maul(g,edge,jewel);
          break;
        case 'axe':
          for(let j=0;j<7;j++)g.rod(0x5b3021,[0,-.185+j*.052,0],[0,-.139+j*.052,0],.062,.057);
          for(const y of [.406,.653]){
            g.rod(ink,[0,y,-.094],[0,y,.094],.068);
            g.rod(edge,[0,y,-.109],[0,y,.109],.043,.043,8);
          }
          for(const d of sides){
            g.loft(silver,[[.173,.02,.014,0,d*.367],[.451,.185,.075,0,d*.206],[.679,.196,.074,0,d*.226],[.913,.017,.015,0,d*.357]],6);
            g.gem(coat,[d*.169,.558,.066],.163,.178,.042,4);
          }
          g.rod(edge,[0,.33,0],[0,.915,0],.101,0);
          break;
        default:
          focus(g,id,coat,edge,jewel);
          if(weapon==='totem')for(let i=-1;i<=1;i++)
            g.rod(lining,[i*.095,.942,0],[i*.226,1.274,-.106],.093,0);
      }
    }
  }
  if(!legacy)armor(g,{id,coat,lining,edge,jewel,skin,hair,width,robe,bare,wing,archer,riding,giant});
  // Lift only the rider and its bind pose. The mount stays at ground level.
  const riderBones=bind.length;
  if(riding){
    for(const point of bind)point[1]+=.31;
    const saddle=pivot('saddle',hips,[0,1,0]);
    mount(g,id,saddle,pivot);
  }
  const geometry=g.finish();
  if(legacy){
    const pos=geometry.getAttribute('position'),joints=geometry.getAttribute('skinIndex');
    const offset=new T.Vector3(...bind[head]!),v=new T.Vector3(),axis=new T.Vector3(1,0,0);
    for(let i=0;i<pos.count;i++)if(joints.getX(i)===head){
      v.fromBufferAttribute(pos,i).sub(offset).applyAxisAngle(axis,-.316).add(offset);
      pos.setXYZ(i,v.x,v.y,v.z);
    }
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.56,metalness:.18});
    return {geometry,material,pivots:g.pivots,bind,weapon,robe,wing,giant};
  }
  proportions(id,riding)(geometry,bind,g.pivots,riderBones);
  polish(geometry);
  const material=heroFinish(geometry,id==='N00W');
  return {geometry,material,pivots:g.pivots,bind,weapon,robe,wing,giant};
}

export function legacyPaladin(){
  const {geometry,material}=sculpt('Hpal',false);
  return new T.Mesh(geometry,material);
}

/** One draw per figure. Geometry and material belong to the calling scene. */
export function rosterModel(id:string,compact=false){
  if(id==='Hpal')return knightStatue();
  const {geometry,material}=sculpt(id,false,compact);
  geometry.deleteAttribute('skinIndex');
  geometry.deleteAttribute('skinWeight');
  const mesh=new T.Mesh(geometry,material);
  mesh.name=id;
  return mesh;
}

export type CombatPose={x:number;z:number;yaw:number;hp:number;moving:boolean;hurt:number;attack:number;veiled?:boolean;empowered?:boolean;cast?:number;windup?:number;aim?:{x:number;y:number;z:number}};

// All leg hinges rotate about local X. Measure the sole in its own joint
// space once, then project its lowest edge onto the ground during the gait.
function soleHeight(geometry:T.BufferGeometry,rig:T.Skeleton,foot:T.Bone){
  const index=rig.bones.indexOf(foot),inverse=rig.boneInverses[index]!;
  const pos=geometry.getAttribute('position'),joints=geometry.getAttribute('skinIndex');
  const point=new T.Vector3(),edge:number[]=[];
  for(let i=0;i<pos.count;i++){
    if(joints.getX(i)!==index||pos.getY(i)>.24)continue;
    point.fromBufferAttribute(pos,i).applyMatrix4(inverse);
    edge.push(point.y,point.z);
  }
  return (angle:number)=>{
    const c=Math.cos(angle),s=Math.sin(angle);
    let y=0;
    for(let i=0;i<edge.length;i+=2)y=Math.min(y,edge[i]!*c-edge[i+1]!*s);
    return y;
  };
}

function projectedY(p:T.Vector3,angle:number){
  return p.y*Math.cos(angle)-p.z*Math.sin(angle);
}

/** Battle version of the miniature, with one rigid bone per armour section. */
export function rosterActor(id:string){
  if(id==='Hpal')return knightActor();
  const compact=typeof matchMedia!=='undefined'&&matchMedia('(pointer: coarse), (max-width: 760px)').matches;
  const {geometry,material,pivots,bind,weapon,robe,wing,giant}=sculpt(id,true,compact);
  const node=new T.Group();
  node.name=id;
  node.visible=false;
  const mesh=new T.SkinnedMesh(geometry,material);
  const bones=pivots.map(()=>new T.Bone());
  for(let i=0;i<bones.length;i++){
    const bone=bones[i]!,{name,parent}=pivots[i]!;
    bone.name=name;
    bone.position.set(...bind[i]!);
    if(parent<0)mesh.add(bone);
    else{
      bone.position.sub(new T.Vector3(...bind[parent]!));
      bones[parent]!.add(bone);
    }
  }
  const rig=new T.Skeleton(bones);
  mesh.bind(rig);
  mesh.boundingSphere=new T.Sphere(new T.Vector3(0,1.1,0),2.88);
  mesh.scale.setScalar(.965);
  const joint=(name:string)=>rig.getBoneByName(name)!;
  const hips=joint('hips'),body=joint('body'),head=joint('head');
  const hem=rig.getBoneByName('hem');
  const tail=rig.getBoneByName('tail');
  const legs=tail?sides.flatMap(s=>sides.map(end=>{
    const hock=joint('hock'+s+end);
    return {sign:s*end,end,bone:joint('mount'+s+end),hock,sole:soleHeight(geometry,rig,hock)};
  })):[];
  const limbs=sides.map(s=>({
    s,thigh:joint('thigh'+s),shin:joint('shin'+s),boot:joint('boot'+s),mantle:joint('mantle'+s),
    sole:tail||id==='N00W'?undefined:soleHeight(geometry,rig,joint((id==='Ucrl'?'shin':'boot')+s)),
    arm:joint('arm'+s),elbow:joint('elbow'+s),hand:joint('hand'+s)
  }));
  const muzzle=new T.Object3D();
  muzzle.name='muzzle';
  if(id==='Ucrl')muzzle.position.set(.335,.015,.434);
  else if(weapon==='blade')muzzle.position.set(-.263,1.26,-.072);
  else if(id==='H008')muzzle.position.set(...rifleTip);
  else if(weapon==='gun')muzzle.position.set(...marineTip);
  else if(weapon==='bow')muzzle.position.set(0,0,.18);
  else if(weapon==='claws')muzzle.position.set(-.3195,.433,.296);
  else if(weapon==='ring')muzzle.position.set(0,.439,.135);
  else if(id==='Nplh')muzzle.position.set(-.087,1.276,0);
  else if(weapon==='glaive')muzzle.position.set(.182,.723,.14);
  else if(weapon==='hammer')muzzle.position.set(0,.824,.094);
  else if(weapon==='axe')muzzle.position.set(-.357,.913,0);
  else muzzle.position.set(0,.872,.09);
  if(id!=='Ucrl')muzzle.position.multiply(new T.Vector3(.82,.94,.88));
  joint('hand-1').add(muzzle);
  const alignGun=weapon==='gun'?gunAim(id,muzzle):undefined;

  // Radially graded contact patch, with no texture or shadow-map pass.
  const shadowGeo=new T.CircleGeometry(giant?.86:.72,24).rotateX(-Math.PI/2);
  const alpha=new Float32Array(shadowGeo.attributes.position!.count*4).fill(1);
  for(let i=3;i<alpha.length;i+=4)alpha[i]=i===3?.85:0;
  shadowGeo.setAttribute('color',new T.BufferAttribute(alpha,4));
  const shade=new T.Mesh(shadowGeo,new T.MeshBasicMaterial({
    color:0x0e061a,transparent:true,vertexColors:true,depthWrite:false
  }));
  shade.position.y=.018;
  shade.scale.z=tail?1.6:.82;
  node.add(shade,mesh);

  let previous=-1,run=0,phase=0;
  const ranged=robe||weapon==='gun'||weapon==='bow'||id==='H007'||id==='H000';
  const paired=weapon==='claws'||id==='Nbst'||id==='Hmkg'||weapon==='glaive'&&id!=='Nplh';
  function pose(p:CombatPose,time:number,_code:string,_ally?:boolean){
    node.position.set(p.x,0,p.z);
    mesh.scale.setScalar(p.empowered?1.15:.965);
    if(material.transparent!==!!p.veiled){
      material.transparent=!!p.veiled;
      material.opacity=p.veiled?.36:1;
      material.depthWrite=!p.veiled;
      material.needsUpdate=true;
    }
    node.rotation.y=p.yaw+Math.PI;
    node.visible=p.hp>0;
    const reset=previous<0||time<previous||time-previous>.4||!node.visible;
    if(reset)run=phase=0;
    const dt=reset?0:Math.min(time-previous,.1);
    previous=time;
    run+=((p.moving?1:0)-run)*Math.min(1,dt*13);
    phase+=dt*(giant?9.5:11.5)*run;
    const gait=Math.sin(phase)*run,lift=Math.cos(phase)*run;
    const breath=Math.sin(time*2.65),flutter=Math.sin(time*4.25);
    // The combat snapshot counts down from one for a third of a second.
    const attack=T.MathUtils.clamp(p.attack,0,1),hurt=T.MathUtils.clamp(p.hurt,0,1);
    const cast=p.cast??0,wind=(p.windup??0)*(1-cast);
    const stroke=T.MathUtils.smoothstep(attack,0,.93)*(1-cast);
    const pull=stroke*(ranged?.49:1),follow=Math.sin(attack*Math.PI)*attack;
    hips.position.y=bind[0]![1]+.028*lift*lift-.035*pull-.026*hurt;
    if(id==='N00W')hips.position.y+=.084+.058*breath;
    hips.rotation.y=.112*gait;
    if(hem)hem.rotation.set(.06*flutter+.105*run+.05*lift,.1*gait-.12*wind,.065*breath);
    if(tail){
      tail.rotation.y=flutter*.24+gait*.22;
      tail.rotation.x=run*.27+breath*.055;
      for(const leg of legs){
        const stride=leg.sign*.487*gait,swing=Math.max(0,leg.sign*lift);
        leg.bone.rotation.x=stride;
        leg.hock.rotation.x=-leg.end*.72*swing-.26*stride;
        const contact=projectedY(leg.hock.position,stride)+leg.sole(stride+leg.hock.rotation.x);
        leg.bone.position.y=.125*swing-hips.position.y-contact;
      }
    }
    body.rotation.set(.017*breath+.113*run-.19*hurt+.16*pull-.09*cast-.08*wind,
      -.157*gait+.34*pull-.35*wind+.119*follow,.043*lift-.112*hurt,'YXZ');
    head.rotation.set(.062-body.rotation.x*.81+.018*flutter,-body.rotation.y*.81-hips.rotation.y,0);
    for(const {s,thigh,shin,boot,sole,mantle,arm,elbow,hand} of limbs){
      const step=Math.max(0,s*lift);
      const bend=.88*step;
      // Each carapace shin carries two feet. Pitching that joint drives
      // one of the two tips underground, so keep the pair level in stance.
      thigh.rotation.x=tail?s*.056*gait:id==='Ucrl'?-s*.38*gait:-s*.54*gait-bend*.56;
      shin.rotation.x=tail?0:id==='Ucrl'?-thigh.rotation.x:bend;
      boot.rotation.x=tail?0:-thigh.rotation.x-bend-.094*step;
      if(sole){
        const knee=thigh.rotation.x+shin.rotation.x;
        const lower=id==='Ucrl'?sole(knee):projectedY(boot.position,knee)+sole(knee+boot.rotation.x);
        const contact=projectedY(shin.position,thigh.rotation.x)+lower;
        thigh.position.y=.105*step-hips.position.y-contact;
      }
      if(id==='H002')mantle.rotation.set(0,0,0);
      else if(wing)mantle.rotation.set(.061*breath,s*(.155+.21*flutter+.22*run+.16*pull-.23*cast),s*.077*breath);
      else if(id==='Ucrl')mantle.rotation.set(.025*breath,.037*s*pull,.032*s*lift);
      else if(id==='N00W')mantle.rotation.set(.15*run+.132*s*breath,.207*s*flutter,s*.086*flutter);
      else mantle.rotation.set(.054+.161*run+.074*s*lift+.026*breath,.093*gait,.035*s*flutter);
      const active=s===-1||paired;
      const reach=active?stroke:0;
      const raise=active?wind:0;
      const invoke=cast*(active?1:.64);
      const guard=active?0:hurt*.42;
      const stride=active&&(robe||weapon==='staff')?.14:.315;
      arm.rotation.set(.026*breath+s*stride*gait*(1-attack)-1.03*reach-1.16*raise-1.21*invoke-guard,
        active?-s*.14*reach:0,s*(.051+.193*raise+.1*reach+.31*invoke));
      elbow.rotation.x=.49*reach-.24*raise-.055*breath-.26*invoke;
      if(id==='Harf'&&s===1){
        arm.rotation.set(-.14-.07*gait-.24*wind-.13*hurt,.14,.14+.14*stroke);
        elbow.rotation.x=.14+.14*wind;
        hand.rotation.set(-arm.rotation.x-elbow.rotation.x,.24-body.rotation.y*.7,-.08);
        continue;
      }
      if(weapon==='gun'&&active){
        const aim=Math.min(1,reach+wind+(p.aim?invoke:0));
        arm.rotation.x=-.547*aim-(p.aim?0:.44*invoke)-.14*gait*(1-aim);
        elbow.rotation.x=.16*aim;
        const level=(id==='H008'?.535:.432)*aim;
        hand.rotation.set(level-arm.rotation.x-elbow.rotation.x-body.rotation.x,-body.rotation.y+.26*aim,0,'YXZ');
        if(p.aim&&aim>0)alignGun!(hand,p.aim,aim);
        continue;
      }
      const angle=ranged?.46*reach-.29*raise:
        (weapon==='claws'?.71:1.37)*reach-.83*raise+(active?.45*follow:0);
      const flare=id==='Nbst'?.29*raise+.17*reach:0;
      hand.rotation.set(angle-arm.rotation.x-elbow.rotation.x-.49*invoke,-s*flare,s*(.091*raise-.068*reach-flare));
    }
    material.emissive.setRGB(.53*hurt+.04*cast,.072*hurt+.053*cast,.031*hurt+.11*cast);
  }
  function dispose(){
    node.removeFromParent();
    rig.dispose();
    geometry.dispose();
    material.dispose();
    shadowGeo.dispose();
    shade.material.dispose();
    node.clear();
  }
  return {node,muzzle,pose,dispose};
}
