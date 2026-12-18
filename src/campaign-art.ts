import * as T from 'three';
import {createActors} from './actors.js';
import {champion,demon,monument} from './campaign-mesh.js';

type Pose={x:number;z:number;yaw:number;attack:number;hurt:number;moving:boolean;hp:number};
type Unit=Pose&{code:string;ally?:boolean};
type Frame={
  hero:Pose&{visible?:boolean};active:string;room:string;units:readonly Unit[];portal:boolean;time:number;
};

const monsters=new Set(['Nmag','H001','H003','E000','E001']);
const buildings=new Set(['uzg1','unpl','ndt2','hcas','I00A']);
const large=new Set(['uabo','ufro','otau','okod','echm','emtg','hkni','nmyr','nchr','odkt','ncnk','nrvi','ntkc','nogl']);
const tints=[0xe5f7ff,0xffbd89,0xdba5ff,0x8adeec,0xebdfb5,0xb9e7bc,0xf7a0a8];
function kindOf(code:string){
  if(code==='hwat'||code==='hwt2'||code==='hwt3')return 'hwat';
  if(code==='hfoo'||monsters.has(code)||buildings.has(code))return code;
  return large.has(code)?'heavy':'orc';
}

// Two counter-rotating layers share one procedural texture. No extra lights
// or renderer state; the hall and actors remain visible through the opening.
function doorway(){
  const n=256,bytes=new Uint8Array(n*n*4);
  for(let i=0;i<n*n;i++){
    const x=((i%n)+.5)*2/n-1,y=(Math.floor(i/n)+.5)*2/n-1;
    const r=Math.hypot(x,y),a=Math.atan2(y,x);
    const band=(mid:number,width:number)=>Math.max(0,1-Math.abs(r-mid)/width);
    const filaments=Math.pow(.5+.5*Math.cos(4*a+12*r+Math.sin(5*a)),7);
    const etching=band(.904,.052)*Math.max(0,1-2*Math.abs(Math.sin(12*a)));
    const face=band(.803,.18),rim=band(.811,.022)+band(.948,.009)+etching;
    const strength=.33*face+rim+filaments*.44*band(.56,.38)+.15*band(0,.79);
    bytes[i*4]=Math.min(255,32+204*rim);
    bytes[i*4+1]=Math.min(255,99+132*face+132*rim);
    bytes[i*4+2]=255;
    bytes[i*4+3]=Math.round(Math.min(1,strength)*255);
  }
  const map=new T.DataTexture(bytes,n,n);
  map.magFilter=map.minFilter=T.LinearFilter;
  map.needsUpdate=true;
  const geometry=new T.PlaneGeometry(4.23,4.23);
  const material=new T.MeshBasicMaterial({map,side:T.DoubleSide,transparent:true,
    depthWrite:false,blending:T.AdditiveBlending});
  material.forceSinglePass=true;
  const outer=new T.Mesh(geometry,material),inner=new T.Mesh(geometry,material);
  const arch=new T.Mesh(monument('portal'),new T.MeshPhongMaterial({vertexColors:true,shininess:32}));
  const root=new T.Group();
  root.name='Campaign portal';
  root.position.set(0,1.9,-31);
  inner.scale.set(.804,-.804,1);
  root.add(arch,outer,inner);
  root.visible=false;
  return {root,update(open:boolean,time:number,room:string){
    root.visible=open;
    if(!open)return;
    outer.rotation.z=.23*time;
    inner.rotation.z=-.63*time;
    material.opacity=.86+.11*Math.sin(time*3);
    material.color.setHex(room==='special'?0xf1bdff:0xbcffef);
  },dispose(){
    arch.geometry.dispose();arch.material.dispose();
    geometry.dispose();material.dispose();map.dispose();
  }};
}

/** Snapshot-driven visuals only. The hall, camera, effects and clock belong to
 * the caller. The pool grows to the peak concurrent count of each silhouette. */
export function campaignArt(scene:T.Scene){
  const root=new T.Group(),actors=createActors(),portal=doorway();
  root.name='Campaign';
  root.add(portal.root);
  scene.add(root);
  const geometries=new Map<string,T.BufferGeometry>();
  const materials:T.Material[]=[];
  function geometry(key:string,make:()=>T.BufferGeometry){
    let value=geometries.get(key);
    if(!value){value=make();geometries.set(key,value);}
    return value;
  }

  function fighter(kind:string){
    const human=kind==='Hpal'||kind==='Hamg'||kind==='hfoo',monster=monsters.has(kind);
    const actor=actors.make(human?'mage':monster||kind==='heavy'?'heavy':'orc');
    const skin=actor.root.children.find((c):c is T.SkinnedMesh<T.BufferGeometry,T.MeshPhongMaterial>=>
      c instanceof T.SkinnedMesh)!;
    const rig=skin.skeleton,arm=rig.getBoneByName('armR')!,forearm=rig.getBoneByName('elbowR')!;
    const grip=rig.getBoneByName('handR')!,chest=rig.getBoneByName('spine')!;
    const mage=kind==='Hamg';
    if(human){
      skin.geometry=geometry(kind,()=>champion(rig,kind));
      skin.material.shininess=32;
      for(const s of [-1,1])rig.getBoneByName(s>0?'armR':'armL')!.position.x=s*(mage?.22:.262);
      actor.muzzle.position.set(0,mage?.755:.526,0);
    }else if(monster){
      skin.geometry=geometry(kind,()=>demon(rig,kind));
      actor.root.scale.setScalar(kind==='Nmag'?1.43:1.101);
    }
    actor.root.name=kind;
    actor.root.visible=false;
    root.add(actor.root);
    function pose(p:Pose,time:number,code:string,ally=false){
      const hurt=T.MathUtils.clamp(p.hurt,0,1),attack=T.MathUtils.clamp(p.attack,0,1);
      actor.root.visible=p.hp>0;
      actor.root.position.set(p.x,0,p.z);
      actor.root.rotation.y=p.yaw;
      actor.animate(time,p.moving,attack,hurt);
      if(human){
        const swing=Math.sin(attack*Math.PI),lift=attack*attack;
        if(!mage){
          arm.rotation.set(.58+.31*swing+.78*lift,-.089,.47+.17*swing);
          forearm.rotation.x=.89+.21*lift;
          chest.rotation.y-=.223+.38*swing;
        }
        // Keep the haft upright while the forearm lifts, then follow through.
        const tilt=mage?-.28-.71*swing+.12*lift:-.22-1.48*swing+.88*lift;
        grip.rotation.x=tilt-arm.rotation.x-forearm.rotation.x;
        grip.rotation.z=-.167;
        if(kind==='hfoo')skin.material.color.setHex(ally?0x99fcff:0xff876f);
      }else if(monster){
        skin.material.emissive.r+=.063+.039*Math.sin(time*5);
      }else{
        const index=(code.charCodeAt(1)+code.charCodeAt(2)*3+code.charCodeAt(3))%tints.length;
        skin.material.color.setHex(ally?0x7bdeff:tints[index]??0xffffff);
      }
    }
    return {node:actor.root,muzzle:actor.muzzle,pose};
  }
  function prop(kind:string){
    const material=new T.MeshPhongMaterial({vertexColors:true,shininess:26,specular:0x524769});
    materials.push(material);
    const node=new T.Mesh(geometry(kind,()=>monument(kind)),material);
    node.name=kind;
    root.add(node);
    const rune=kind==='I00A',water=kind==='hwat';
    function pose(p:Pose,time:number,code:string,ally=true){
      const bob=Math.sin(time*3+p.x);
      node.visible=p.hp>0;
      node.position.set(p.x,rune?.86+.09*bob:water?.068+.051*bob:0,p.z);
      node.rotation.y=rune?time*1.37:p.yaw;
      const strike=Math.sin(Math.PI*T.MathUtils.clamp(p.attack,0,1));
      if(water){
        node.rotation.set(-.194*strike,p.yaw,0,'YXZ');
        node.scale.setScalar(code==='hwt3'?1.3:code==='hwt2'?1.12:1);
        material.color.setHex(ally?0xffffff:0xff77ac);
      }
      const hit=T.MathUtils.clamp(p.hurt,0,1);
      material.emissive.setRGB(.68*hit+.16*strike,.1*hit+(rune?.21+.08*bob:0),water?.12:.04*strike);
    }
    return {node,pose};
  }
  function makeUnit(kind:string){
    return kind==='hwat'||buildings.has(kind)?prop(kind):fighter(kind);
  }
  type Pool={used:number;previous:number;models:ReturnType<typeof makeUnit>[]};
  const pools=new Map<string,Pool>();
  const paladin=fighter('Hpal'),mage=fighter('Hamg');
  let current=paladin;
  function render({hero,active,room,units,portal:open,time}:Frame){
    current.node.visible=false;
    current=active==='Hamg'?mage:paladin;
    current.pose(hero,time,active);
    if(hero.visible===false)current.node.visible=false;
    portal.update(open,time,room);
    for(const pool of pools.values()){pool.previous=pool.used;pool.used=0;}
    for(const unit of units){
      if(unit.hp<=0)continue;
      const kind=kindOf(unit.code);
      let pool=pools.get(kind);
      if(!pool){pool={models:[],used:0,previous:0};pools.set(kind,pool);}
      const i=pool.used++;
      const model=pool.models[i]??(pool.models[i]=makeUnit(kind));
      if(!model.node.parent)root.add(model.node);
      model.pose(unit,time,unit.code,unit.ally);
    }
    // Hidden skeletons still incur matrix updates in the scene graph.
    for(const {models,used,previous} of pools.values())
      for(let i=used;i<previous;i++)models[i]!.node.removeFromParent();
  }
  function dispose(){
    root.removeFromParent();
    actors.dispose();
    portal.dispose();
    for(const g of geometries.values())g.dispose();
    for(const m of materials)m.dispose();
    geometries.clear();
    materials.length=0;
    pools.clear();
    root.clear();
  }
  return {render,dispose,get muzzle(){return current.muzzle;}};
}
