import * as T from 'three';
import {sculpt,type Kind} from './actor-sculpt.js';
import {infantry,type Infantry} from './creature-infantry.js';
import {creatureMaterial,dressSurface} from './creature-surface.js';

function contactShadow(){
  const n=48, pixels=new Uint8Array(n*n*4);
  for(let i=0;i<n*n;i++){
    const x=(i%n+.5)*2/n-1,y=(Math.floor(i/n)+.5)*2/n-1;
    pixels.set([255,255,255,Math.round(211*Math.max(0,1-x*x-y*y)**2)],i*4);
  }
  const map=new T.DataTexture(pixels,n,n);
  map.magFilter=T.LinearFilter;
  map.minFilter=T.LinearFilter;
  map.needsUpdate=true;
  const geometry=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  const material=new T.MeshBasicMaterial({map,color:0x100917,transparent:true,depthWrite:false});
  return {geometry,material,map};
}

/** One shared bind pose per archetype, independent skeletons per combatant. */
export function createActors(parent:T.Group){
  const templates=new Map<Kind|Infantry,ReturnType<typeof sculpt>>();
  const shadow=contactShadow();
  // Footprints share one translucent material. Their transforms are relative
  // to the same campaign group as the fighters, including scaled bosses.
  const transform=new T.Matrix4();
  function batch(capacity:number){
    const mesh=new T.InstancedMesh(shadow.geometry,shadow.material,capacity);
    mesh.name='Fighter contact shadows';
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.frustumCulled=false;
    mesh.count=0;
    parent.add(mesh);
    return mesh;
  }
  let contacts=batch(64);
  function beginFrame(unitCount:number){
    if(unitCount>contacts.instanceMatrix.count){
      contacts.removeFromParent();
      contacts.dispose();
      contacts=batch(T.MathUtils.ceilPowerOfTwo(unitCount));
    }
    contacts.count=0;
    contacts.visible=false;
  }
  const cleanup:(()=>void)[]=[];
  let next=0;
  function make(kind:Kind|Infantry){
    let template=templates.get(kind);
    if(!template){
      template=kind==='mage'||kind==='ally'?sculpt(kind):infantry(kind);
      dressSurface(template.geometry);
      templates.set(kind,template);
    }
    const {geometry,pivots}=template;
    const heavy=kind==='heavy',ghoul=kind==='ghoul',orc=heavy||kind==='orc'||ghoul,mage=kind==='mage';
    const root=new T.Group();
    root.name=kind;
    const material=creatureMaterial();
    const mesh=new T.SkinnedMesh(geometry,material);
    const bones=pivots.map(()=>new T.Bone());
    const joints:Record<string,T.Bone>={};
    for(let i=0;i<pivots.length;i++){
      const {at,name,parent}=pivots[i]!,bone=bones[i]!;
      bone.name=name;
      joints[name]=bone;
      bone.position.set(...at);
      if(parent<0)mesh.add(bone);
      else{
        bone.position.sub(new T.Vector3(...pivots[parent]!.at));
        bones[parent]!.add(bone);
      }
    }
    const skeleton=new T.Skeleton(bones);
    mesh.bind(skeleton);
    mesh.boundingSphere=new T.Sphere(new T.Vector3(0,1,0),2.25);
    const scale=heavy?1.36:mage?1.04:1.075;
    mesh.scale.setScalar(scale);
    const footprint=new T.Matrix4().makeScale((orc?1.45:1.11)*scale,scale,(orc?1.07:.87)*scale)
      .setPosition(0,.018,0);
    function placeShadow(){
      if(!contacts.count){
        contacts.visible=true;
        contacts.instanceMatrix.needsUpdate=true;
      }
      transform.compose(root.position,root.quaternion,root.scale).multiply(footprint);
      contacts.setMatrixAt(contacts.count++,transform);
    }
    root.add(mesh);
    const get=(name:string)=>joints[name]!;
    const muzzle=new T.Object3D();
    muzzle.position.set(...template.muzzle);
    get('handR').add(muzzle);
    const hips=get('hips'),baseHeight=hips.position.y;
    const spine=get('spine'),head=get('head'),pony=joints.pony;
    const upR=get('armR'),lowR=get('elbowR'),grip=get('handR');
    const upL=get('armL'),lowL=get('elbowL');
    const legs=[-1,1].map(s=>{
      const side=s===1?'R':'L';
      return {s,thigh:get('thigh'+side),shin:get('shin'+side),foot:get('foot'+side),tail:get('tail'+side)};
    });
    const offset=next++*2.39996;
    let last=-1,phase=offset,run=0;
    function animate(time:number,moving:boolean,attack:number,hurt:number){
      const dt=last<0?0:Math.min(.1,Math.max(0,time-last));
      last=time;
      run+=((moving?1:0)-run)*Math.min(1,dt*11);
      phase+=dt*(heavy?7.5:orc?9.3:11.8)*run;
      const swing=Math.sin(phase)*run, lift=Math.cos(phase)*run;
      const breath=Math.sin(time*2.7+offset),sway=Math.sin(time*4.7+offset);
      const strike=Math.sin(attack*Math.PI), recoil=attack*attack;
      hips.position.y=baseHeight-.039+.005*breath+.037*lift*lift-.025*run-.025*strike;
      hips.rotation.y=(mage?-.16:0)*(1-run)+swing*.115;
      spine.rotation.set((orc?-.28:-.105)-run*.115+.018*breath+.28*hurt-.16*strike,
        (mage?.41:orc?0:.24)-swing*.217+.24*strike-.18*recoil,.048*lift-.095*hurt);
      head.rotation.set(-spine.rotation.x*.76+.015*sway,-spine.rotation.y*.82-hips.rotation.y,0);
      if(pony)pony.rotation.set(-.23*run+.062*breath,-.22+.23*swing,.1*sway+.34*lift-.14*strike);
      for(const {s,thigh,shin,foot,tail} of legs){
        const raised=Math.max(0,s*lift);
        const bend=.39+.72*raised;
        thigh.rotation.set(bend*.5+s*(swing*.55-.16*(1-run)),0,s*(.179-.096*run));
        shin.rotation.x=-bend;
        foot.rotation.set(bend-thigh.rotation.x-.32*raised,-s*.128,-thigh.rotation.z);
        tail.rotation.set(-.11-.29*run-.14*s*lift+.043*breath,.11*swing,s*.055+.087*sway);
      }
      if(ghoul){
        upR.rotation.set(.48-.41*swing+1.13*attack,-.28,.29+.49*strike);
        upL.rotation.set(.63+.41*swing+.81*strike,.21,-.33-.34*recoil);
        lowR.rotation.x=.74-.52*attack;
        lowL.rotation.x=.69-.48*strike;
        grip.rotation.x=-.39-.35*attack;
      }else if(orc){
        upR.rotation.set(.35-.61*swing+1.2*recoil+.49*strike,0,.44+.23*strike);
        lowR.rotation.x=.85+.29*swing+.28*recoil;
        grip.rotation.x=-.32-upR.rotation.x-lowR.rotation.x+1.08*recoil-1.31*strike;
        upL.rotation.set(.33+.65*swing-.43*strike,0,-.39);
        lowL.rotation.x=.59-.19*swing;
      }else if(mage){
        upR.rotation.set(.91+.39*strike-.12*swing,-.24,.42);
        lowR.rotation.x=1.14-.37*strike+.16*recoil;
        grip.rotation.x=-1.15-upR.rotation.x-lowR.rotation.x-.35*strike+.24*recoil+.042*breath;
        grip.rotation.z=-.22;
        upL.rotation.set(.06+.53*swing+.84*strike,0,-.57-.31*strike);
        lowL.rotation.x=.66+.18*breath;
      }else{
        upR.rotation.set(.88-.24*recoil,0,.16);
        lowR.rotation.x=1.29+.16*recoil;
        grip.rotation.set(-spine.rotation.x-upR.rotation.x-lowR.rotation.x+.12*recoil,-.26,0,'YXZ');
        upL.rotation.set(1.16+.1*swing,-.52,-.13,'YXZ');
        lowL.rotation.set(.84,-.48,.29);
      }
      material.emissive.setRGB(.69*hurt,.115*hurt,.052*hurt);
    }
    animate(0,false,0,0);
    cleanup.push(()=>{
      root.removeFromParent();
      skeleton.dispose();
      material.dispose();
      root.clear();
    });
    return {root,muzzle,animate,placeShadow};
  }
  function dispose(){
    for(const release of cleanup)release();
    cleanup.length=0;
    for(const template of templates.values())template.geometry.dispose();
    templates.clear();
    contacts.removeFromParent();
    contacts.dispose();
    shadow.geometry.dispose();
    shadow.material.dispose();
    shadow.map.dispose();
  }
  return {make,beginFrame,dispose};
}
