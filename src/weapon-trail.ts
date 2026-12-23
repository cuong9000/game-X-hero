import * as T from 'three';

// Keep the strip in world space. It must not follow the player after contact.
export function weaponTrail(scene:T.Scene){
  const group=new T.Group();
  scene.add(group);
  const material=new T.MeshBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,
    depthWrite:false,side:T.DoubleSide,forceSinglePass:true});
  const count=12,mesh=new T.BufferGeometry(),positions=new T.BufferAttribute(new Float32Array(count*6),3);
  const tint=new T.BufferAttribute(new Float32Array(count*8),4);
  const indices=[];
  for(let i=0;i<count-1;i++){
    const k=i*2;
    indices.push(k,k+1,k+2,k+1,k+3,k+2);
  }
  mesh.setIndex(indices);mesh.setAttribute('position',positions);mesh.setAttribute('color',tint);
  const ribbon=new T.Mesh(mesh,material);
  ribbon.frustumCulled=false;
  const flecks=new T.InstancedMesh(new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({color:0xffbd48,transparent:true,depthWrite:false,blending:T.AdditiveBlending}),24);
  flecks.frustumCulled=false;
  group.add(ribbon,flecks);group.visible=false;
  const sample=new T.Vector3(),origin=new T.Vector3(),scratch=new T.Object3D();
  const history=Array.from({length:count},()=>({point:new T.Vector3(),time:-1}));
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  let start=-Infinity,last=-Infinity;
  function hide(){
    group.visible=false;
    last=start=-Infinity;
    for(const h of history)h.time=-Infinity;
  }
  function update(time:number,tip:T.Object3D,hit:{x:number;z:number}|undefined,charge:number,tone:number){
    if(reduced.matches){hide();return}
    tip.getWorldPosition(sample);
    if(time<last||sample.distanceToSquared(history[0]!.point)>16)hide();
    if(hit){
      start=time;
      flecks.material.color.setHex(tone);
      origin.set(hit.x,1.21,hit.z);
    }
    const age=time-start;
    group.visible=charge>0||age<.39;
    if(!group.visible)return;
    // Wind-up can start before the first impact, including after a swap.
    material.color.setHex(tone);
    if(last<time-.22){
      for(const h of history){h.point.copy(sample);h.time=-Infinity}
    }
    last=time;
    const h=history.pop()!;
    h.point.copy(sample);h.time=time;history.unshift(h);
    ribbon.visible=age<.27||charge>0;
    const fade=age<.27?1-age/.27:charge*.46;
    for(let i=0;i<count;i++){
      const v=history[i]!,intensity=Math.max(0,1-(time-v.time)/.155)*fade;
      const p=v.point,k=2*i;
      positions.setXYZ(k,p.x-.055*intensity,p.y+.08*intensity,p.z);
      positions.setXYZ(k+1,p.x+.055*intensity,p.y-.08*intensity,p.z);
      tint.setXYZW(k,1,.9,.72,intensity*.88);
      tint.setXYZW(k+1,1,.62,.36,intensity*.15);
    }
    positions.needsUpdate=tint.needsUpdate=true;
    flecks.visible=age<.39;
    if(!flecks.visible)return;
    flecks.material.opacity=1-(age/.39)**2;
    for(let i=0;i<24;i++){
      const a=i*2.4,v=1.4+i%5*.69;
      scratch.position.copy(origin);
      scratch.position.x+=Math.sin(a)*age*v;
      scratch.position.z+=Math.cos(a)*age*v;
      scratch.position.y+=age*(i%7-1.4)-6*age*age;
      scratch.rotation.set(a,0,age*6+i);
      scratch.scale.set(.019,.11*(1-age/.39)+.019,.019);
      scratch.updateMatrix();flecks.setMatrixAt(i,scratch.matrix);
    }
    flecks.instanceMatrix.needsUpdate=true;
  }
  return {update,hide,dispose(){
    group.removeFromParent();flecks.dispose();flecks.geometry.dispose();flecks.material.dispose();
    mesh.dispose();material.dispose();
  }};
}
