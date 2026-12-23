import * as T from 'three';
import {Forge,type Point} from './actor-forge.js';
import {dressSurface} from './creature-surface.js';

const gold=0xf1b044,light=0xffeba4,brass=0xa14e24,iron=0x282234,steel=0x627997,
  silver=0xbcd9e4,ink=0x120e23,red=0xaa1336,blue=0x164997,cyan=0x51ebff;
const sides=[-1,1];
const tau=Math.PI*2;

// Use the same bind pose and bone indices as the actor we dress. Animated
// transforms already include idle movement, so read the inverse bind matrices.
function costume(skeleton:T.Skeleton){
  const g=new Forge();
  const slots=new Map<string,number>();
  skeleton.bones.forEach((bone,i)=>{
    const at=new T.Vector3().setFromMatrixPosition(skeleton.boneInverses[i]!.clone().invert());
    slots.set(bone.name,g.joint(bone.name,-1,at.toArray()));
  });
  function part(name:string){
    const slot=slots.get(name);
    if(slot===undefined)throw new Error('Missing campaign joint '+name);
    g.part(slot);
  }
  return {g,part};
}

function hammer(g:Forge){
  g.rod(iron,[0,-.32,0],[0,.68,0],.037);
  for(const y of [-.31,-.24,-.13,.12,.25,.34,.62])g.rod(gold,[0,y,0],[0,y+.038,0],.048,.042);
  g.gem(light,[0,-.333,0],.063,.084,.063);
  // Hammer faces are perpendicular to the swing, with bevelled striking rims.
  g.loft(brass,[[.34,.087,.113],[.416,.147,.235],[.636,.145,.23],[.702,.088,.114]],8);
  for(const s of sides){
    g.rod(iron,[0,.52,s*.102],[0,.52,s*.277],.142,.159,8);
    g.rod(gold,[0,.52,s*.232],[0,.52,s*.297],.178,.171,8);
    g.rod(light,[0,.52,s*.292],[0,.52,s*.321],.165,.14,8);
    g.rod(steel,[0,.52,s*.32],[0,.52,s*.327],.118,.11,8);
    g.gem(gold,[s*.135,.52,0],.038,.163,.149,4);
    g.gem(cyan,[s*.17,.52,0],.033,.092,.078,4);
  }
  g.gem(gold,[0,.72,0],.053,.104,.053);
}

function staff(g:Forge){
  g.rod(ink,[0,-.96,0],[0,.61,0],.019,.037,10);
  for(const y of [-.9,-.81,-.24,-.15,.14,.24,.45,.53])g.rod(silver,[0,y,0],[0,y+.049,0],.042,.03);
  g.gem(cyan,[0,-.94,0],.034,.114,.034);
  for(const s of sides){
    g.rod(gold,[0,.46,0],[s*.165,.66,0],.032,.04);
    g.rod(silver,[s*.165,.66,0],[s*.145,.837,0],.04,.025);
    g.rod(silver,[s*.145,.837,0],[s*.08,.945,0],.026,0);
    g.gem(cyan,[s*.136,.618,0],.027,.051,.05);
    g.rod(cyan,[0,.33,s*.019],[0,.59,s*.041],.012,.006);
  }
  g.gem(blue,[0,.753,0],.101,.259,.101);
  g.gem(cyan,[0,.755,0],.105,.197,.106);
  g.gem(0xffffff,[0,.784,.071],.043,.093,.044);
}

/** A mantle over the shoulder blades and two independent, flared pleats
 * behind the legs. The crest faces the chase camera (+Z). */
function cloak({g,part}:ReturnType<typeof costume>,mage:boolean){
  const cloth=mage?blue:red,edge=mage?silver:gold,trim=mage?0x08254d:0x59102f;
  part('spine');
  g.loft(cloth,[[-.123,.249,.063,.155],[.13,.24,.078,.14],[.35,.292,.095,.097],[.436,.232,.081,.092]]);
  for(const s of sides){
    g.rod(edge,[s*.23,.39,.145],[s*.202,-.07,.191],.013,.008);
    g.rod(trim,[s*.143,.373,.179],[s*.103,-.061,.216],.021,.009);
    for(let j=0;j<3;j++){
      const y=.083+j*.071;
      g.rod(edge,[0,y,.231],[s*(.132+j*.021),y+.094,.209-j*.014],.021,.007);
    }
  }
  g.gem(edge,[0,.219,.232],.084,.19,.023,4);
  g.gem(mage?cyan:0xfff3bf,[0,.233,.256],.04,.089,.012,4);
  for(const s of sides){
    part(s>0?'tailR':'tailL');
    const hem=mage?-.736:-.609;
    g.loft(cloth,[[hem,.15,.036,.29,s*.101],[hem+.092,.186,.06,.264,s*.08],
      [-.226,.17,.084,.147,s*.056],[.068,.155,.081,.067,s*.044]],8);
    g.loft(edge,[[hem-.014,.149,.036,.29,s*.101],[hem+.024,.167,.056,.285,s*.097]],8);
    g.rod(edge,[s*.244,hem,.299],[s*.201,-.208,.191],.014,.009);
    g.rod(trim,[s*.109,hem+.018,.329],[s*.063,-.237,.236],.026,.011);
    g.gem(edge,[s*.113,hem+.108,.328],.053,.089,.019,4);
    g.gem(mage?cyan:cloth,[s*.113,hem+.108,.346],.026,.049,.009,4);
  }
}

export function champion(skeleton:T.Skeleton,code:string){
  const rig=costume(skeleton),{g,part}=rig;
  const mage=code==='Hamg',guard=code==='hfoo';
  const plate=guard?steel:mage?blue:gold,edge=guard?silver:mage?cyan:light;
  const cloth=guard?0x275a99:mage?0x142d62:red;
  part('hips');
  g.loft(iron,[[-.158,.234,.168],[-.021,.209,.145],[.104,.176,.122]]);
  part('spine');
  g.loft(plate,[[-.019,.171,.14],[.177,.187,.154],[.318,.26,.178,-.021],
    [.402,.259,.158],[.463,.149,.113]]);
  g.loft(iron,[[.006,.194,.156],[.093,.196,.158]]);
  g.gem(gold,[0,.047,-.16],.066,.054,.032);
  g.loft(cloth,[[.393,.263,.174],[.465,.208,.152],[.536,.135,.141,-.035]]);
  for(const s of sides)g.rod(edge,[s*.194,.399,-.121],[0,.222,-.191],.022,.012);
  g.gem(mage?silver:brass,[0,.291,-.2],.068,.114,.024,4);
  g.gem(cyan,[0,.298,-.22],.037,.069,.018,4);
  if(!guard)cloak(rig,mage);
  part('head');
  if(mage){
    g.loft(blue,[[-.131,.19,.172,.017],[-.03,.162,.198],[.134,.156,.173,.025],
      [.217,.089,.095,.066],[.264,.011,.012,.202]],12);
    g.oval(ink,[0,-.02,-.144],.135,.16,.071);
    for(const s of sides){
      g.rod(silver,[0,.156,-.129],[s*.142,.012,-.162],.019,.012);
      g.rod(silver,[s*.142,.012,-.162],[s*.155,-.163,-.118],.012,.018);
      g.gem(cyan,[s*.053,.013,-.21],.031,.012,.011);
      g.rod(gold,[s*.14,.056,.089],[0,-.073,.19],.011);
    }
    g.gem(cyan,[0,-.037,.198],.039,.089,.017,4);
  }else{
    g.loft(plate,[[-.139,.118,.111,-.051],[-.095,.152,.165,-.013],[.077,.157,.169],
      [.158,.133,.132],[.204,.072,.082]],12);
    g.loft(iron,[[-.032,.16,.18,-.007],[.049,.163,.179,-.006]],12);
    g.loft(edge,[[.045,.166,.183,-.004],[.079,.168,.176]],12);
    g.rod(plate,[0,.138,-.134],[0,-.118,-.195],.033,.019);
    for(const s of sides){
      g.gem(cyan,[s*.066,.009,-.171],.053,.012,.01);
      g.gem(edge,[s*.145,-.022,.014],.027,.129,.07);
      if(!guard)for(let j=0;j<3;j++)
        g.rod(light,[s*.132,.011,.01],[s*(.179+.024*j),.155+j*.028,.173-j*.062],.033,.002);
    }
    g.rod(edge,[0,.139,-.072],[0,.229,.025],.061,.049);
    g.rod(cloth,[0,.216,.017],[0,.29,.154],.053,.063);
    g.rod(cloth,[0,.29,.154],[0,.176,.339],.064,.009);
  }
  for(const s of sides){
    const id=s>0?'R':'L';
    part('thigh'+id);
    g.loft(mage?cloth:iron,[[-.416,.079,.079],[-.136,.112,.109],[.017,.104,.094]]);
    part('shin'+id);
    g.loft(steel,[[-.396,.067,.061],[-.159,.095,.102],[.025,.091,.097]]);
    g.gem(plate,[0,-.123,-.079],.091,.184,.072);
    g.gem(edge,[0,-.081,-.141],.029,.092,.017);
    part('foot'+id);
    g.loft(iron,[[-.092,.097,.155,-.044],[-.024,.096,.164,-.051],[.046,.072,.109,-.01]]);
    part('arm'+id);
    g.loft(cloth,[[-.337,.07,.069],[-.153,.09,.092],[.02,.096,.091]]);
    const w=mage?.123:.166;
    g.loft(plate,[[-.145,w,w],[-.066,w*1.12,w*1.11],[.063,w,w],[.139,w*.45,w*.48]],8);
    g.loft(edge,[[-.163,w,w],[-.119,w*1.1,w*1.09]],8);
    g.gem(edge,[s*w,-.012,0],.052,.095,.096,4);
    g.gem(cyan,[s*(w+.049),-.012,0],.016,.061,.052,4);
    part('elbow'+id);
    g.loft(iron,[[-.302,.067,.071],[-.083,.084,.086],[.037,.072,.073]]);
    g.loft(plate,[[-.257,.077,.082],[-.084,.102,.098]]);
    g.loft(edge,[[-.118,.104,.099],[-.077,.102,.101]]);
    part('hand'+id);
    g.oval(iron,[0,0,0],.073,.091,.08);
    if(guard&&s<0){
      g.rod(steel,[-.07,0,0],[-.131,0,0],.309,.283,8);
      g.gem(gold,[-.14,0,0],.032,.236,.124,4);
    }
  }
  part('handR');
  if(mage)staff(g);
  else if(!guard)hammer(g);
  else{
    g.rod(iron,[0,-.19,0],[0,.186,0],.036);
    g.rod(gold,[0,.15,-.128],[0,.15,.128],.034);
    g.loft(silver,[[.177,.024,.063],[.79,.016,.05],[.96,0,0]],4);
  }
  return dressSurface(g.finish());
}

const crests:Record<string,[number,number]>={
  Nmag:[0xff4e0a,0xffec65],H001:[0xb83ae9,0xff9ff6],H003:[0x004597,cyan],
  E000:[0x118463,0xadff56],E001:[0x1a578b,0x9df6ff],
};

/** A split volcanic carapace. Reuse the heavy's gait, fist and jaw pivots. */
export function demon(skeleton:T.Skeleton,code:string){
  const {g,part}=costume(skeleton),[lava,flame]=crests[code]!;
  const boss=code==='Nmag',horned=boss||code.startsWith('H');
  part('hips');
  g.loft(iron,[[-.19,.329,.195],[.04,.281,.163],[.16,.223,.152]]);
  part('spine');
  g.loft(lava,[[-.021,.253,.154],[.19,.281,.21],[.347,.42,.247],[.488,.32,.2]]);
  for(let i=0;i<3;i++){
    const y=.053+i*.124,w=.249+i*.057,d=.197+i*.031;
    g.loft(iron,[[y,w,d],[y+.061,w+.043,d+.012],[y+.101,w+.038,d]]);
  }
  for(const s of sides){
    g.rod(lava,[0,.136,-.211],[s*.316,.439,-.17],.024,.044);
    g.rod(brass,[0,.171,-.224],[s*.318,.467,-.172],.027,.056);
    // Interlocking ribs protect the heart. The two greater demons carry
    // different silhouettes so the player can read them through the fog.
    for(let i=0;i<4;i++){
      const y=.063+i*.097,x=.199+.044*i;
      g.rod(steel,[s*.017,y,-.201-.024*i],[s*x,y+.079,-.135-i*.01],.013,.034,6);
      g.gem(flame,[s*x,y+.079,-.135-i*.01],.016,.036,.043,4);
    }
    if(boss){
      const root:Point=[s*.16,.316,.167],knuckle:Point=[s*.664,1.18,.41];
      g.rod(iron,root,knuckle,.132,.072);
      g.rod(light,knuckle,[s*.607,1.502,.383],.073,0);
      g.loft(0x50182a,[[.208,.04,.021,.208,s*.18],[.328,.216,.036,.283,s*.391],
        [.76,.17,.036,.359,s*.553],[1.146,.019,.024,.407,s*.659]],6);
      // Layered bat-wing spars and torn membrane lobes.
      for(let j=0;j<6;j++){
        const x=.59+j*.165,y=.014+.076*j;
        g.loft(j%2?0x551931:0x691d26,[
          [y,.003,.003,.504,s*x],[y+.281,.161,.027,.453,s*x],
          [1.02-j*.051,.107,.031,.413,s*(.641+j*.138)],
          [1.18-j*.054,.024,.017,.41,s*(.664+j*.133)]],5);
        g.rod(iron,knuckle,[s*x,y,.504],.045,.011,5);
      }
      g.rod(brass,knuckle,[s*1.54,.816,.398],.084,.042,6);
      g.rod(lava,[s*1.54,.816,.398],[s*1.655,.393,.408],.044,0,5);
    }
    for(let i=0;i<(boss?4:2);i++){
      const a=.23+i*.073,tip:Point=[s*(.76+i*.127),1.02-i*.196,.379+i*.08];
      g.rod(iron,[s*a,.412,.13],tip,.118,0);
      g.rod(lava,[s*a,.417,.105],[tip[0],tip[1],tip[2]-.01],.072,0);
    }
  }
  g.gem(lava,[0,.298,-.268],.114,.194,.066,4);
  g.gem(flame,[0,.298,-.321],.065,.138,.024,4);
  part('head');
  g.loft(ink,[[-.216,.074,.116,-.067],[-.031,.211,.178],[.162,.189,.173],[.259,.063,.08]]);
  g.gem(lava,[0,.129,-.162],.052,.154,.049);
  for(const s of sides){
    part('head');
    const x=horned?.392:.54;
    for(let k=0;k<3;k++){
      const y=.163+k*.019;
      g.rod(boss?brass:iron,[s*(.032+k*.049),y,-.095],
        [s*(.05+k*.09),y+(boss?.495:code==='E001'?.379:.167)-k*.05,.07],.049,0,6);
      g.rod(light,[s*(.018+k*.029),-.061,-.168],[s*(.025+k*.03),-.133,-.195],.016,0,5);
    }
    g.rod(brass,[s*.119,.13,.017],[s*x,.248,.03],.116,.082);
    g.rod(lava,[s*x,.248,.03],[s*(x-.05),horned?.54:.382,-.112],.083,.023);
    g.rod(flame,[s*(x-.027),horned?.415:.319,-.049],[s*(x-.109),horned?.62:.46,-.221],.055,0);
    g.gem(flame,[s*.083,.018,-.17],.076,.036,.027,4);
    g.rod(iron,[s*.027,.051,-.189],[s*.233,.122,-.112],.033,.078);
    g.rod(lava,[s*.133,-.064,-.124],[s*.046,-.237,-.176],.058,0);
    const id=s>0?'R':'L';
    part('thigh'+id);
    g.rod(iron,[0,.028,0],[0,-.371,0],.144,.111);
    part('shin'+id);
    g.loft(iron,[[-.39,.113,.096],[-.11,.169,.161],[.041,.135,.147]]);
    g.gem(lava,[0,-.069,-.145],.098,.142,.051);
    part('foot'+id);
    for(let j=-1;j<=1;j++)g.rod(iron,[j*.084,.021,.059],[j*.114,-.096,-.251],.102,.043);
    part('arm'+id);
    g.rod(lava,[0,.011,0],[0,-.32,0],.141,.118);
    g.loft(iron,[[-.158,.191,.204],[-.101,.249,.237],[.082,.215,.194],[.16,.111,.126]]);
    for(let j=-1;j<=1;j++)g.rod(lava,[s*.118,.032,j*.081],[s*.323,.294,j*.185],.085,0);
    part('elbow'+id);
    g.loft(iron,[[-.298,.113,.134],[-.171,.172,.166],[.026,.121,.124]]);
    g.loft(lava,[[-.223,.161,.16],[-.195,.172,.174]]);
    for(const y of [-.255,-.079])g.loft(brass,[[y,.151,.157],[y+.029,.156,.157]],9);
    g.gem(flame,[s*.163,-.141,.01],.033,.083,.052,4);
    if(code==='E000')g.rod(steel,[s*.12,-.24,0],[s*.32,.063,.154],.09,0,6);
    part('hand'+id);
    g.oval(lava,[0,0,0],.13,.133,.119);
    if(code==='H003'&&s>0){
      g.rod(steel,[0,-.32,0],[0,.732,0],.044,.044);
      g.loft(lava,[[.43,.061,.031,-.312],[.573,.114,.321],[.749,.101,.257],[.901,.009,.031,-.284]],6);
    }
    for(let j=-1;j<=1;j++)g.rod(flame,[j*.079,-.058,0],[j*.107,-.22,-.057],.048,0);
  }
  return dressSurface(g.finish());
}

function tower(g:Forge,code:string){
  const ice=code==='ndt2',crypt=code==='unpl';
  const gleam=ice?cyan:crypt?0xd975ff:0x7cffa9,roof=ice?blue:crypt?0x642467:0x0d675e;
  const h=crypt?1.42:1.96,r=crypt?.96:.54;
  g.loft(iron,[[0,r+.18,r+.18],[.137,r+.189,r+.189],[.276,r,r],[.412,r-.041,r-.041]],8);
  g.loft(steel,[[.241,r,r],[.42,r*.79,r*.79],[h-.32,r*.64,r*.64],[h,r*.85,r*.85]],8);
  for(const y of [.223,h-.117])g.loft(gold,[[y,r+.04,r+.04],[y+.065,r+.023,r+.023]],8);
  for(let i=0;i<8;i++){
    const p=(radius:number,y:number):Point=>[radius*Math.sin(i*tau/8),y,radius*Math.cos(i*tau/8)];
    g.rod(iron,p(r+.102,.09),p(r*.821,.623),.086,.054,5);
    if(i%2===0){
      g.rod(brass,p(r*.861,h-.065),p(r*.881,h+.062),.078,.101,6);
      g.rod(silver,p(r*.881,h+.062),p(r*1.034,h+.33),.091,0,5);
    }
    if(i%2){
      g.rod(iron,p(r,.32),p(r*.82,h),.114,.082,5);
      g.rod(ice?silver:iron,p(r*.82,h-.02),p(r*1.21,h+.666),.119,0,5);
    }else{
      g.gem(ink,p(r*.745,h*.566),.152,.357,.152);
      g.gem(gleam,p(r*.83,h*.566),.081,.242,.081);
    }
  }
  if(crypt){
    g.loft(roof,[[h-.043,1.087,1.087],[h+.121,1,1],[h+.856,.412,.412],[h+1.05,.11,.11]],8);
    for(const s of sides)for(const f of sides){
      g.rod(iron,[s*.66,.039,f*.66],[s*.66,1.67,f*.66],.223,.144,6);
      g.rod(roof,[s*.66,1.67,f*.66],[s*.66,2.257,f*.66],.217,0,6);
    }
    g.gem(gleam,[0,h+1.147,0],.163,.251,.163);
  }else{
    g.loft(roof,[[h-.052,.6,.6],[h+.086,.59,.59],[h+.189,.241,.241]],8);
    g.gem(gleam,[0,h+.524,0],.284,.59,.284);
    for(const s of sides)g.gem(ice?silver:gold,[0,h+.487,s*.263],.107,.227,.04,4);
  }
}

/** The four corner turrets surround the original keep footprint. */
function keep(g:Forge){
  g.loft(steel,[[0,1.15,1.05],[1.3,1.05,.94],[1.46,1.2,1.05]],8);
  g.loft(gold,[[1.46,1.21,1.06],[1.58,1.21,1.06]],8);
  g.loft(blue,[[1.58,1.26,1.11],[2.67,.36,.34]],8);
  g.loft(brass,[[1.56,1.3,1.14],[1.64,1.3,1.14]],8);
  g.loft(gold,[[2.57,.48,.43],[2.7,.4,.37]],8);
  for(let i=0;i<8;i++){
    const a=i*tau/8,dx=Math.sin(a),dz=Math.cos(a);
    g.rod(0x4275bb,[1.27*dx,1.61,1.12*dz],[.36*dx,2.68,.34*dz],.045,.027,5);
    g.gem(ink,[dx,1.04,dz*.95],.12,.29,.12);
    g.gem(light,[dx*1.08,1.04,dz*1.03],.069,.205,.069);
  }
  g.gem(cyan,[0,2.89,0],.27,.55,.27);
  for(const s of sides)for(const t of sides){
    const x=s*1.46,z=t*1.13;
    g.rod(steel,[x,0,z],[x,1.57,z],.53,.44,8);
    g.rod(iron,[x,0,z],[x,.25,z],.61,.57,8);
    g.rod(brass,[x,.24,z],[x,.31,z],.56,.56,8);
    g.rod(silver,[x,1.33,z],[x,1.51,z],.47,.56,8);
    for(let i=0;i<8;i++){
      const a=i*tau/8,dx=Math.sin(a),dz=Math.cos(a);
      if(i%2===0){
        g.gem(ink,[x+dx*.47,.97,z+dz*.47],.12,.32,.12);
        g.gem(light,[x+dx*.53,.97,z+dz*.53],.075,.234,.075);
      }else g.rod(iron,[x+dx*.514,.31,z+dz*.514],[x+dx*.456,1.36,z+dz*.456],.054,.044,5);
    }
    g.rod(gold,[x,1.53,z],[x,1.7,z],.58,.58,8);
    g.rod(blue,[x,1.7,z],[x,2.77,z],.62,.04,8);
    for(let i=0;i<8;i++){
      const a=i*tau/8,dx=Math.sin(a),dz=Math.cos(a);
      g.rod(steel,[x+dx*.584,1.635,z+dz*.584],[x+dx*.591,1.832,z+dz*.591],.124,.111,4);
      g.rod(gold,[x+dx*.591,1.823,z+dz*.591],[x+dx*.591,1.857,z+dz*.591],.117,.117,4);
    }
    for(let i=0;i<4;i++){
      const y=1.78+i*.207,r=.607-i*.113;
      g.rod(0x294774,[x,y,z],[x,y+.042,z],r,r-.024,8);
    }
    g.gem(gold,[x,2.8,z],.08,.21,.08);
  }
  for(const s of sides){
    // Arched gate and portcullis on the northern and southern walls.
    g.loft(iron,[[0,.62,.21,s*.96],[.89,.62,.21,s*.96],[1.29,.14,.21,s*.96]],8);
    for(let i=-2;i<=2;i++){
      const x=i*.143;
      g.rod(brass,[x,0,s*1.17],[x,1.07-.68*Math.abs(x),s*1.17],.022,.024,5);
    }
    for(const d of sides){
      g.rod(silver,[d*.46,0,s*1.14],[d*.46,.86,s*1.14],.1,.094,6);
      g.rod(gold,[d*.46,.86,s*1.14],[0,1.24,s*1.14],.094,.075,6);
    }
    g.gem(cyan,[0,1.24,s*1.19],.128,.17,.098);
  }
}

function spirit(g:Forge){
  g.loft(blue,[[0,.319,.33],[.227,.108,.142,.122],[.631,.181,.198,-.056],
    [1.08,.399,.286],[1.22,.314,.26],[1.413,.188,.128,-.072],[1.64,.027,.061,.101]]);
  for(const s of sides){
    g.rod(cyan,[s*.331,1.12,0],[s*.529,.793,-.081],.167,.084);
    g.rod(blue,[s*.529,.793,-.081],[s*.417,.961,-.419],.096,.161);
    g.gem(cyan,[s*.417,.961,-.433],.146,.241,.175);
    g.gem(0xffffff,[s*.079,1.324,-.216],.051,.044,.022);
    g.rod(silver,[s*.347,1.105,-.043],[s*.613,1.42,.135],.117,0);
    for(let j=0;j<12;j++){
      const p=(a:number):Point=>[s*.245*Math.cos(a*.55),.13+a*.071,s*.245*Math.sin(a*.55)];
      g.rod(cyan,p(j),p(j+1),.02+j*.002);
    }
  }
}

// Gaps keep the portal legible as a floating seal, clear of the walking plane.
function portalFrame(g:Forge){
  const point=(a:number,r:number,z=0):Point=>[r*Math.sin(a),r*Math.cos(a),z];
  for(let j=-7;j<=7;j++){
    const a=j*tau/20,b=a-.139,c=a+.139;
    g.rod(iron,point(b,2.045),point(c,2.045),.126,.126,6);
    for(const s of sides){
      g.rod(gold,point(b,2.109,s*.089),point(c,2.109,s*.089),.024,.024,5);
      g.rod(silver,point(b,1.987,s*.089),point(c,1.987,s*.089),.018,.018,5);
    }
    if(j%2===0){
      const tip=j===0?2.716:2.391;
      g.rod(gold,point(a,2.035),point(a,tip),.147,.003,5);
      g.gem(cyan,point(a,2.055),.091,.134,.169,4);
    }
  }
}

export function monument(code:string){
  const g=new Forge();
  g.joint('base',-1,[0,0,0]);
  if(code==='portal')portalFrame(g);
  else if(code==='hcas')keep(g);
  else if(code==='I00A'){
    g.gem(gold,[0,0,0],.333,.515,.137,4);
    for(const s of sides){
      g.gem(0x126642,[0,0,s*.081],.226,.352,.097,4);
      g.rod(0xadff9b,[0,-.188,s*.178],[0,.188,s*.178],.035);
      g.rod(0xadff9b,[-.129,0,s*.178],[.129,0,s*.178],.035);
    }
  }else if(code.startsWith('hw'))spirit(g);
  else tower(g,code);
  const mesh=g.finish();
  mesh.deleteAttribute('skinWeight');
  mesh.deleteAttribute('skinIndex');
  return dressSurface(mesh);
}
