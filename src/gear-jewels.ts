import * as T from 'three';
import {ParametricGeometry} from 'three/addons/geometries/ParametricGeometry.js';

type Point=[number,number,number];
type Finish=T.MeshStandardMaterial;
const pi=Math.PI;
const alloy=(color:number,metalness=.85,roughness=.29,emissive=0)=>
  new T.MeshStandardMaterial({color,metalness,roughness,emissive,side:T.DoubleSide});

/** Local +Z is the ceremonial face. All relief and edging is geometry. */
export function jewels(code:string):T.Group{
  const root=new T.Group();
  const gold=alloy(0xd7963b),pale=alloy(0xffdf93,.78,.24),steel=alloy(0x92b5d5),
    dark=alloy(0x182337,.63,.4),green=alloy(0x0a6b53,.48,.3),
    jade=alloy(0x2cfac0,.27,.16,0x06864b),ruby=alloy(0xf41f17,.28,.19,0x740603),
    amethyst=alloy(0x985cff,.32,.19,0x411186),blue=alloy(0x35cbff,.36,.19,0x0363a3),
    fire=alloy(0xffad23,.33,.21,0xbf3a02);
  function put(geo:T.BufferGeometry,m:Finish,x=0,y=0,z=0){
    const part=new T.Mesh(geo,m);
    part.position.set(x,y,z);
    root.add(part);
    return part;
  }
  function hoop(m:Finish,x:number,y:number,z:number,r:number,t:number){
    return put(new T.TorusGeometry(r,t,8,40),m,x,y,z);
  }
  function jewel(m:Finish,x:number,y:number,z:number,w:number,h=w,d=w*.76){
    return put(new T.IcosahedronGeometry(1).scale(w,h,d),m,x,y,z);
  }
  function wire(m:Finish,r:number,points:Point[]){
    const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    put(new T.TubeGeometry(path,Math.max(10,points.length*2),r,6),m);
  }
  function plate(m:Finish,z:number,depth:number,points:[number,number][],bevel=.019){
    const outline=new T.Shape(points.map(p=>new T.Vector2(...p)));
    outline.closePath();
    return put(new T.ExtrudeGeometry(outline,{depth,bevelThickness:bevel,bevelSize:bevel,bevelSegments:3}),m,0,0,z-depth/2);
  }
  function setting(x:number,y:number,z:number,r:number,m:Finish){
    jewel(gold,x,y,z,r*1.27,r*1.27,r*.65);
    hoop(pale,x,y,z+r*.32,r*.93,r*.11);
    jewel(m,x,y,z+r*.46,r,r,r*.72);
    for(const s of [-1,1])for(const t of [-1,1])jewel(pale,x+r*.65*s,y+r*.65*t,z+r*.5,r*.14);
  }
  const sides=[-1,1];
  if(code==='I000'){
    // Signet with a flared bezel and recessed stones around its band.
    hoop(gold,0,-.16,0,.595,.114).scale.z=1.65;
    for(const s of sides){
      hoop(pale,0,-.16,.145*s,.597,.041);
      hoop(dark,0,-.16,.188*s,.597,.014);
      for(let i=-6;i<=6;i++){
        const a=i*pi/8;
        jewel(i%2?pale:ruby,.595*Math.sin(a),-.16-.595*Math.cos(a),s*.202,.034);
      }
      wire(pale,.052,[[s*.68,-.031,0],[s*.57,.29,.06],[s*.35,.48,.1],[s*.2,.72,0]]);
      jewel(gold,.3*s,.396,0,.183,.207,.218);
    }
    setting(0,.591,0,.357,ruby);
    root.rotation.z=-.31;
  }else if(code==='I009'){
    // The three lunar bows surround a central violet stone.
    put(new T.CylinderGeometry(.079,.091,1.34,12),gold,0,-.32,0);
    for(const y of [-.96,-.62,-.51,.11,.19]){
      put(new T.CylinderGeometry(.121,.121,.055,16),pale,0,y,0);
    }
    plate(gold,0,.099,[[.04,-.91],[.372,-.91],[.372,-.794],[.246,-.794],[.246,-.732],[.39,-.732],[.39,-.645],[.04,-.645]]);
    hoop(dark,0,.531,0,.285,.078);
    for(let i=0;i<3;i++){
      const a=i*2*pi/3,x=.303*Math.sin(a),y=.531+.303*Math.cos(a);
      hoop(gold,x,y,0,.217,.059);
      hoop(pale,x,y,.044,.199,.019);
      jewel(amethyst,x,y,.03,.105);
    }
    setting(0,.531,.067,.192,amethyst);
    root.rotation.z=-.625;
  }else if(code==='nspi'){
    for(const s of sides){
      for(let i=0;i<17;i++){
        const u=i/16;
        const link=hoop(i%2?gold:pale,s*(.084+.66*Math.sin(u*1.85)),-.215+u*1.15,.055*Math.cos(u*pi),.071,.018);
        link.scale.set(.72,1.23,1);
        link.rotation.set(0,i%2?.94:0,-s*Math.atan(1.06*Math.cos(u*1.85)),'ZYX');
      }
      plate(gold,0,.085,[[0,-.29],[s*.18,-.11],[s*.48,-.014],[s*.328,-.32],[s*.153,-.48]]);
      wire(pale,.025,[[0,-.36,.051],[s*.24,-.242,.065],[s*.44,-.061,.062]]);
      jewel(jade,s*.226,-.223,.071,.061);
    }
    setting(0,-.284,.065,.174,jade);
    hoop(gold,0,-.56,0,.081,.029);
    jewel(gold,0,-.807,0,.166,.264);
    jewel(jade,0,-.805,.061,.132,.209);
  }else if(code==='wild'){
    // A beast's muzzle with curved ivory tusks and swept ears.
    const bone=alloy(0xffdfb7,.12,.45);
    hoop(gold,0,.735,0,.132,.046);
    jewel(green,0,.08,0,.65,.741,.31);
    for(const s of sides){
      plate(gold,0,.163,[[s*.104,.387],[s*.848,.807],[s*.682,.192],[s*.425,-.027]]);
      plate(dark,.106,.042,[[s*.25,.36],[s*.753,.687],[s*.594,.228]],.008);
      plate(gold,.246,.134,[[0,.146],[s*.639,.367],[s*.426,.012],[s*.172,-.063]]);
      jewel(jade,s*.256,.012,.3,.156,.066).rotation.z=s*.41;
      jewel(pale,s*.181,-.342,.237,.211,.23);
      wire(bone,.077,[[s*.37,-.284,.115],[s*.504,-.505,.16],[s*.387,-.739,.255]]);
      put(new T.ConeGeometry(.08,.215,10),bone,s*.33,-.822,.274).rotation.z=s*2.5;
    }
    jewel(dark,0,-.263,.423,.195,.136);
    setting(0,.418,.205,.195,jade);
  }else if(code==='spsh'){
    hoop(gold,0,.632,0,.125,.043);
    jewel(green,0,0,0,.879,.554,.235);
    for(const s of sides){
      wire(gold,.079,[[-.948,0,0],[-.45,s*.407,.035],[0,s*.515,.03],[.45,s*.407,.035],[.948,0,0]]);
      wire(pale,.023,[[-.856,0,.075],[-.404,s*.329,.184],[0,s*.406,.21],[.404,s*.329,.184],[.856,0,.075]]);
      jewel(pale,.93*s,0,0,.154,.103);
    }
    put(new T.SphereGeometry(.34,32,22),jade,0,0,.154);
    hoop(gold,0,0,.206,.361,.044);
    jewel(dark,0,0,.447,.077,.243,.083);
    jewel(pale,-.077,.114,.484,.034);
    jewel(gold,0,-.716,0,.154,.24);
    jewel(jade,0,-.714,.067,.095,.159);
  }else if(code==='I00A'||code==='rspd'){
    const speed=code==='rspd',glow=speed?jade:fire;
    for(const [r,z,m] of [[.943,0,steel],[.867,.083,dark],[.738,.131,gold],[.664,.17,speed?green:dark]] as const){
      plate(m,z,.103,[[0,r],[r*.785,.146],[r*.727,-.218],[0,-r],[-r*.727,-.218],[-r*.785,.146]],.033);
    }
    for(const s of sides){
      for(const y of [-.25,0,.25])jewel(glow,s*(.656-Math.abs(y)*.493),y,.169,.046);
      jewel(pale,0,s*.765,.169,.067);
    }
    if(speed){
      for(const y of [-.237,.097])plate(glow,.258,.046,[[-.33,y-.092],[0,y+.182],[.33,y-.092],[.33,y+.091],[0,y+.372],[-.33,y+.091]]);
    }else{
      plate(pale,.261,.055,[[0,.423],[.351,.286],[.277,-.155],[0,-.421],[-.277,-.155],[-.351,.286]]);
      jewel(fire,0,.035,.343,.197,.296,.075);
    }
    root.rotation.z=speed?-.37:0;
  }else if(code==='clfm'||code==='flag'){
    const cloak=code==='clfm';
    const silk=alloy(cloak?0xa9061c:0x1942a7,.13,.59);
    // Generate piping and embroidery from the very same folded cloth surface.
    const cloth=(u:number,v:number):Point=>{
      const a=2*u-1;
      if(!cloak)return [-.661+1.59*u,.68-1.181*v+.143*Math.sin(5*u+v)*u-.19*v*Math.abs(a),.181*Math.sin(8*u+v)*u];
      const fold=Math.cos(4*pi*a);
      return [a*(.482+.41*v),.712-v*1.611+.102*v*fold+.109*Math.abs(a),(.192-.42*a*a)+(.034+.089*v)*fold];
    };
    put(new ParametricGeometry((u,v,out)=>out.set(...cloth(u,v)),72,28),silk);
    for(const k of [.036,.964]){
      for(const across of [true,false])wire(gold,.024,Array.from({length:49},(_,i)=>across?cloth(i/48,k):cloth(k,i/48)));
    }
    if(cloak){
      put(new T.SphereGeometry(.519,32,22).scale(1,.775,.682),silk,0,.692,-.041);
      put(new T.SphereGeometry(.398,32,18).scale(1,.764,.441),dark,0,.683,.164);
      hoop(gold,0,.678,.245,.412,.043).scale.y=.798;
      for(const s of sides)wire(pale,.029,[[s*.456,.639,.202],[s*.29,.475,.31],[0,.321,.334]]);
      setting(0,.346,.311,.12,fire);
      for(let i=0;i<13;i++){
        const u=(1+i)/14;
        const p=cloth(u,.919),q=cloth(u+.021,.812),t=cloth(u,.76-.129*Math.cos(i*2.1));
        wire(fire,.022,[p,q,t].map(([x,y,z])=>[x,y,z+.039] as Point));
      }
    }else{
      put(new T.CylinderGeometry(.043,.047,1.94,16),gold,-.69,-.059,0);
      for(const y of [-.99,-.64,.666,.836])jewel(pale,-.69,y,0,.079);
      jewel(pale,-.69,1.004,0,.121,.202);
      for(let j=0;j<8;j++){
        const a=j*pi/4;
        const p=cloth(.5,.5),q=cloth(.5+.195*Math.cos(a),.5+.26*Math.sin(a));
        wire(pale,.039,[[p[0],p[1],p[2]+.064], [q[0],q[1],q[2]+.092]]);
      }
      setting(.134,.14,.081,.145,ruby);
    }
  }else throw new Error('Unknown jewel '+code);
  return root;
}
