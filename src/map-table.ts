import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {citadel,outpost} from './map-miniatures.js';
import {source} from './campaign-source.js';
import type {Campaign} from './campaign.js';

// Spread paired gates apart for touch targets, preserving their compass order.
export const paths=source.centers.map(([x,y])=>{
  const dx=x-source.castle[0],dz=source.castle[1]-y;
  const horizontal=Math.abs(dx)>Math.abs(dz);
  return {x:Math.sign(dx)*(horizontal?4.13:1.43),z:Math.sign(dz)*(horizontal?1.43:4.13),
    left:50+Math.sign(dx)*(horizontal?41:11),top:50+Math.sign(dz)*(horizontal?11:40)};
});

function board(g:Campaign){
  const group=new T.Group();
  const paint=(color:number,emissive=0)=>new T.MeshStandardMaterial({color,emissive,flatShading:true});
  const rock=paint(0x172b3b),rim=paint(0xb4884a),tile=paint(0x395467),slate=paint(0x203c48);
  const aqua=paint(0x8cfff2,0x26ad98),fire=paint(0xff933b,0xc33b04),dim=paint(0x425564);
  function add(shape:T.BufferGeometry,m:T.Material,x:number,y:number,z:number){
    const obj=new T.Mesh(shape,m);obj.position.set(x,y,z);group.add(obj);return obj;
  }
  function disk(r:number,h:number,m:T.Material,y:number,n=8){
    return add(new T.CylinderGeometry(r,r+.045,h,n),m,0,y,0);
  }
  function band(r:number,d:number,m:T.Material,y:number){
    add(new T.TorusGeometry(r,d,6,96),m,0,y,0).rotation.x=Math.PI/2;
  }
  disk(6.06,.45,rock,-.36);disk(6.02,.09,rim,-.115);disk(5.95,.13,slate,-.065);
  band(5.43,.022,rim,.018);band(5.34,.012,rim,.018);
  band(2.32,.019,rim,.034);band(2.26,.009,rim,.032);
  for(let i=0;i<96;i++){
    const a=i*Math.PI/48;
    add(new T.BoxGeometry(.038,.028,i%4?.087:.165),i%12?rim:aqua,
      Math.sin(a)*5.23,.027,Math.cos(a)*5.23).rotation.y=a;
  }
  disk(1.57,.116,rock,.048,12);disk(1.51,.056,rim,.116,12);disk(1.47,.09,tile,.176,12);
  band(1.31,.036,aqua,.23);
  const keep=citadel();keep.position.y=.23;keep.scale.setScalar(1.21);group.add(keep);
  // Small ridgelines separate the four approaches.
  const pine=[paint(0x174346),paint(0x28706a),paint(0x205459)];
  const peak=paint(0x567281),snow=paint(0xa9c9ca);
  let seed=8723;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(const s of [-1,1])for(const t of [-1,1]){
    for(let j=0;j<9;j++){
      const d=2.3+rand()*.98,x=s*(d+rand()*.39),z=t*(d+rand()*.39),h=.42+rand()*.95;
      add(new T.ConeGeometry(h*.57,h,5),peak,x,h/2,z);
      add(new T.ConeGeometry(h*.189,h*.33,5),snow,x,h*.84,z);
    }
    for(let j=0;j<41;j++){
      const d=1.58+rand()*1.86,offset=(rand()-.5)*1.38;
      const x=s*(d+offset),z=t*(d-offset),h=.23+rand()*.48;
      if(Math.min(Math.abs(x),Math.abs(z))<1.55)continue;
      add(new T.ConeGeometry(h*.37,h,7),pine[j%3]!,x,h/2,z);
      add(new T.ConeGeometry(h*.28,h*.78,7),pine[(j+1)%3]!,x,h*.8,z);
    }
  }
  paths.forEach(({x,z},i)=>{
    const lane=g.lanes[i]!,a=Math.atan2(x,z);
    const road=lane.active?fire:lane.gates?rim:dim;
    for(const s of [-1,1]){
      add(new T.BoxGeometry(.049,.055,2.42),road,2.59*Math.sin(a)+s*.284*Math.cos(a),.056,
        2.59*Math.cos(a)-s*.284*Math.sin(a)).rotation.y=a;
    }
    for(let j=0;j<11;j++){
      const d=1.55+.202*j;
      add(new T.BoxGeometry(.5,.072,.185),j%2?rock:tile,d*Math.sin(a),.055,d*Math.cos(a)).rotation.y=a;
      if(lane.active&&j%3===1)
        add(new T.ConeGeometry(.157,.204,3),fire,d*Math.sin(a),.128,d*Math.cos(a)).rotation.set(-Math.PI/2,a,0,'YXZ');
    }
    const fort=outpost(lane.alive,lane.towers);fort.position.set(x,.041,z);
    fort.scale.setScalar(.86);group.add(fort);
    const circle=add(new T.TorusGeometry(.802,.045,7,44),i===g.lane?aqua:road,x,.071,z);
    circle.rotation.x=Math.PI/2;
  });
  group.updateMatrixWorld(true);
  // Combine the static pieces once per lane change.
  const result=new T.Group(),batches=new Map<T.Material,T.BufferGeometry[]>(),sources=new Set<T.BufferGeometry>();
  const finishes=new Map<string,T.MeshStandardMaterial>();
  group.traverse(m=>{
    if(!(m instanceof T.Mesh))return;
    sources.add(m.geometry);
    const geom=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();
    geom.applyMatrix4(m.matrixWorld);
    const mat=m.material as T.MeshStandardMaterial;
    const key=[mat.color.getHex(),mat.emissive.getHex(),mat.metalness,mat.roughness].join('/');
    const finish=finishes.get(key)??mat;
    finishes.set(key,finish);
    const batch=batches.get(finish)??[];
    batch.push(geom);batches.set(finish,batch);
  });
  for(const geo of sources)geo.dispose();
  for(const [material,geos] of batches){
    const mesh=new T.Mesh(mergeGeometries(geos),material);
    mesh.castShadow=mesh.receiveShadow=true;result.add(mesh);
    for(const geo of geos)geo.dispose();
  }
  return result;
}

export function mapTable(){
  const renderer=new T.WebGLRenderer({antialias:true,alpha:true});
  renderer.setSize(1200,900,false);
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  const camera=new T.OrthographicCamera(-6.75,6.75,5.0625,-5.0625,.1,60);
  camera.position.set(0,15,13.23);camera.lookAt(0,0,0);
  const scene=new T.Scene(),sun=new T.DirectionalLight(0xffe5bc,2.65);
  sun.position.set(-6,11,4);sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-7,right:7,top:7,bottom:-7});
  sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(1024,1024);
  sun.shadow.bias=-.0004;sun.shadow.normalBias=.012;
  const back=new T.DirectionalLight(0x89caff,1.87);back.position.set(3,5,-5);
  scene.add(sun,back,new T.HemisphereLight(0xc6eaff,0x817796,1.28));
  return {
    paint(target:HTMLElement,g:Campaign){
      const model=board(g);
      scene.add(model);target.prepend(renderer.domElement);renderer.render(scene,camera);
      model.traverse(m=>{if(m instanceof T.Mesh){m.geometry.dispose();m.material.dispose()}});
      scene.remove(model);
    },
    dispose(){sun.shadow.dispose();renderer.dispose();renderer.forceContextLoss()}
  };
}
