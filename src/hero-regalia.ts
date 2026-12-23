import type {Forge,Point} from './actor-forge.js';

const sides=[-1,1],bone=0xf4e4bf,iron=0x252339,steel=0xc5d6e3;

// Distinct outlines that stay readable at draft scale.
export function focus(g:Forge,id:string,coat:number,trim:number,light:number){
  if(id==='Hjai'){
    // Six ice needles around an open silver halo.
    const polar=(i:number,r:number):Point=>[Math.sin(i*Math.PI/6)*r,.863+Math.cos(i*Math.PI/6)*r,0];
    for(let i=0;i<12;i++){
      g.rod(steel,polar(i,.193),polar(i+1,.193),.022,.022,5);
      if(i%2===0)g.rod(light,polar(i,.154),polar(i,.32),.063,0,5);
    }
    g.gem(light,[0,.863,0],.11,.159,.082);
    g.gem(steel,[0,.875,.064],.054,.103,.042);
  }else if(id==='Hblm'||id==='Nklj'){
    g.rod(trim,[0,.543,0],[0,.703,0],.038,.141);
    for(let j=-2;j<=2;j++){
      const p:Point=[j*.084,.81-Math.abs(j)*.035,0];
      g.rod(trim,[0,.612,0],p,.039,.065);
      g.rod(j%2?light:coat,p,[j*.11+.062,1.17-Math.abs(j)*.115,-.08],.076,0);
    }
    g.gem(light,[0,.839,.107],.135,.196,.091);
    g.gem(bone,[0,.847,.179],.051,.096,.034);
  }else if(id==='Oshd'||id==='Ulic'){
    g.loft(bone,[[.659,.061,.069],[.789,.151,.143],[.953,.18,.134],[1.048,.073,.075]],8);
    for(const s of sides){
      g.rod(trim,[s*.128,.901,0],[s*.253,.967,0],.085,.057);
      g.rod(bone,[s*.253,.967,0],[s*.289,1.164,-.059],.058,0);
      g.gem(iron,[s*.071,.849,.12],.076,.065,.054);
      g.gem(light,[s*.071,.842,.161],.042,.032,.021);
      g.rod(bone,[s*.112,.775,.082],[s*.075,.601,.144],.037,0);
      if(id==='Oshd')g.rod(coat,[s*.243,.949,0],[s*.274,.531,.02],.058,.019);
    }
    g.gem(trim,[0,.992,.102],.082,.117,.046);
    g.gem(light,[0,.998,.139],.043,.067,.034);
  }else{
    for(const s of sides){
      g.rod(trim,[0,.566,0],[s*.207,.827,0],.061,.038);
      g.rod(trim,[s*.207,.827,0],[s*.117,1.089,0],.044,0);
    }
    g.gem(coat,[0,.858,0],.152,.257,.146);
    g.gem(light,[0,.88,.066],.131,.199,.125);
    g.gem(bone,[0,.914,.156],.057,.124,.053);
  }
}

/** Distinguishing details in the supplied full-body references. The head
 * pivot takes local coordinates. Torso and mantle pieces use model space. */
export function insignia(g:Forge,id:string,body:number,head:number,cloth:number,trim:number,hair:number){
  g.part(head);
  if(id==='Hvwd'||id==='H009'){
    for(const s of sides){
      g.rod(trim,[0,.17,.348],[s*.294,.109,.201],.019);
      g.rod(trim,[s*.294,.109,.201],[s*.349,-.303,.116],.023,.035);
    }
    g.rod(iron,[.087,.244,.123],[.32,.538,-.197],.025);
    for(let i=0;i<4;i++)g.rod(steel,[.21+i*.038,.402+i*.043,-.088-i*.036],
      [.403+i*.022,.468+i*.063,-.16-i*.047],.064,.008,5);
  }
  if(id==='Nklj'){
    for(let i=-2;i<=2;i++){
      g.rod(hair,[i*.081,.179,-.02],[i*.106,.548-Math.abs(i)*.056,-.141],.087,0);
      g.rod(0x722615,[i*.069,-.161,.202],[i*.039,-.363,.291],.072,0);
    }
  }
  if(id==='Hpal'||id==='Hamg'){
    for(let i=-2;i<=2;i++)g.rod(hair,[i*.099,.14,-.173],[i*.139,-.328,-.244],.134,.054);
    g.loft(id==='Hpal'?0xb59774:hair,[[-.482,.042,.058,.27],[-.349,.165,.108,.296],[-.162,.144,.104,.227]]);
  }
  if(id==='Edem'||id==='Emoo'||id==='Obla'||id==='Npbm'||id==='Ewar'){
    const color=id==='Npbm'?iron:hair;
    g.oval(color,[0,.322,-.137],.148,.154,.139);
    g.rod(trim,[0,.334,-.162],[0,.396,-.193],.124,.116);
    if(id!=='Npbm'){
      g.rod(color,[0,.39,-.18],[.09,.507,-.424],.107,.15);
      g.rod(color,[.083,.509,-.421],[.211,.062,-.538],.146,.057);
    }
  }
  if(id==='Edem'){
    g.loft(iron,[[-.061,.304,.328,.009],[.059,.317,.332,.011]],12);
    for(const s of sides)g.rod(iron,[0,0,-.217],[s*.31,-.336,-.542],.071,.025);
  }
  if(id==='Hjai'){
    for(const s of sides){
      g.rod(trim,[0,.364,.153],[s*.264,.182,.234],.029);
      g.rod(trim,[s*.264,.182,.234],[s*.348,-.341,.168],.03);
      g.rod(hair,[s*.241,.184,.243],[s*.249,-.491,.319],.056,.019);
    }
  }
  if(id==='Hmkg'){
    g.loft(iron,[[.081,.303,.306],[.166,.342,.33],[.33,.207,.185]],10);
    g.gem(trim,[0,.202,.306],.085,.157,.053,4);
    g.loft(hair,[[-.888,.037,.044,.292],[-.63,.174,.147,.309],[-.32,.259,.135,.275],[-.153,.188,.092,.252]]);
    g.rod(trim,[0,-.698,.294],[0,-.62,.294],.146,.169);
  }
  if(id==='Hblm'){
    for(const s of sides){
      g.loft(cloth,[[.119,.066,.051,0,s*.18],[.346,.137,.064,0,s*.31],[.607,.006,.01,0,s*.481]],6);
      g.rod(trim,[s*.213,.141,.097],[s*.481,.609,0],.032,.006);
      g.rod(trim,[s*.116,.274,.231],[s*.178,.561,.109],.054,0);
    }
  }
  if(id==='Otch'){
    for(let i=-2;i<=2;i++)g.rod(hair,[i*.091,.199,-.175],[i*.119,-.468,-.307],.115,.05);
    g.rod(trim,[-.082,-.222,.42],[.082,-.222,.42],.024);
  }
  g.part(body);
  if(id==='Obla'){
    // Narrow silk back banner with a bound crosspiece.
    g.rod(iron,[.07,.75,-.224],[.425,2.4,-.565],.033);
    g.rod(trim,[.377,2.292,-.52],[.972,2.281,-.536],.034);
    g.loft(cloth,[[1.36,.021,.013,-.42,.651],[1.606,.254,.026,-.479,.532],[2.255,.244,.027,-.543,.659]],6);
    for(const s of sides){
      g.rod(trim,[.66+.237*s,2.267,-.542],[.529+.246*s,1.605,-.48],.018);
      g.rod(trim,[.648,2.177,-.575],[.612+s*.149,1.947,-.553],.021);
      g.rod(trim,[.612+s*.149,1.947,-.553],[.571,1.733,-.528],.021);
    }
  }else if(id==='Npbm'){
    g.oval(bone,[0,.974,.118],.434,.337,.307);
    g.rod(iron,[-.406,1.284,.212],[.3,.74,.337],.105,.085);
    g.loft(0x3b7568,[[.539,.201,.202,-.365],[.653,.263,.246,-.37],
      [.973,.263,.25,-.37],[1.099,.176,.176,-.37],[1.199,.106,.097,-.37]]);
    for(const y of [.642,.952])g.rod(trim,[0,y,-.37],[0,y+.073,-.37],.278,.273,10);
  }else if(id==='Nplh'){
    g.oval(0x574360,[0,.726,-.433],.47,.435,.709,10);
    g.oval(0xb28e74,[0,.914,.142],.399,.312,.245);
    g.rod(0x754d7a,[0,.791,-.924],[.176,.45,-1.386],.132,.057);
    g.rod(0x754d7a,[.176,.45,-1.386],[.441,.681,-1.539],.077,0);
  }
  for(const s of sides){
    g.part(body);
    if(id==='Hvwd'||id==='H009'){
      // Fletching and a shoulder quiver on the side opposite the bow.
      if(s===1){
        g.rod(0x57302b,[.06,.714,-.429],[.351,1.371,-.31],.09,.131);
        g.rod(trim,[.323,1.304,-.322],[.364,1.389,-.305],.145,.145);
        for(let i=0;i<3;i++){
          const tip:Point=[.425+.077*i,1.642-.067*i,-.29-i*.045];
          g.rod(iron,[.34,1.292,-.31],tip,.017);
          g.gem(steel,tip,.039,.085,.029);
        }
      }
    }else if(id==='Hpal'){
      g.loft(trim,[[1.251,.184,.219,0,s*.359],[1.426,.224,.246,0,s*.453],
        [1.569,.071,.064,0,s*.592]],7);
      g.rod(0x88b4d9,[s*.239,1.315,-.042],[s*.569,1.527,-.046],.143,.103);
    }else if(id==='Otch'){
      const p:Point=[s*.608,1.982,-.461];
      g.rod(0x795039,[-s*.31,.722,-.229],p,.128,.177,9);
      for(const t of [.77,.92])g.rod(cloth,[s*(t-.39),.726+1.26*t,-.446],[s*(t-.335),.793+1.26*t,-.451],.186,.191);
      g.gem(trim,p,.182,.192,.18,6);
      g.rod(bone,[s*.502,1.846,-.45],[s*.836,1.99,-.45],.134,0);
    }else if(id==='Oshd'){
      g.rod(0x553527,[0,.891,-.183],[s*.57,1.94,-.358],.043);
      for(const y of [1.55,1.699,1.814])g.rod(0x229697,[s*(y-.88)*.54,y,-.307],[s*(y-.814)*.54,y+.069,-.313],.058);
      g.gem(bone,[s*.57,1.938,-.357],.089,.161,.082);
      g.rod(bone,[s*.168,1.386,.31],[s*.289,1.551,.489],.057,0);
    }else if(id==='Edem'){
      for(const front of sides){
        const z=front*.234;
        g.rod(0x12885c,[s*.058,1.247,z],[s*.287,1.139,z*.839],.032,.043);
        g.rod(0x12885c,[s*.287,1.139,z*.839],[s*.1,.958,z],.038,.018);
      }
    }else if(id==='Nbst'){
      g.rod(bone,[s*.436,1.31,0],[s*.583,1.599,-.044],.112,.064);
      g.rod(bone,[s*.583,1.599,-.044],[s*.521,1.739,-.088],.069,0);
      for(const side of sides){
        const x=s*.12,z=side*.262;
        g.oval(bone,[x,1.209,z],.087,.097,.057);
        for(const d of sides)g.gem(iron,[x+d*.034,1.22,z+side*.048],.022,.029,.015);
      }
    }else if(id==='Harf'){
      for(let i=0;i<3;i++){
        const x=s*(.288+.092*i);
        g.rod(trim,[x,1.29,.214],[x,1.349,-.208],.119,.11,9);
        g.rod(0x394153,[x,1.309,.213],[x,1.358,-.211],.109,.106,9);
      }
    }else if(id==='Nplh'){
      g.part(g.pivots.findIndex(p=>p.name==='thigh'+s));
      const ankle:Point=[s*.353,.205,-.77];
      g.rod(0x784980,[s*.271,.708,-.736],ankle,.225,.145);
      g.rod(iron,ankle,[s*.353,.061,-.705],.147,.163);
      for(let i=-1;i<=1;i++)g.rod(bone,[s*.353+i*.083,.094,-.627],[s*.353+i*.098,.022,-.447],.058,0);
    }
    g.part(g.pivots.findIndex(p=>p.name==='mantle'+s));
    if(id==='Hpal'){
      g.rod(trim,[s*.05,1.146,-.366],[s*.346,.894,-.485],.041,.058);
      g.rod(trim,[s*.08,1.106,-.382],[s*.052,.51,-.612],.042,.022);
      g.gem(steel,[s*.198,.251,-.661],.072,.122,.022,4);
    }else if(id==='Hamg'||id==='Emoo'||id==='H000'){
      g.rod(trim,[s*.045,1.124,-.359],[s*.351,.909,-.469],.024,.014);
      g.rod(trim,[s*.344,.92,-.48],[s*.192,.626,-.543],.019,.031);
      g.rod(trim,[s*.192,.626,-.543],[s*.048,.809,-.512],.032,.014);
      g.gem(0x5bdbfd,[s*.127,.876,-.506],.039,.089,.021,4);
    }else if(id==='Ewar'){
      let prev:Point=[s*.247,1.145,-.227];
      for(let i=0;i<=9;i++){
        const angle=-1.26+i*.273;
        const next:Point=[s*(.168+.527*Math.cos(angle)),1.641+.631*Math.sin(angle),-.372];
        g.rod(trim,prev,next,.057,.042);
        g.rod(steel,next,[next[0]-s*.152,next[1]-.07,next[2]],.063,0);
        prev=next;
      }
      for(let i=0;i<4;i++)g.rod(steel,[s*.339,.982-i*.185,-.409],[s*(.601+i*.042),.633-i*.185,-.612],.099,0);
    }else if(id==='Udre'||id==='Nplh'){
      const tip:Point=[s*1.254,1.829,-.482];
      g.rod(iron,[s*.661,1.57,-.41],tip,.109,.064);
      g.rod(bone,tip,[s*1.316,2.015,-.463],.067,0);
      g.rod(iron,tip,[s*1.46,.936,-.524],.075,.01);
      g.loft(cloth,[[.907,.015,.01,-.529,s*1.41],[1.366,.266,.042,-.502,s*1.114],[1.816,.051,.011,-.479,s*1.218]],6);
    }else if(id==='Ulic'){
      for(let j=0;j<2;j++){
        const x=s*(.4+j*.3);
        g.loft(0x126d76,[[.073,.106,.075,-.18,x],[.262,.123,.072,-.13,x*.747],[.89,.066,.049,0,s*.189]],6);
        g.gem(0x06ebbb,[x,.129,-.258],.079,.079,.052,4);
      }
      for(let i=0;i<14;i++){
        const a=Math.PI*2*i/14;
        g.rod(steel,[s*(.41+.307*Math.cos(a)),1.413+.368*Math.sin(a),-.246],
          [s*(.41+.307*Math.cos(a+.43)),1.413+.368*Math.sin(a+.43),-.246],.024,.019,5);
      }
    }
  }
}

/** Six-legged Crypt Lord. The front claws use the actor's attack joints,
 * the walking pairs use its alternating stride. */
export function carapace(g:Forge,hips:number,body:number,pivot:(name:string,parent:number,at:Point)=>number){
  const blue=0x363165,green=0x0e9082,gold=0xd4a45e,violet=0x674485;
  g.part(body);
  g.oval(blue,[0,.757,-.11],.573,.47,.891,12);
  g.loft(green,[[.705,.562,.79,-.19],[1.08,.676,.748,-.21],[1.483,.426,.477,-.296],[1.612,.109,.157,-.26]],12);
  for(const s of sides){
    pivot('mantle'+s,body,[s*.107,1.134,-.239]);
    g.loft(0x147e9a,[[.894,.218,.631,-.292,s*.36],[1.214,.291,.663,-.228,s*.319],
      [1.474,.17,.385,-.274,s*.263],[1.611,.036,.07,-.278,s*.094]],9);
    // A raised rim along each moving elytron, with a row of obsidian spurs.
    g.rod(gold,[s*.093,1.612,-.24],[s*.239,1.438,.186],.035,.047);
    g.rod(gold,[s*.239,1.438,.186],[s*.52,1.211,.289],.047,.031);
    for(let j=0;j<4;j++){
      const z=.14-j*.216,lift=Math.sin(j*Math.PI/3)*.095;
      g.rod(iron,[s*.415,1.282+lift,z],[s*.609,1.532+lift,z-.16],.108,0,6);
      g.gem(gold,[s*.508,1.36+lift,z-.073],.078,.069,.103,5);
      g.gem(0x74ffab,[s*.534,1.39+lift,z-.045],.058,.046,.061,5);
    }
    for(let i=0;i<3;i++){
      const z=.201-i*.393;
      g.rod(gold,[s*.023,1.571,z-.114],[s*.584,1.212,z],.038,.041);
      g.rod(gold,[s*.584,1.212,z],[s*.648,.916,z+.017],.044,.056);
      g.rod(0x57e7d0,[s*.146,1.502,z-.074],[s*.49,1.273,z],.039,0);
    }
    const thigh=pivot('thigh'+s,hips,[s*.37,.728,0]);
    const shin=pivot('shin'+s,thigh,[s*.776,.495,0]);
    pivot('boot'+s,shin,[s*.904,.166,0]);
    for(const end of sides){
      const knee:Point=[s*.801,.725,end*.558-.213],ankle:Point=[s*.995,.243,end*.63-.208];
      g.part(thigh);
      g.rod(violet,[s*.321,.71,end*.38-.164],knee,.165,.134);
      g.gem(gold,knee,.178,.178,.172);
      g.part(shin);
      g.rod(blue,knee,ankle,.164,.12);
      g.rod(green,knee,[s*.913,.432,end*.61-.209],.177,.128,8);
      g.rod(gold,[s*.913,.432,end*.61-.209],[s*.927,.388,end*.61-.209],.146,.138,8);
      g.rod(iron,ankle,[s*.905,0,end*.63-.122],.139,0);
    }
    const arm=pivot('arm'+s,body,[s*.371,.798,.233]);
    g.rod(violet,[s*.371,.798,.233],[s*.741,.638,.735],.169,.167);
    const elbow=pivot('elbow'+s,arm,[s*.741,.638,.735]);
    g.rod(gold,[s*.741,.638,.735],[s*.685,.511,1.003],.201,.149);
    pivot('hand'+s,elbow,[s*.685,.511,1.003]);
    g.rod(blue,[s*.685,.511,1.003],[s*.607,.396,1.357],.186,.096);
    g.loft(green,[[.398,.11,.17,1.19,s*.651],[.532,.201,.241,1.137,s*.682],
      [.656,.137,.158,1.097,s*.706],[.743,.018,.033,1.034,s*.78]],9);
    g.rod(gold,[s*.765,.601,1.172],[s*.621,.456,1.419],.041,.024);
    g.rod(iron,[s*.568,.523,1.186],[s*.404,.608,1.261],.097,0);
    g.rod(gold,[s*.607,.396,1.357],[s*.35,.526,1.437],.102,0);
  }
  pivot('head',body,[0,.841,.583]);
  g.oval(blue,[0,.897,.717],.387,.309,.302);
  g.gem(gold,[0,1.142,.949],.236,.215,.121);
  g.gem(0x74ffab,[0,1.158,1.024],.132,.138,.076);
  g.rod(gold,[0,.904,.91],[0,1.306,1.361],.107,.068);
  g.rod(gold,[0,1.306,1.361],[0,1.668,1.32],.069,0);
  for(const s of sides){
    g.gem(0x74ffab,[s*.192,.917,.967],.094,.044,.06);
    g.rod(green,[0,.981,1.03],[s*.354,1.102,.866],.044,.099);
    g.rod(iron,[s*.202,1.031,1.011],[s*.318,1.347,1.074],.075,0);
    g.rod(bone,[s*.269,.743,.963],[s*.087,.68,1.151],.078,0);
    g.rod(gold,[s*.283,.667,.784],[s*.193,.577,1.254],.096,0);
  }
}
