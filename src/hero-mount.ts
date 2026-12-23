import type {Forge,Point} from './actor-forge.js';

const ink=0x182139,leather=0x583528,gold=0xe9b654,blue=0x263b82,purple=0x453072;
const grey=0x958e8b,mane=0xe0d2bc,white=0xe7f1f7,stripe=0x374361;
const silver=0xbbdaf4,teal=0x167a91,glint=0x55f8ff;
const sides=[-1,1];

/** Model-space coordinates, with the rider seated at y=1. Bake into the
 * rider's mesh so the two share one depth pass, material and skeleton. */
export function mount(g:Forge,id:string,hips:number,pivot:(name:string,parent:number,point:Point)=>number){
  if(id==='H007')return hind(g,hips,pivot);
  const panther=id==='H000',tiger=panther||id==='Emoo';
  const coat=panther?0x28273c:tiger?white:grey,trim=tiger?silver:gold,cloth=tiger?teal:purple;
  g.part(hips);
  g.loft(coat,[[.42,.15,.44,.045],[.53,.277,.67],[.744,.32,.775],[.93,.259,.672],[.976,.14,.473]],12);
  // Saddle blanket, high cantle and drop panels behind the rider's boots.
  g.loft(ink,[[.849,.313,.394,-.062],[.964,.283,.351,-.064],[1,.213,.268,-.036]]);
  g.rod(leather,[-.214,.998,-.276],[.214,.998,-.276],.05);
  for(let i=0;i<3;i++){
    const y=.851+i*.047,r=.341-.011*i;
    g.loft(i===1?trim:leather,[[y,r,.391,-.093],[y+.042,r-.008,.385,-.093]],16);
  }
  for(const s of sides){
    g.part(hips);
    g.rod(leather,[s*.281,.969,.095],[s*.436,.476,.134],.027);
    g.rod(trim,[s*.436,.476,.134],[s*.342,.476,.134],.025);
    if(tiger){
      // Bit, cheek strap and the slack rein return to the saddle bow.
      g.rod(leather,[s*.279,1.119,.924],[s*.23,.865,1.11],.019);
      g.oval(trim,[s*.231,.864,1.11],.033,.041,.035);
      g.rod(leather,[s*.231,.864,1.11],[s*.346,.789,.693],.017);
      g.rod(leather,[s*.346,.789,.693],[s*.194,.981,.218],.018);
    }
    if(panther){
      // Crescent cantle and silver-edged flanks wrap the haunches.
      const arc=(u:number,v:number):Point=>{
        const a=u*2.72-1.38,r=.278+.092*v;
        return [s*(.21+r*Math.cos(a)),.945+r*Math.sin(a),-.395-.113*Math.cos(a)];
      };
      for(const d of sides)g.panel(d===1?teal:ink,18,3,(u,v)=>{
        const p=arc(u,v);p[2]+=.019*d;return p;
      },s===d);
      for(const u of [.08,.5,.92]){
        const p=arc(u,.46);
        g.rod(leather,[s*.24,.905,-.226],p,.041);
        g.oval(glint,p,.044,.049,.043);
      }
      for(let k=0;k<14;k++)g.rod(silver,arc(k/14,1),arc((k+1)/14,1),.026,.026,6);
    }else if(tiger){
      for(let k=0;k<3;k++){
        const p:Point=[s*(.244+k*.046),.976,-.391];
        g.rod(teal,p,[s*(.411+.076*k),.55+.075*k,-.756],.089,.008);
        g.rod(silver,p,[s*(.431+.076*k),.569+.075*k,-.784],.028,.006);
      }
    }
    const tip:Point=[s*.317,.463,-.319];
    g.loft(cloth,[[tip[1],.022,.018,tip[2],tip[0]],[.719,.055,.253,-.315,s*.315],
      [.891,.046,.27,-.298,s*.304],[.998,.04,.133,-.282,s*.165]],8);
    for(const d of sides)
      g.rod(trim,tip,[s*.323,.783,-.315+d*.245],.021,.014,5);
    g.gem(trim,[s*.368,.721,-.319],.022,.122,.084,4);
    g.gem(glint,[s*.385,.721,-.319],.014,.067,.045,4);

    for(const end of sides){
      const front=end>0;
      const z=front?.484:-.486,x=s*.201;
      const footZ=z+s*end*.06+(front?.034:-.041);
      const knee:Point=[x,.403,z+(front?-.041:.121)];
      const ankle:Point=[x,.219,footZ+(front?0:-.072)];
      const pivotLeg=pivot('mount'+s+end,hips,[x,.739,z]);
      g.loft(coat,[[knee[1],.092,.102,knee[2],x],[.592,.158,.201,z+.014,x],
        [.81,.15,.206,z,x],[.961,.066,.098,z-.035,x*.92]],8);
      g.oval(coat,[x,.738,z],.171,front?.217:.231,.226,10);
      if(tiger&&!panther)for(let j=0;j<3;j++)
        g.rod(stripe,[x+s*.095,.899-.086*j,z-.174],[x+s*.18,.83-.09*j,z+.062],.041,.01);
      pivot('hock'+s+end,pivotLeg,knee);
      g.oval(coat,knee,.095,.112,.103);
      g.rod(coat,knee,ankle,tiger?.111:.084,tiger?.084:.059);
      g.rod(coat,ankle,[x,.074,footZ],tiger?.091:.056,tiger?.103:.066);
      if(tiger){
        g.oval(coat,[x,.073,footZ+.038],.124,.073,.153);
        for(let toe=-1;toe<=1;toe++)g.oval(panther?0x746e80:0xb9d0e5,[x+.063*toe,.046,footZ+.153],.044,.045,.056,5);
        g.rod(teal,[x,.285,ankle[2]],[x,.393,knee[2]],.111,.132);
        g.gem(silver,[x,.36,knee[2]+.109],.065,.106,.034,4);
      }else{
        g.loft(ink,[[0,.096,.12,footZ+.028,x],[.038,.096,.12,footZ+.028,x],[.113,.066,.071,footZ,x]],8);
        g.loft(mane,[[.086,.092,.092,footZ,x],[.158,.061,.059,(footZ+ankle[2])/2,x]],8);
        g.rod(blue,ankle,knee,.069,.104);
        g.rod(gold,knee,[x,.374,knee[2]],.11,.108);
      }
    }
  }
  g.part(hips);
  if(tiger)frostsaber(g,coat,panther);
  else warhorse(g);
  pivot('tail',hips,[0,.884,-.628]);
  if(tiger){
    // Alternating rings lead to the upturned black tuft.
    const curve:Point[]=[[0,.867,-.626],[.024,.79,-.798],[.097,.689,-.919],
      [.196,.655,-1.015],[.306,.683,-1.09],[.391,.762,-1.11],[.43,.875,-1.09],[.411,.993,-1.029]];
    for(let i=1;i<curve.length;i++)
      g.rod(i%2?stripe:coat,curve[i-1]!,curve[i]!,.078-i*.004,.073-i*.004);
    g.oval(ink,[.421,.99,-1.045],.061,.094,.055);
  }else{
    for(let i=-1;i<=1;i++){
      const x=i*.07;
      g.loft(i===0?mane:0xb5a18c,[[.203+.064*i,.01,.008,-1.159,x+.134],[.366,.063,.106,-1.02,x+.08],
        [.66,.08,.087,-.91,x-.017],[.822,.075,.071,-.799,x],[.923,.061,.079,-.647,x*.48]],7);
    }
  }
  g.part(hips);
}

function warhorse(g:Forge){
  // Arched neck with a light mane, long tapering face and dark muzzle.
  g.loft(grey,[[.597,.245,.281,.437],[.888,.236,.256,.524],[1.17,.168,.204,.671],
    [1.371,.14,.145,.801],[1.445,.075,.088,.82]]);
  g.loft(grey,[[.985,.102,.097,1.109],[1.145,.109,.157,1.007],[1.305,.17,.217,.928],
    [1.407,.138,.159,.851],[1.458,.076,.084,.827]]);
  g.oval(0x4f4653,[0,1.001,1.119],.128,.09,.111);
  g.loft(blue,[[1.132,.042,.036,1.16],[1.32,.176,.086,1.063],[1.462,.09,.097,.892]],6);
  g.gem(gold,[0,1.323,1.133],.07,.103,.034,4);
  g.gem(glint,[0,1.322,1.162],.042,.072,.017,4);
  for(const s of sides){
    g.rod(grey,[s*.09,1.375,.845],[s*.143,1.577,.817],.068,0);
    g.oval(ink,[s*.155,1.263,1.022],.029,.038,.047,6);
    g.oval(glint,[s*.175,1.27,1.039],.013,.019,.022,5);
    g.oval(ink,[s*.073,1.035,1.201],.032,.023,.018,5);
    for(let i=0;i<5;i++){
      const y=1.419-i*.095,z=.773-i*.091;
      for(let j=0;j<3;j++){
        const bend:Point=[s*(.152+.019*i),y-.15,z-.114+j*.041];
        g.rod(j===1?0xbcae9b:mane,[s*.043,y,z+j*.027],bend,.072,.063);
        g.rod(j===1?0xbcae9b:mane,bend,[s*(.178+i*.021),y-.364+.023*j,z-.193+j*.058],.064,.002);
      }
    }
    // Gold browband, bit, reins and split breastplate.
    g.rod(gold,[0,1.171,1.19],[s*.181,1.312,1.043],.018);
    g.rod(leather,[s*.142,1.076,1.107],[s*.174,1.371,.874],.025);
    g.oval(gold,[s*.144,1.08,1.11],.028,.047,.046,6);
    g.rod(leather,[s*.148,1.08,1.108],[s*.3,.966,.671],.017);
    g.rod(leather,[s*.3,.966,.671],[s*.202,1.04,.265],.017);
    g.rod(blue,[s*.263,.909,.469],[0,.676,.796],.096,.072);
    g.rod(gold,[s*.289,.891,.562],[0,.668,.872],.022);
  }
  g.rod(leather,[-.202,1.04,.265],[.202,1.04,.265],.024);
  g.rod(gold,[0,.956,.255],[0,1.045,.265],.046,.031);
  g.gem(blue,[0,.649,.81],.159,.305,.073,6);
  g.gem(gold,[0,.681,.882],.079,.147,.036,4);
  g.gem(glint,[0,.701,.909],.049,.091,.024,4);
}

function frostsaber(g:Forge,coat:number,panther:boolean){
  g.rod(coat,[0,.792,.49],[0,1.012,.815],.311,.244,10);
  g.oval(coat,[0,.966,.934],.306,.267,.235,10);
  g.oval(ink,[0,.818,1.102],.157,.102,.107);
  g.oval(coat,[0,.763,1.105],.128,.047,.104);
  for(const s of sides){
    // White cheek tufts, dark eye markings and paired upper canines.
    g.oval(stripe,[s*.208,1.162,.857],.093,.102,.066);
    g.oval(0xb97888,[s*.218,1.177,.898],.064,.066,.034);
    g.rod(coat,[s*.177,.992,.957],[s*.334,.741,.879],.154,0,7);
    g.rod(stripe,[s*.271,1.064,.998],[s*.182,.905,1.123],.053,0);
    g.rod(stripe,[s*.282,.956,.984],[s*.226,.82,1.071],.042,0);
    g.rod(stripe,[s*.062,.989,1.158],[s*.204,1.069,1.094],.052,.019);
    g.oval(panther?0xfff7a2:glint,[s*.115,1.004,1.151],.046,.021,.021,6);
    g.oval(coat,[s*.089,.894,1.14],.106,.082,.091);
    g.rod(0xffefc8,[s*.132,.876,1.17],[s*.146,.696,1.189],.048,.024);
    g.rod(0xffefc8,[s*.146,.696,1.189],[s*.127,.617,1.227],.025,0);
    // Let the markings follow the neck from the spine down to the shoulder.
    if(!panther)for(const t of [.08,.38,.68]){
      const r=.311-.067*t,y=.792+.22*t,z=.49+.325*t;
      const band=(angle:number):Point=>[s*r*Math.sin(angle),y+.828*r*Math.cos(angle),z-.56*r*Math.cos(angle)];
      g.rod(stripe,band(.07),band(.62),.015,.037,5);
      g.rod(stripe,band(.62),band(1.2),.037,.032,5);
      g.rod(stripe,band(1.2),band(1.85),.032,0,5);
    }
    g.rod(silver,[s*.229,1.134,.953],[0,1.064,1.124],.038,.026);
    g.rod(teal,[s*.279,.943,.45],[0,.668,.789],.101,.071);
    g.rod(silver,[s*.326,.959,.512],[0,.691,.854],.028);
  }
  g.gem(0x35253a,[0,.927,1.227],.066,.047,.027,5);
  g.gem(teal,[0,1.162,1.076],.104,.152,.077,4);
  g.gem(glint,[0,1.145,1.142],.047,.077,.031,4);
  g.gem(silver,[0,.661,.816],.122,.157,.066,4);
  g.gem(glint,[0,.673,.865],.058,.091,.033,4);
}

// Dryad's upper body joins the forequarters directly.
function hind(g:Forge,hips:number,pivot:(name:string,parent:number,point:Point)=>number){
  const hide=0x867687;
  g.part(hips);
  g.loft(hide,[[.492,.142,.476,-.31],[.649,.267,.604,-.31],[.839,.305,.639,-.32],
    [1.024,.231,.485,-.26],[1.107,.18,.202,-.061]]);
  for(const s of sides){
    g.oval(hide,[s*.129,.947,-.151],.147,.208,.283,10);
    for(let i=0;i<5;i++){
      const z=-.131-i*.154,y=.965-.029*i;
      const mid:Point=[s*.354,y+.079,z-.088];
      const tip:Point=[s*(.439-.028*i),y+.145+.048*Math.sin(i*2),z-.286];
      g.rod(i%2?0x176e66:0x729841,[s*.193,y,z],mid,.056,.082);
      g.rod(i%2?0x176e66:0x729841,mid,tip,.082,0);
      g.rod(0xcee4ad,[s*.292,y+.091,z-.063],tip,.019,.002);
    }
    g.rod(0x176e66,[s*.263,.94,-.27],[0,.684,.282],.074,.051);
    g.rod(0xcee4ad,[s*.268,.973,-.255],[0,.719,.299],.02);
    for(let j=0;j<4;j++)
      g.gem(0xcebac0,[s*(.305-.008*j),.852+.041*(j%2),-.252-.122*j],.023,.034,.051);
  }
  g.gem(0xcee4ad,[0,.748,.305],.104,.155,.042,4);
  g.gem(0x26fcca,[0,.76,.341],.068,.107,.031,4);
  for(const s of sides)for(const end of sides){
    const x=s*.17,z=end>0?.04:-.699;
    const knee:Point=[s*.184,.467,z+end*.096];
    const ankle:Point=[s*.192,.116,z+end*.038];
    const pivotLeg=pivot('mount'+s+end,hips,[x,.777,z]);
    g.rod(hide,[x,.825,z],knee,.152,.067);
    pivot('hock'+s+end,pivotLeg,knee);
    g.oval(hide,knee,.093,.087,.107);
    g.oval(hide,ankle,.068,.079,.081);
    g.rod(0x24bba0,knee,ankle,.081,.048);
    g.rod(0xcee4ad,knee,[s*.186,.414,z+end*.086],.093,.088);
    g.rod(0xcee4ad,[s*.192,.163,z+end*.046],ankle,.069,.073);
    g.rod(ink,ankle,[ankle[0],.044,ankle[2]+.035],.061,.087);
    g.oval(0x43384b,[ankle[0],.051,ankle[2]+.061],.088,.05,.093);
  }
  pivot('tail',hips,[0,.931,-.819]);
  g.rod(0xb7a5bd,[0,.951,-.839],[0,.749,-1.034],.104,.041);
  g.part(hips);
}
