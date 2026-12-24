import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {citadel,outpost} from './map-miniatures.js';

// Campaign miniatures share the same pivot and footprint.
export function island(index:number):T.Group {
  const root=new T.Group(),tau=Math.PI*2;
  let seed=713+index;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const mat=(color:number,emissive=0,metalness=.08)=>new T.MeshStandardMaterial({
    color,emissive,metalness,roughness:metalness>.4?.3:.65,flatShading:true
  });
  const ice=index===1,temple=index===4;
  const ground=mat([0x52304c,0xc0e7ff,0x654338,0x4e2944,0x258b80][index]!);
  const dark=mat(ice?0x235a91:temple?0x175268:0x231b35);
  const stone=mat(ice?0x6aa3c8:temple?0x80a8a0:0x524361);
  const accent=[0xff1841,0x3ac9ff,0xff6716,0xff3314,0x11ffc8][index]!;
  const gem=mat(accent,accent,.24),hot=mat(0xfff3c0,ice||temple?0x78ffff:0xffab21);
  const gold=mat(ice?0xc3ecff:0xffbb4a,0x291306,.56);
  type Finish=ReturnType<typeof mat>;
  function add(geo:T.BufferGeometry,m:Finish,x:number,y:number,z:number){
    const o=new T.Mesh(geo,m);o.position.set(x,y,z);root.add(o);return o;
  }
  function cone(m:Finish,x:number,y:number,z:number,r:number,h:number,tip=0,n=6){
    return add(new T.CylinderGeometry(tip,r,h,n),m,x,y+h*.5,z);
  }
  function jewel(m:Finish,x:number,y:number,z:number,r:number,h:number,lean=0){
    const o=add(new T.OctahedronGeometry(1),m,x,y,z);
    o.scale.set(r,h,r);o.rotation.z=lean;return o;
  }
  function ring(m:Finish,y:number,r:number,d:number,tilt=Math.PI/2,z=0){
    const o=add(new T.TorusGeometry(r,d,8,56),m,0,y,z);o.rotation.x=tilt;return o;
  }
  function light(x:number,y:number,z:number,intensity:number){
    const lamp=new T.PointLight(accent,intensity,3);lamp.position.set(x,y,z);root.add(lamp);
  }
  cone(dark,0,-1.33,0,.035,1.19,1.74,12);
  cone(gem,0,-.27,0,1.55,.16,1.77,16);
  cone(ground,0,-.14,0,1.85,.14,1.79,16);
  for(let i=0;i<27;i++){
    const a=i*tau/27,r=1.62+rand()*.13,x=r*Math.sin(a),z=r*Math.cos(a);
    const h=.37+rand()*.62;
    const rock=cone(i%3?dark:stone,x,-h,z,.035,h+.04,.19+rand()*.17,5);
    rock.rotation.z=-x*.28;rock.rotation.x=z*.28;
    cone(ground,x,-.07,z,.26,.10+rand()*.12,.19,5);
    if(i%3===0)jewel(gem,x*.87,-h*.68,z*.87,.09,h*.62,-x*.22);
    if(i%4===0)jewel(stone,x*1.17,-.36-rand()*.54,z*1.17,.108,.15,rand());
  }
  ring(gold,.05,1.53,.031);
  ring(gem,.05,1.46,.019);
  for(let i=0;i<5;i++){
    const half=.38-i*.028;
    add(new T.BoxGeometry(half*2,.064,.164),stone,0,.033+i*.04,1.66-i*.128);
    for(const s of [-1,1])cone(gold,s*half,.05+i*.04,1.66-i*.128,.045,.079,.035);
  }
  if(index===0){
    const keep=outpost(true,0);keep.scale.set(1.43,2.1,1.43);root.add(keep);
    for(const s of [-1,1]){
      const x=s*1.07;
      cone(dark,x,.03,-.46,.33,1.18,.18,5);
      cone(gold,x,1.2,-.46,.22,.1,.263,5);
      cone(stone,x,1.3,-.46,.27,.78,0,5);
      jewel(gem,x,1.06,-.25,.065,.261);
      jewel(hot,x,2.08,-.46,.064,.133);
    }
    light(0,1.55,.54,2.4);
  }else if(ice||temple){
    const ivory=mat(0xffefcd),azure=mat(ice?0x1b68bc:0x009c9c,ice?0x083877:0x006253);
    cone(stone,0,0,0,1.18,.16,1.12,12);
    cone(gold,0,.16,0,1.12,.065,1.12,12);
    cone(dark,0,.225,0,1.09,.052,1.05,12);
    for(const s of [-1,1]){
      const x=s*(ice?.68:1.01),z=ice?-.12:-.46;
      cone(ivory,x,.26,z,.412,.87,.261,8);
      for(const y of [.29,.47,1.05,1.18])cone(gold,x,y,z,.38,.078,.397,8);
      for(let i=0;i<6;i++){
        const a=i*tau/6;
        jewel(azure,x+.34*Math.sin(a),.769,z+.34*Math.cos(a),.063,.289);
      }
      if(ice){
        cone(azure,x,1.22,z,.432,.71,.115);
        jewel(gem,x,1.94,z,.254,.652);
        for(const t of [-1,1])jewel(hot,x+t*.26,1.57,z+.1,.079,.399,-t*.16);
      }else{
        cone(ivory,x,1.25,z,.36,.12,.4);
        jewel(gem,x,1.55,z,.171,.316);
      }
    }
    if(temple){
      ring(gold,1.32,1.04,.058,0,-.36);
      ring(gem,1.32,.91,.021,0,-.36);
      cone(gold,0,.26,0,.51,.23,.327);
      jewel(azure,0,1.43,0,.59,1.02);
      jewel(gem,0,1.43,.155,.47,.92);
      jewel(hot,0,1.48,.49,.107,.396);
      ring(gold,1.25,.75,.042,1.28);
    }else jewel(gem,0,.645,.74,.231,.398);
    for(let i=0;i<24;i++){
      const a=(i+2)*tau/28,r=1.55,x=r*Math.sin(a),z=r*Math.cos(a);
      jewel(i%3?azure:gem,x,.165,z,.1+rand()*.117,.22+rand()*.53,-x*.32);
    }
    light(0,1.34,.62,1.7);
  }else if(index===2){
    const fort=citadel();fort.scale.setScalar(1.34);root.add(fort);
    for(let i=0;i<18;i++){
      const a=(i+2)*tau/22,x=1.51*Math.sin(a),z=1.51*Math.cos(a);
      const h=(.46+rand()*.65)*(z<0?1.58:.64);
      jewel(gem,x,.23+h*.32,z,.198,h*.68,-x*.15);
      jewel(hot,x,.156+h*.21,z+.108,.127,h*.45,-x*.12);
    }
    light(-1,.79,.77,2);light(1,.6,.74,1.4);
  }else{
    const mouth=mat(0x300422,0x59061d),bone=mat(0xf7c989);
    add(new T.CircleGeometry(1.06,48),mouth,0,1.168,-.33);
    for(let i=0;i<5;i++)ring([stone,dark,gold,gem,hot][i]!,1.168,1.15-i*.094,i<2?.125:.033,0,-.26+i*.045);
    jewel(gem,0,1.15,0,.574,.294);
    jewel(hot,0,1.15,.18,.294,.239);
    jewel(dark,0,1.15,.386,.084,.218);
    for(const s of [-1,1]){
      cone(dark,s*1.09,.04,0,.392,1.56,.289);
      for(const y of [.21,.59,1.42])cone(gold,s*1.09,y,0,.372,.087,.39);
      jewel(gem,s*1.09,1,.31,.129,.307);
      const curve=new T.CatmullRomCurve3([new T.Vector3(s*1.09,1.48,0),new T.Vector3(s*1.42,1.92,-.04),new T.Vector3(s*1.34,2.41,-.152),new T.Vector3(s*.99,2.81,-.18)]);
      for(let j=0;j<10;j++){
        const a=curve.getPoint(j/10),b=curve.getPoint((j+1)/10),p=a.clone().lerp(b,.5);
        const o=add(new T.CylinderGeometry(.028*(9-j),.028*(10-j),a.distanceTo(b)+.033,8),j%3?bone:gold,p.x,p.y,p.z);
        o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.sub(a).normalize());
      }
    }
    jewel(gem,0,2.25,0,.235,.41);light(0,.94,.6,3.7);
  }
  for(let j=0;j<30;j++){
    const a=rand()*tau,r=1.22+rand()*.6;
    jewel(j%2?hot:gem,r*Math.sin(a),.35+rand()*1.75,r*Math.cos(a),.018,.047);
  }
  root.updateMatrixWorld(true);
  const result=new T.Group(),lights:T.Light[]=[];
  const batches=new Map<Finish,T.BufferGeometry[]>(),originals=new Set<T.BufferGeometry>();
  root.traverse(obj=>{
    if(obj instanceof T.Light){lights.push(obj);return}
    if(!(obj instanceof T.Mesh))return;
    const source=obj.geometry as T.BufferGeometry;
    originals.add(source);
    const part=source.index?source.toNonIndexed():source.clone();
    part.applyMatrix4(obj.matrixWorld);
    const parts=batches.get(obj.material)??[];
    parts.push(part);batches.set(obj.material,parts);
  });
  for(const source of originals)source.dispose();
  for(const [material,parts] of batches){
    const mesh=new T.Mesh(mergeGeometries(parts),material);
    mesh.castShadow=mesh.receiveShadow=true;
    result.add(mesh);
    for(const part of parts)part.dispose();
  }
  result.add(...lights);
  return result;
}
