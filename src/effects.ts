import * as T from 'three';
import {Defense,colors,type Effect,type Trap} from './defense.js';

function halo(){
  const c=document.createElement('canvas');c.width=c.height=128;
  const g=c.getContext('2d')!,rad=g.createRadialGradient(64,64,0,64,64,64);
  for(const [at,a] of [[0,1],[.09,.85],[.25,.38],[.52,.15],[1,0]] as const)rad.addColorStop(at,'rgba(255,255,255,'+a+')');
  g.fillStyle=rad;g.fillRect(0,0,128,128);
  return new T.CanvasTexture(c);
}
export function createEffects(scene:T.Scene){
  const transform=new T.Object3D(),color=new T.Color();
  const tex=halo();
  const lit=new T.MeshStandardMaterial({metalness:.5,roughness:.54});
  const bright=new T.MeshBasicMaterial({fog:false});
  const glow=new T.MeshBasicMaterial({map:tex,blending:T.AdditiveBlending,depthWrite:false,transparent:true,side:T.DoubleSide});
  function batch(geometry:T.BufferGeometry,mat:T.Material,capacity:number){
    const mesh=new T.InstancedMesh(geometry,mat,capacity);
    mesh.count=0;mesh.frustumCulled=false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(mesh);
    return mesh;
  }
  const blocks=batch(new T.BoxGeometry(),lit,4200);
  const bosses=batch(new T.CylinderGeometry(1,1,1,10),lit,1900);
  const spikes=batch(new T.ConeGeometry(1,1,5),lit,2500);
  const gems=batch(new T.OctahedronGeometry(1),bright,1800);
  const haze=batch(new T.PlaneGeometry(),glow,2400);
  const batches=[blocks,bosses,spikes,gems,haze];
  const draw=(mesh:T.InstancedMesh,c:number,x:number,y:number,z:number,w:number,h:number,d:number,
              rx=0,ry=0,rz=0,strength=1,billboard?:T.Quaternion)=>{
    if(mesh.count>=mesh.instanceMatrix.count)return;
    transform.position.set(x,y,z);transform.scale.set(w,h,d);
    if(billboard)transform.quaternion.copy(billboard);
    else transform.rotation.set(rx,ry,rz);
    transform.updateMatrix();
    mesh.setMatrixAt(mesh.count,transform.matrix);
    mesh.setColorAt(mesh.count++,color.setHex(c).multiplyScalar(strength));
  };
  const ghost=new T.Mesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial({transparent:true,opacity:.22,depthWrite:false}));
  const outline=new T.LineSegments(new T.EdgesGeometry(ghost.geometry),new T.LineBasicMaterial());
  ghost.add(outline);scene.add(ghost);
  const trails:{point:T.Vector3;from:T.Vector3;age:number;duration:number;cue:Effect}[]=[];
  const pos=new T.Vector3(),tip=new T.Vector3();
  const iron=0x31303a,bronze=0xbe7542,gilt=0xe8bc79;
  let view=new T.Quaternion();
  const puff=(c:number,x:number,y:number,z:number,w:number,h:number,p=1)=>
    draw(haze,c,x,y,z,w,h,1,0,0,0,p,view);
  function trapVisual(t:Trap,time:number,preview:boolean){
    const {x,z,kind}=t,shade=colors[kind]!;
    const power=preview?1:t.flash;
    if(kind===3){
      for(const side of [-1,1]){
        const a=side*5.55;
        draw(blocks,iron,a,1.16,z,.68,2.32,1.73);
        for(const y of [.12,1.06,2.14])draw(blocks,bronze,a,y,z,.78,.14,1.85);
        for(const dz of [-.68,.68]){
          draw(blocks,gilt,a-side*.36,1.14,z+dz,.1,2.06,.085);
          for(const y of [.28,1.98])draw(bosses,bronze,a-side*.42,y,z+dz,.1,.09,.1,0,0,1.57);
        }
        for(const y of [.57,1.56])for(const dz of [-.31,.31]){
          draw(bosses,bronze,a-side*.39,y,z+dz,.31,.25,.31,0,0,1.57);
          draw(bosses,iron,a-side*.56,y,z+dz,.235,.27,.235,0,0,1.57);
          draw(gems,shade,a-side*.71,y,z+dz,.05,.105,.105);
          puff(shade,a-side*.74,y,z+dz,.87,.7,.66);
          if(power<=0)continue;
          for(let j=0;j<24;j++){
            const v=(time*1.42+j*.618+y*.8+dz)%1;
            const px=side*(4.87-v*5.4);
            const py=y+.15*Math.sin(35*v+dz*10+time*6)+.06*Math.sin(j);
            const pz=z+dz+.24*Math.sin(24*v+time);
            puff(0x22d820,px,py,pz,1.55,.21+v*.4,Math.min(1,power*3)*.045);
            if(j%3===0)draw(gems,0x7dbd46,px,py,pz,.12,.012,.013,0,.2*Math.sin(j),0,.57);
          }
        }
      }
      return;
    }
    draw(blocks,iron,x,.044,z,1.8,.088,1.93);
    for(const dir of [-1,1]){
      draw(blocks,bronze,x+dir*.838,.11,z,.12,.13,1.92);
      draw(blocks,bronze,x,.11,z+dir*.89,1.83,.14,.12);
      for(const d of [-1,1])draw(bosses,gilt,x+dir*.8,.18,z+d*.82,.074,.065,.074);
    }
    for(let i=-2;i<=2;i++){
      draw(blocks,0x665858,x+i*.3,.096,z,.09,.06,1.66);
      draw(blocks,0x7d6960,x,.098,z+i*.32,1.62,.05,.072);
    }
    if(kind===2){
      const h=.125+.98*Math.min(1,power*3)*(preview?.13:1);
      for(let i=0;i<16;i++)draw(spikes,0xb7b7bc,x+(i%4-1.5)*.38,.1+h*.5,z+(Math.floor(i/4)-1.5)*.4,.106,h,.106);
    }else{
      for(let i=0;i<6;i++){
        const p=(i+time*.53)*Math.PI/3;
        draw(gems,shade,x+.56*Math.cos(p),.17,z+.56*Math.sin(p),.05,.03,.14,0,-p,0);
      }
      draw(haze,shade,x,.2,z,2.5,2.5,1,-1.57,0,0,.65);
      if(power>0)for(let i=0;i<35;i++){
        const a=i*2.4+time*5,v=(time*1.5+i*.381)%1;
        const radius=kind===4?(1-v)*2.6:.86;
        const px=x+radius*Math.cos(a),pz=z+radius*Math.sin(a);
        puff(shade,px,.16+v*1.6,pz,.65,kind===4?.85:1.8,(1-v)*Math.min(1,power*4));
        draw(gems,kind===4?0xd38aff:0xffc545,px,v*1.8,pz,.034,.19,.03,0,a,kind===4?1.3:.1);
      }
    }
  }
  function emit(cue:Effect,origin:T.Object3D){
    if(cue.kind==='wave'||cue.kind==='end'||cue.kind==='trigger')return;
    const point=new T.Vector3(cue.x,cue.kind==='place'?.2:1.08,cue.z);
    const shot=cue.kind==='bolt'||cue.kind==='ally';
    const from=shot?origin.getWorldPosition(new T.Vector3()):point;
    trails.push({point,from,cue,age:0,duration:shot?.18:cue.kind==='ice'?.64:.42});
  }
  function update(game:Defense,camera:T.Camera,muzzle:T.Object3D,time:number,delta:number,cell:Trap|null){
    view.copy(camera.quaternion);
    for(const b of batches)b.count=0;
    for(const t of game.traps)trapVisual(t,time,game.phase==='ready'&&t.kind===3);
    ghost.visible=!!cell;
    if(cell){
      ghost.position.set(cell.x,.12,cell.z);ghost.scale.set(cell.kind===3?10:1.84,.12,1.99);
      ghost.material.color.setHex(game.invalid(cell)?0xff3410:0x44ffcf);
      outline.material.color.copy(ghost.material.color);
    }
    const u=muzzle.getWorldPosition(tip);
    const charge=1+game.hero.attack*.55+Math.sin(time*4)*.09;
    const tint=game.slot===1?0x23bdff:0xc21bff;
    puff(tint,u.x,u.y,u.z,1.42*charge,1.42*charge,1.62);
    puff(0xfa9cff,u.x,u.y,u.z,.66*charge,.66*charge,1.9);
    draw(gems,0xfffaff,u.x,u.y,u.z,.088*charge,.148*charge,.09*charge,0,time*4,0);
    for(let i=0;i<22;i++){
      const a=time*4+i*2.4,v=.18+.16*Math.sin(time+i);
      draw(gems,tint,u.x+v*Math.cos(a),u.y+v*Math.sin(a),u.z+.2*Math.cos(2*a),.012,.023,.01,0,0,a,1.8);
    }
    // The rift lives at the rear of the lane.
    puff(0x267dff,0,1.4,5,5,6,1.5);
    for(let i=0;i<46;i++){
      const a=i*.1366+time*.45;
      draw(gems,0x67e6ff,Math.sin(a)*1.55,1.65+Math.cos(a)*1.68,4.9+.1*Math.sin(a*5),.054,.14,.06,0,0,-a,1);
    }
    for(const e of game.enemies)if(e.frozen>0){
      puff(0x6effff,e.x,1,e.z,1.8,2.5,.7);
      for(let i=0;i<6;i++)draw(gems,0x68cfff,e.x+.43*Math.cos(i),.5,e.z+.4*Math.sin(i),.15,.58,.12,.4*Math.sin(i),0,-.42*Math.cos(i));
    }
    for(let i=trails.length-1;i>=0;i--){
      const f=trails[i]!,p=f.age/f.duration;
      if(p>=1){trails.splice(i,1);continue;}
      const c=colors[f.cue.slot]!;
      if(f.from!==f.point){
        for(let j=0;j<11;j++){
          pos.lerpVectors(f.from,f.point,Math.max(0,Math.min(1,p*1.6)-j*.045));
          const diameter=(1-j/12)*(1-p*.5);
          puff(c,pos.x,pos.y,pos.z,diameter,diameter,.85);
          if(j===0)puff(0xffffff,pos.x,pos.y,pos.z,.32,.32,1.85);
        }
      }else{
        const {x,y,z}=f.point,ice=f.cue.kind==='ice';
        for(let j=0;j<(ice?34:11);j++){
          const a=j*2.4,r=(ice?3.8:.9)*Math.sqrt(p);
          const px=x+Math.cos(a)*r,py=ice?.35:y+p*(j%5-1)-p*p*1.4,pz=z+r*Math.sin(a);
          draw(gems,c,px,py,pz,.06*(1-p),ice?.65:.145,.04,0,a,ice?.24:a,1.45);
          puff(c,px,py,pz,.68,ice?1.65:.55,(1-p)*.68);
        }
      }
      f.age+=delta;
    }
    for(const b of batches){b.instanceMatrix.needsUpdate=true;if(b.instanceColor)b.instanceColor.needsUpdate=true;}
  }
  return {update,emit,dispose(){
    for(const b of batches){b.geometry.dispose();b.dispose();scene.remove(b);}
    for(const m of [ghost,outline]){m.geometry.dispose();m.material.dispose();}
    scene.remove(ghost);glow.dispose();tex.dispose();lit.dispose();bright.dispose();
  }};
}
