import * as T from 'three';
import {Forge,type Point} from './actor-forge.js';
import {creatureMaterial,dressSurface} from './creature-surface.js';

const midnight=0x191831,ivory=0xfff3d3,gold=0xffb53c,cyan=0x72faff;
const colors:Record<string,[number,number,number]>={
  bear:[0x71351f,0xb8793f,0xffd558],
  sheep:[0xfff4df,0x5a3d35,0x151329],
  wolf:[0x344f74,0x96bdec,cyan],
  hawk:[0x924025,ivory,gold],
  phoenix:[0xed2b15,0xff730b,0xfff462],
  owl:[0x45316d,0xc1a2e8,0xffb32a],
  beetle:[0x224776,0x0fa398,0x9eff73],
  ward:[0x8d4528,gold,0x5bff9a],
  trap:[0x595977,0xb4c8df,0xff5235],
  infernal:[0x302638,0xa04026,0xbcff24],
  earth:[0x593421,0xb5762c,0xffd367],
  fire:[0x9f191c,0xff6207,0xffeb67],
  storm:[0x334699,0x55adff,0xc4fbff],
  light:[0xff970c,0xffcd51,ivory],
  portal:[0x352262,0xa548ff,0xff72eb],
  frost:[0x125dbc,0x36c5ff,0xc4fbff],
  spirit:[0x216f83,0x55d3c2,0xb6ffcf],
  tornado:[0x466583,0x83b9c6,0xd3fbff]
};
const sides=[-1,1];
const tau=Math.PI*2;

/** All summon limbs are skinned into one draw with local +Z forward. */
function sculpt(kind:string){
  const [base,trim,magic]=colors[kind]??colors.spirit!;
  const g=new Forge(),body=g.joint('body',-1,[0,0,0]);
  const bird=kind==='owl'||kind==='phoenix'||kind==='hawk';
  const bear=kind==='bear',beetle=kind==='beetle';
  const animal=bear||kind==='wolf'||kind==='sheep'||beetle;
  const limbs:{bone:number;side:number;phase:number}[]=[];
  function limb(side:number,phase:number,at:Point){
    const bone=g.joint('limb'+limbs.length,body,at);
    limbs.push({bone,side,phase});
  }
  if(kind==='sheep'){
    g.oval(base,[0,.57,0],.39,.39,.52);
    for(const s of sides){
      for(let i=0;i<3;i++)g.oval(ivory,[.23*s,.63,.27-i*.27],.205,.27,.219);
      for(let i=0;i<2;i++){
        limb(s,i,[s*.2,.37,i?.26:-.26]);
        g.rod(trim,[0,0,0],[0,-.34,.01],.075,.06);
      }
    }
    g.joint('head',body,[0,.68,.5]);
    g.oval(trim,[0,0,0],.233,.25,.208);
    g.oval(ivory,[0,.206,-.025],.252,.143,.23);
    for(const s of sides){
      g.oval(trim,[s*.25,.08,0],.112,.06,.084);
      g.oval(ivory,[s*.103,.039,.189],.056,.05,.037);
      g.oval(magic,[s*.103,.039,.217],.032,.033,.022);
    }
  }else if(animal){
    const h=beetle?.32:bear?.607:.489;
    g.oval(base,[0,h,0],bear?.386:.3,bear?.38:.234,.537);
    if(beetle){
      g.oval(trim,[0,.39,-.059],.329,.227,.452);
      g.rod(gold,[0,.57,.216],[0,.591,-.312],.033);
      g.rod(gold,[0,.42,.306],[0,.692,.586],.069,.009);
      for(const s of sides)for(let j=0;j<4;j++){
        const z=.113-j*.122;
        g.rod(midnight,[0,.607,z],[s*.293,.425,z-.074],.017,.032,5);
        g.gem(magic,[s*.271,.49,z-.055],.036,.046,.039,4);
      }
    }else{
      g.oval(trim,[0,h+.081,.252],bear?.377:.249,.302,.274);
      g.rod(base,[0,h+.09,-.31],[0,h+.298,bear?-.59:-.855],.136,.072);
      for(const s of sides)for(let i=0;i<5;i++){
        const x=(bear?.276:.195)*s,y=h+.252-i*.052;
        g.rod(i%2?base:trim,[x*.66,y,.321],[x*1.26,y-.094,.11],.071,0,5);
      }
      g.rod(gold,[0,h+.11,.299],[0,h+.132,.367],bear?.303:.228,bear?.277:.207,10);
      g.gem(magic,[0,h-.034,.516],.067,.102,.037,4);
    }
    for(const s of sides){
      for(let i=0;i<(beetle?3:2);i++){
        limb(s,i,[s*(bear?.217:.176),h,beetle?.231-i*.229:.287-i*.595]);
        if(beetle){
          g.rod(base,[0,0,0],[s*.269,.051,0],.067,.042);
          g.rod(trim,[s*.269,.051,0],[s*.365,-h,.08],.047,.008);
        }else{
          const r=bear?.132:.082;
          g.rod(base,[0,0,0],[0,-h+.066,.031],r*1.187,r);
          g.oval(midnight,[0,-h+.077,.056],r,.077,r*1.319);
          for(const t of sides)g.gem(ivory,[r*t*.398,-h+.057,.059+r],.028,.036,.065);
        }
      }
    }
    g.joint('head',body,[0,h+(beetle?0:.193),.427]);
    g.oval(base,[0,0,0],bear?.296:.218,beetle?.166:.241,.234);
    for(const s of sides){
      if(beetle)g.rod(gold,[s*.144,-.039,.096],[s*.084,.034,.325],.064,0);
      else if(bear)g.oval(trim,[s*.183,.166,0],.099,.113,.086);
      else g.rod(base,[s*.137,.152,0],[s*.187,.364,-.097],.094,0);
      g.oval(magic,[s*.103,.046,.196],.041,.037,.034);
    }
    if(!beetle){
      g.oval(trim,[0,-.051,.19],.136,.117,.169);
      g.oval(midnight,[0,-.015,.331],.074,.065,.055);
      for(const s of sides){
        g.rod(midnight,[s*.04,.083,.232],[s*.16,.109,.179],.017,.024,5);
        g.rod(ivory,[s*.082,-.082,.284],[s*.074,-.179,.306],.024,0,5);
      }
    }
  }else if(bird){
    const owl=kind==='owl',phoenix=kind==='phoenix';
    g.oval(base,[0,0,0],.177,owl?.253:.165,.329);
    for(let i=-1;i<=1;i++)
      g.rod(i?trim:base,[0,0,-.151],[i*.17,-.144,phoenix?-1:-.581],.089,0);
    g.joint('head',body,[0,owl?.183:.092,.232]);
    g.oval(owl?base:trim,[0,0,0],owl?.224:.154,.178,.165);
    for(const s of sides){
      if(owl)g.oval(trim,[s*.091,.008,.119],.104,.102,.055);
      g.rod(base,[s*.064,.062,-.015],[s*.189,.248,-.15],.085,0);
      g.oval(midnight,[s*.085,.037,.152],.049,.047,.033);
      g.oval(magic,[s*.085,.037,.178],.031,.029,.012);
    }
    g.rod(gold,[0,-.016,.11],[0,-.084,.315],.081,0);
    for(const s of sides){
      limb(s,0,[s*.091,.028,0]);
      g.rod(base,[0,0,0],[s*.456,.064,.022],.144,.091);
      for(let i=0;i<5;i++){
        const x=.098*i;
        g.rod(owl?base:gold,[s*x,.089,.049],[s*(x+.197),.139,-.18],.063,.012,5);
      }
      for(let i=0;i<7;i++){
        const x=.074*i;
        g.rod(i%2?base:trim,[s*x,.049,.052],[s*(.15+i*.094),i*.031,-.426+.04*i],.079,.016,5);
        if(phoenix)g.rod(magic,[s*x,.082,.017],[s*(.139+i*.092),i*.036,-.415+.04*i],.033,0);
      }
    }
  }else if(['infernal','earth','fire','storm'].includes(kind)){
    g.oval(base,[0,.849,0],.407,.499,.287);
    g.gem(trim,[0,.906,.239],.211,.315,.097);
    g.gem(magic,[0,.926,.308],.132,.204,.061);
    g.oval(base,[0,1.326,.037],.243,.233,.198);
    for(const s of sides){
      for(let i=0;i<4;i++){
        const y=.672+i*.136;
        g.rod(trim,[s*.109,y,.234],[s*.328,y+.038,.119],.027,.063,5);
        g.gem(magic,[s*.319,y+.038,.163],.037,.044,.046,4);
      }
      g.rod(trim,[s*.159,1.37,0],[s*.366,1.664,-.074],.103,0);
      g.gem(magic,[s*.092,1.371,.22],.075,.039,.029);
      limb(s,0,[s*.188,.582,0]);
      g.rod(base,[0,0,0],[s*.066,-.477,0],.169,.149);
      g.oval(trim,[s*.066,-.483,.034],.165,.099,.237);
      limb(s,1,[s*.393,1.107,0]);
      g.oval(trim,[0,0,0],.231,.207,.241);
      g.rod(base,[0,0,0],[s*.155,-.416,.146],.157,.171);
      g.oval(base,[s*.165,-.497,.19],.21,.24,.215);
      for(let i=0;i<3;i++)g.rod(magic,[s*.165,.022,i*.095-.112],[s*.285,.297,-.19+i*.125],.074,0);
    }
  }else if(kind==='ward'||kind==='trap'){
    g.loft(base,[[0,.332,.332],[.111,.348,.348],[.175,.267,.267]],8);
    if(kind==='ward'){
      g.rod(base,[0,.064,0],[0,.928,0],.135,.175);
      for(let i=0;i<4;i++)g.rod(trim,[0,.22+i*.2,0],[0,.254+i*.2,0],.183);
      g.gem(magic,[0,1.03,0],.156,.312,.156);
      for(const s of sides)g.rod(trim,[s*.089,.7,0],[s*.295,1.192,0],.096,0);
    }else{
      g.gem(magic,[0,.186,0],.243,.075,.243);
      for(let i=0;i<10;i++){
        const x=Math.sin(tau*i/10),z=Math.cos(tau*i/10);
        g.rod(trim,[x*.309,.084,z*.309],[x*.251,.317,z*.251],.069,0,5);
      }
    }
  }else if(kind==='tornado'){
    for(let j=0;j<3;j++){
      function at(i:number):Point{
        const r=.061+i*.016,a=i*.49+j*tau/3;
        return [r*Math.sin(a),i*.058+.059,r*Math.cos(a)];
      }
      for(let i=0;i<24;i++)g.rod([base,trim,magic][j]!,at(i),at(i+1),.037+i*.002,.043+i*.002,5);
    }
  }else if(kind==='portal'){
    const at=(i:number,r:number):Point=>[r*Math.sin(i*tau/16),.746+r*Math.cos(i*tau/16),0];
    for(let i=0;i<16;i++){
      g.rod(base,at(i,.646),at(i+1,.646),.081);
      g.rod(trim,at(i,.537),at(i+1,.537),.041);
      if(i%2===0)g.gem(magic,at(i,.649),.085,.117,.108);
    }
    g.gem(magic,[0,.746,0],.117,.263,.114);
  }else{
    g.oval(base,[0,0,0],.204,.261,.18);
    g.gem(magic,[0,.042,.148],.162,.215,.096);
    for(const s of sides){
      limb(s,0,[s*.124,0,0]);
      for(let i=0;i<4;i++){
        const tip:Point=kind==='frost'?[s*(.114+i*.065),.493-i*.099,-.136]
          :kind==='light'?[s*(.502-i*.076),.312-i*.143,-.134]
          :[s*(.279-i*.06),-.391+i*.093,-.404];
        g.rod(i%2?magic:trim,[0,i*.064-.113,0],tip,.091,0,5);
      }
    }
    g.part(body);
    g.gem(trim,[0,.237,0],.147,.23,.125);
    g.rod(base,[0,-.104,0],[0,-.477,-.166],.112,0);
  }
  const floating=bird||kind==='light'||kind==='spirit'||kind==='frost';
  return {geometry:dressSurface(g.finish()),pivots:g.pivots,limbs,floating,bird,animal,magic};
}

type Pose={x:number;z:number;hp:number;yaw:number;hurt:number;attack:number;moving:boolean;pet?:{hidden:boolean}|undefined};

export function summonModels(){
  const templates=new Map<string,ReturnType<typeof sculpt>>();
  const release:(()=>void)[]=[];
  const patch=new T.CircleGeometry(.49,14).rotateX(-Math.PI/2);
  const dark=new T.MeshBasicMaterial({color:0x100e26,transparent:true,opacity:.37,depthWrite:false});
  function make(code:string){
    const kind=code.slice(4);
    const template=templates.get(kind)??sculpt(kind);
    templates.set(kind,template);
    const {geometry,pivots,limbs,bird,floating,animal,magic}=template;
    const material=creatureMaterial();
    const mesh=new T.SkinnedMesh(geometry,material);
    const bones=pivots.map(()=>new T.Bone());
    pivots.forEach(({name,at,parent},i)=>{
      const bone=bones[i]!;
      bone.name=name;
      bone.position.set(...at);
      // The root joint is at the origin. All other joints are direct children.
      (parent<0?mesh:bones[parent]!).add(bone);
    });
    const rig=new T.Skeleton(bones);
    mesh.bind(rig);
    mesh.boundingSphere=new T.Sphere(new T.Vector3(0,floating?0:.71,0),1.29);
    const head=rig.getBoneByName('head');
    const shade=new T.Mesh(patch,dark);
    shade.position.y=.018;
    if(floating)shade.scale.setScalar(.63);
    const node=new T.Group();
    node.name=code;
    node.add(mesh,shade);
    const offset=release.length*2.39996;
    const tint=new T.Color(magic);
    function pose(p:Pose,time:number){
      node.position.set(p.x,0,p.z);
      node.visible=p.hp>0;
      node.rotation.y=p.yaw+Math.PI;
      const strike=Math.sin(Math.PI*T.MathUtils.clamp(p.attack,0,1));
      const hurt=T.MathUtils.clamp(p.hurt,0,1);
      const bob=Math.sin(time*4+offset),swing=p.moving?Math.sin(time*12+offset):0;
      mesh.position.y=floating?(bird?1.227:.804)+.106*bob-.257*strike:.041*swing*swing;
      if(p.pet?.hidden)mesh.position.y=-.56;
      mesh.position.z=.169*strike;
      if(kind==='tornado')mesh.rotation.y=6.8*time;
      else if(kind==='portal')mesh.rotation.y=.87*time;
      if(head)head.rotation.x=.43*strike-.25*hurt+.065*bob;
      for(const {bone,side,phase} of limbs){
        const limb=bones[bone]!;
        if(floating)limb.rotation.z=side*(.117+Math.sin(time*(bird?10:4)+offset)*(bird?.655:.263)-.34*strike);
        else limb.rotation.x=side*(phase%2?1:-1)*.51*swing-(animal||phase===0?0:1.234*strike);
      }
      material.emissive.copy(tint).multiplyScalar((animal||bird?.034:.184)+.03*bob+.341*strike);
      material.emissive.r+=hurt*.63;
    }
    release.push(()=>{node.removeFromParent();rig.dispose();material.dispose();node.clear();});
    return {node,pose};
  }
  function dispose(){
    for(const free of release)free();
    for(const {geometry} of templates.values())geometry.dispose();
    release.length=0;
    templates.clear();
    patch.dispose();
    dark.dispose();
  }
  return {make,dispose};
}
