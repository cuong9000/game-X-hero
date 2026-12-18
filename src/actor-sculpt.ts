import {Forge,type Point} from './actor-forge.js';

export type Kind='mage'|'ally'|'orc'|'heavy';
const gold=0xedaf4d,light=0xffdfa1,shade=0x98592c,iron=0x313747,mail=0x68778b,edge=0xa6bcce,
  leather=0x66382b,hide=0x372131,dark=0x211e32,white=0xf9e6b7,ink=0x1f102a,purple=0x692d92,
  violet=0xb059e5,crystal=0xff9aff,blue=0x17589b,cyan=0x6aeeff,scarlet=0xaa2922;

function weapon(g:Forge,kind:Kind):Point {
  if(kind==='mage'){
    g.rod(ink,[0,-.86,0],[0,.51,0],.021,.031,10);
    g.rod(gold,[0,-.89,0],[0,-.71,0],.008,.03);
    for(const y of [-.7,-.29,-.22,.1,.36,.44])g.rod(gold,[0,y,0],[0,y+.032,0],.034,.029);
    g.gem(gold,[0,.51,0],.066,.12,.057);
    g.gem(violet,[0,.695,0],.079,.182,.069);
    g.gem(crystal,[0,.715,.026],.051,.122,.062);
    for(const s of [-1,1]){
      g.rod(gold,[0,.47,0],[s*.105,.626,0],.024,.033);
      g.rod(light,[s*.105,.626,0],[s*.086,.813,0],.032,0);
      g.gem(violet,[s*.102,.61,.025],.018,.039,.014);
      g.rod(gold,[0,-.24,0],[s*.042,-.6,0],.01,.005);
    }
    return [0,.7,0];
  }
  if(kind==='ally'){
    g.rod(leather,[0,-.02,.225],[0,.065,-.575],.076,.055);
    g.rod(mail,[0,.06,.08],[0,.125,-.69],.04,.031);
    g.rod(cyan,[0,.092,-.03],[0,.16,-.7],.013);
    for(const s of [-1,1]){
      g.rod(iron,[0,.08,-.55],[s*.26,.08,-.59],.045,.034);
      g.rod(gold,[s*.26,.08,-.59],[s*.47,.08,-.39],.037,.012);
      g.rod(edge,[s*.47,.08,-.39],[0,.12,0],.006);
    }
    g.gem(cyan,[0,.128,-.656],.046,.052,.064);
    return [0,.13,-.7];
  }
  const heavy=kind==='heavy';
  g.rod(leather,[0,-.3,0],[0,.65,0],.036,.031);
  g.rod(iron,[0,-.34,0],[0,-.25,0],.04,.055);
  g.rod(heavy?gold:mail,[0,.29,0],[0,.64,0],.053,.07);
  for(const s of heavy?[-1,1]:[-1]){
    g.loft(iron,[[.22,.024,.018,s*.29],[.38,.055,.166,s*.155],[.53,.066,.158,s*.141],[.66,.024,.042,s*.232]],6);
    g.loft(edge,[[.22,.026,.014,s*.29],[.37,.026,.044,s*.299],[.52,.031,.048,s*.29],[.66,.025,.03,s*.255]],6);
    g.rod(gold,[.055,.476,0],[.05,.476,s*.165],.016,.007);
  }
  g.rod(edge,[0,.61,0],[0,.815,0],.062,0);
  return [0,.51,-.28];
}

export function sculpt(kind:Kind){
  const g=new Forge(), mage=kind==='mage',ally=kind==='ally',orc=!mage&&!ally,heavy=kind==='heavy';
  const skin=orc?(heavy?0x58793c:0x83aa48):(mage?0xe9ad8b:0xc9885d);
  const cloth=orc?scarlet:mage?purple:blue,trim=heavy||mage?gold:edge;
  const hip=g.joint('hips',-1,[0,orc?.84:.91,0]);
  const w=orc?.258:mage?.162:.193;
  g.loft(orc?hide:dark,[[-.114,w*.92,.113],[.015,w*1.1,.151],[.126,w*.82,.107]]);
  const torso=g.joint('spine',hip,[0,.05,0]);
  const shoulder=orc?.343:mage?.191:.224;
  const chest=orc?.36:mage?.187:.233;
  const dy=orc?.424:.421;
  g.loft(orc?skin:mage?purple:blue,[
    [-.038,w,.134],[.12,w*.85,.105],[.28,chest*.96,orc?.202:.138,-.026],
    [.373,chest,orc?.188:.124,-.026],[.452,chest*.76,.103,-.01],[.482,.072,.077,-.026]
  ],12);
  if(orc){
    g.loft(heavy?iron:leather,[[.134,.273,.166],[.272,.382,.234,-.017],[.349,.392,.208,-.025],[.413,.285,.188,-.03]],10);
    for(const s of [-1,1]){
      g.rod(heavy?gold:shade,[s*.26,.419,-.141],[0,.213,-.25],.045,.028);
      g.rod(trim,[s*.26,.418,-.165],[0,.213,-.274],.008);
      for(let i=0;i<3;i++)g.gem(mail,[s*(.06+i*.08),.265+i*.055,-.251+i*.032],.021,.021,.023);
    }
    g.gem(iron,[0,.26,-.26],.084,.113,.044);
    g.gem(heavy?gold:scarlet,[0,.26,-.299],.052,.071,.024);
  }else{
    // A ridged leather corslet over the tunic, with parallel gold seams.
    g.loft(mage?0x351748:leather,[[.01,w*1.08,.154],[.13,w*.906,.131],[.235,chest,.151,-.01]],12);
    for(const s of [-1,1]){
      g.rod(trim,[s*.125,.039,.108],[s*.084,.217,.117],.008);
      g.rod(trim,[s*.084,.217,.117],[s*.17,.363,.058],.008);
      g.rod(trim,[s*.12,.048,-.103],[s*.094,.241,-.142],.007);
    }
    if(ally){
      g.rod(leather,[-.138,.052,.118],[.178,.44,.106],.048);
      g.rod(hide,[-.126,.058,.154],[.275,.572,.133],.082,.086);
      g.rod(gold,[.206,.484,.136],[.239,.525,.136],.091);
      for(let i=0;i<4;i++){
        const x=.199+i*.042;
        g.rod(leather,[x,.535,.125],[x+.138,.714+i*.017,.13],.009);
        g.gem(cyan,[x+.128,.71+i*.017,.134],.021,.059,.018);
      }
    }
  }
  g.loft(leather,[[-.03,w*1.11,.158],[.052,w*1.06,.16]]);
  for(const y of [-.029,.044])g.loft(trim,[[y,w*1.14,.165],[y+.012,w*1.13,.165]]);
  for(const s of [-1,1]){
    g.gem(trim,[0,.015,s*.165],.063,.069,.017);
    g.gem(mage?crystal:cloth,[0,.015,s*.183],.039,.047,.013);
  }
  g.oval(leather,[-w,-.018,.057],.064,.093,.073);
  g.gem(trim,[-w,-.012,.126],.021,.021,.012);
  // Split tails, independently swaying behind the legs.
  for(const s of [-1,1]){
    const side=s===1?'R':'L';
    g.joint('tail'+side,hip,[s*.064,.049,.067]);
    const length=mage?.463:orc?.335:.29;
    g.loft(cloth,[[-length,.084,.024,.159,s*.141],[-length*.76,.116,.052,.129,s*.08],
      [-.148,.142,.098,.058,s*.043],[-.011,w*.66,.102,0,s*.011]],8);
    g.loft(trim,[[-length-.012,.084,.024,.159,s*.141],[-length+.015,.095,.037,.159,s*.133]],8);
    g.rod(trim,[s*.045,-.011,.082],[s*.159,-length,.184],.008,.006);
    if(mage){
      g.gem(gold,[s*.113,-.343,.181],.041,.069,.008);
      g.gem(violet,[s*.113,-.343,.189],.021,.041,.005);
    }
  }
  g.part(torso);
  g.rod(skin,[0,.409,-.029],[0,.586,-.063],orc?.144:.063);
  g.loft(cloth,[[.388,chest*1.03,.197,-.02],[.452,chest*.9,.174,-.022],[.532,orc?.19:.111,.117,-.042]]);
  if(mage){
    g.rod(gold,[-.16,.42,.078],[0,.31,.167],.014);
    g.rod(gold,[.16,.42,.078],[0,.31,.167],.014);
    g.gem(gold,[0,.312,.162],.068,.093,.025);
    g.gem(crystal,[0,.312,.186],.035,.066,.016);
  }
  const head=g.joint('head',torso,[0,orc?.608:.614,orc?-.182:-.055]);
  if(orc){
    g.loft(skin,[[-.149,.124,.107,-.057],[-.106,.182,.152,-.042],
      [-.036,.189,.197,-.027],[.036,.174,.171],[.14,.141,.13]]);
    g.oval(skin,[0,-.075,-.153],.142,.069,.078);
    g.rod(ink,[-.117,-.051,-.205],[.117,-.051,-.205],.014);
    g.gem(0x638237,[0,.002,-.205],.079,.058,.047);
    for(const s of [-1,1]){
      g.rod(skin,[s*.129,.033,0],[s*.292,.136,.035],.073,0);
      g.gem(ink,[s*.079,.037,-.161],.061,.032,.03);
      g.gem(0xffba35,[s*.078,.037,-.19],.032,.018,.009);
      g.rod(white,[s*.101,-.092,-.205],[s*.107,.034,-.241],.031,0);
      g.rod(iron,[s*.014,.045,-.17],[s*.153,.087,-.128],.025,.033);
      if(heavy){
        g.rod(white,[s*.144,.109,0],[s*.257,.192,0],.073,.055);
        g.rod(white,[s*.257,.192,0],[s*.268,.347,-.106],.055,0);
      }
    }
    g.loft(iron,[[.062,.199,.193],[.152,.181,.168],[.231,.073,.093]],9);
    g.loft(trim,[[.062,.204,.199],[.092,.203,.19]],9);
    g.gem(trim,[0,.118,-.18],.043,.115,.034);
    g.rod(scarlet,[0,.197,0],[0,.277,.154],.065,.039);
  }else{
    const hair=mage?ink:0x301d19;
    g.loft(skin,[[-.134,.045,.053,-.058],[-.092,.089,.091,-.025],
      [-.016,.113,.113,-.016],[.057,.115,.106],[.125,.076,.076]],12);
    g.gem(skin,[0,-.036,-.127],.021,.032,.023);
    for(const s of [-1,1]){
      g.oval(skin,[s*.109,-.029,-.003],.023,.041,.019);
      g.rod(ink,[s*.022,.002,-.124],[s*.083,.013,-.092],.009);
      g.gem(cyan,[s*.05,-.012,-.118],.014,.008,.008);
      g.gem(gold,[s*.119,-.072,.001],.013,.028,.011);
    }
    g.oval(hair,[0,.044,.031],.131,.138,.124,12);
    for(let i=-3;i<=3;i++){
      const x=i*.033;
      g.rod(i%2?hair:mage?0x3a1c41:0x482922,[x,.105,.058],[x+.041,.04+i*.008,-.139+Math.abs(x)*.44],.042,.024);
    }
    if(mage){
      g.loft(gold,[[.043,.135,.128,.013],[.059,.135,.126,.013]],12);
      g.gem(violet,[0,.044,-.126],.022,.047,.013);
      for(const s of [-1,1])g.rod(hair,[s*.092,.081,-.025],[s*.108,-.205,-.031],.044,.014);
      g.rod(gold,[0,.049,.135],[0,.031,.199],.071,.059);
      g.joint('pony',head,[0,.034,.173]);
      for(let i=-2;i<=2;i++){
        const x=.025*i;
        const tint=i%2?0x371b40:0x24142d;
        g.rod(tint,[x,0,0],[x-.021,-.125,.082],.025,.042);
        g.rod(tint,[x-.021,-.125,.082],[x-.071,-.354,.127],.042,.032);
        g.rod(tint,[x-.071,-.354,.127],[x-.158,-.528+Math.abs(i)*.037,.211],.032,0);
      }
      g.rod(gold,[-.067,-.316,.107],[-.078,-.351,.125],.071);
    }
  }
  const limb=orc?.132:mage?.076:.089;
  const leg=orc?.363:.4;
  for(const s of [-1,1]){
    const side=s===1?'R':'L';
    const thigh=g.joint('thigh'+side,hip,[s*(orc?.157:.101),-.017,0]);
    g.loft(mage?0x362038:hide,[[-leg,limb*.74,limb*.75],[-leg*.5,limb,limb*1.1],[-.091,limb*1.15,limb*1.24],[.031,limb,limb]]);
    g.loft(trim,[[-leg*.7,limb*.99,limb*1.05],[-leg*.65,limb,limb*1.06]]);
    const shin=g.joint('shin'+side,thigh,[0,-leg,0]);
    g.loft(mage?0x28223c:leather,[[-leg,limb*.65,limb*.71],[-leg*.74,limb*.7,limb*.73],
      [-.116,limb*.99,limb*1.09],[.021,limb*.8,limb*.94]]);
    g.loft(trim,[[-.101,limb*1.03,limb*1.14],[-.071,limb*1.06,limb*1.14]]);
    g.loft(iron,[[-leg*.9,limb*.83,limb*.83],[-leg*.81,limb*.84,limb*.83]]);
    g.gem(mail,[0,-.029,-limb*.75],limb*.95,.11,limb*.67);
    g.gem(trim,[0,-.023,-limb*1.26],limb*.42,.069,.017);
    g.joint('foot'+side,shin,[0,-leg,0]);
    const shoe=orc?.136:.082;
    g.loft(dark,[[-.09,shoe,.154,-.051],[-.046,shoe,.162,-.056],[.035,shoe*.74,.105,-.012]],8);
    g.loft(orc?iron:shade,[[-.096,shoe,.157,-.056],[-.069,shoe*1.025,.164,-.056]],8);
    const upper=g.joint('arm'+side,torso,[s*shoulder,dy,0]);
    const a=orc?.137:mage?.059:.078;
    g.loft(orc?skin:mage?skin:0xebe0cc,[[-.339,a*.7,a*.74],[-.21,a*.98,a*1.05],[-.094,a*1.11,a*1.1],[.022,a,a]]);
    const pauldron=orc?.2:mage?.099:.116;
    g.loft(orc?iron:cloth,[[-.121,pauldron,pauldron],[-.039,pauldron*1.12,pauldron*1.08],
      [.051,pauldron*.95,pauldron*.86],[.097,pauldron*.4,pauldron*.38]],8);
    g.loft(trim,[[-.129,pauldron*1.075,pauldron*1.045],[-.094,pauldron*1.092,pauldron*1.063]],8);
    g.gem(trim,[s*pauldron*.94,-.023,0],.035,.078,.069);
    if(orc){
      g.rod(edge,[s*.08,.056,0],[s*.203,.225,0],.058,0);
      if(heavy)g.rod(edge,[s*.13,.011,-.083],[s*.283,.108,-.211],.061,0);
    }
    const lower=g.joint('elbow'+side,upper,[0,-.315,0]);
    g.loft(orc?skin:cloth,[[-.283,a*.66,a*.65],[-.09,a*1.02,a],[-.015,a*.83,a*.84],[.037,a*.66,a*.71]]);
    g.loft(orc?leather:iron,[[-.26,a*.79,a*.8],[-.106,a*1.11,a*1.09]],8);
    for(const y of [-.241,-.125])g.loft(trim,[[y,a*(y<-.2?.911:1.11),a*(y<-.2?.921:1.12)],
      [y+.026,a*(y<-.2?.98:1.14),a*(y<-.2?.973:1.16)]],8);
    g.joint('hand'+side,lower,[0,-.303,0]);
    g.oval(orc?skin:hide,[0,0,0],a*.82,a,a*.84);
  }
  g.part(g.pivots.findIndex(p=>p.name==='handR'));
  const muzzle=weapon(g,kind);
  return {pivots:g.pivots,geometry:g.finish(),muzzle};
}
