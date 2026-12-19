import * as T from 'three';
import type {Battle} from './battle.js';
import {unitsPerMetre} from './range.js';

type Pulse=Battle['areas'][number];
const tau=Math.PI*2;
const clamp=(x:number)=>Math.min(1,Math.max(0,x));
const fract=(x:number)=>x-Math.floor(x);
const ivory=0xfff6cd,ice=0xa2f8ff,ember=0xff762a;

/** Continuous spell fields are evaluated directly from the live pulse, so
 * channels vanish on cancellation and ground casts retain their own clock.
 * Dark facets stay legible against snow. Only the cores use additive light. */
export function spellZones(scene:T.Object3D){
  const facets=new T.MeshBasicMaterial({transparent:true,depthWrite:false,vertexColors:true,opacity:.88});
  const glow=new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false});
  const color=new T.Color(),shape=new T.Object3D();
  const start=new T.Vector3(),end=new T.Vector3(),axis=new T.Vector3(0,1,0);
  function pool(geometry:T.BufferGeometry,material:T.Material,size:number){
    if(material===facets){
      const normal=geometry.getAttribute('normal');
      const tint=new T.BufferAttribute(new Float32Array(normal.count*3),3);
      for(let i=0;i<normal.count;i++){
        const value=.7+.26*normal.getY(i)-.16*normal.getX(i);
        tint.setXYZ(i,value,value,value);
      }
      geometry.setAttribute('color',tint);
    }
    const mesh=new T.InstancedMesh(geometry,material,size);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.setColorAt(0,color);
    mesh.instanceColor!.setUsage(T.DynamicDrawUsage);
    mesh.frustumCulled=false;
    mesh.visible=false;
    mesh.renderOrder=material===facets?1:2;
    scene.add(mesh);
    return mesh;
  }
  const shard=pool(new T.OctahedronGeometry(1),facets,420);
  const rock=pool(new T.IcosahedronGeometry(1),facets,256);
  const rod=pool(new T.CylinderGeometry(1,1,1,5,1,true),facets,420);
  const ray=pool(new T.CylinderGeometry(.25,1,1,5,1,true),glow,640);
  const batches=[shard,rock,rod,ray];
  let muted=false,px=0,pz=0,backX=0,backZ=0;
  function emit(batch:T.InstancedMesh,ink:number,energy:number){
    if(batch.count>=batch.instanceMatrix.count||energy<.001)return;
    shape.updateMatrix();
    batch.setMatrixAt(batch.count,shape.matrix);
    batch.setColorAt(batch.count++,color.setHex(ink).multiplyScalar(energy));
  }
  function solid(mesh:T.InstancedMesh,x:number,y:number,z:number,w:number,h:number,d:number,
                 tint:number,roll=0,yaw=0,pitch=0){
    if(w<.001||h<.001||d<.001)return;
    shape.position.set(x,y,z);
    shape.rotation.set(pitch,yaw,roll,'YXZ');
    shape.scale.set(w,h,d);
    emit(mesh,tint,1);
  }
  function streak(mesh:T.InstancedMesh,x:number,y:number,z:number,u:number,v:number,w:number,
                  width:number,tint:number,power=1){
    start.set(x,y,z);end.set(u,v,w);
    shape.position.lerpVectors(start,end,.5);
    end.sub(start);
    const len=end.length();
    if(len<.001||width<.001)return;
    shape.quaternion.setFromUnitVectors(axis,end.multiplyScalar(1/len));
    shape.scale.set(width,len,width);
    emit(mesh,tint,power);
  }
  // Keep the strip behind the player free of foreground projectiles.
  function clear(x:number,z:number){
    const dx=x-px,dz=z-pz;
    return dx*backX+dz*backZ<-.7||Math.abs(dx*backZ-dz*backX)>1.1;
  }
  function mark(x:number,z:number,size:number,tint:number,tilt:number){
    const a=Math.sin(tilt)*size,b=Math.cos(tilt)*size;
    streak(rod,x-a,.045,z-b,x+a,.045,z+b,.024,tint);
    streak(ray,x-b,.065,z+a,x+b,.065,z-a,.043,tint,muted?.28:.72);
  }
  function discharge(x:number,z:number,u:number,chaos:boolean,clock:number){
    const tint=chaos?0xae8bff:0x57bfff;
    if(!chaos)for(let i=0;i<4;i++){
      const y=fract(u+i*.217)*4.3;
      const dx=x+.62*Math.sin(i*2.1)+.21*y,dz=z+.59*Math.cos(i*2.1);
      streak(ray,dx,y,dz,dx+.132,y+.63,dz,.024,ice,.55);
    }
    if(u<.7&&!muted)return;
    const q=muted?0:Math.floor(clock*14);
    let ox=x,oz=z;
    for(let i=1;i<=8;i++){
      const y=i*.73,amp=Math.min(.5,i*.18);
      const dx=x+amp*Math.sin(q+i*5.1)+y*.13,dz=z+amp*Math.cos(q*2+i*4.5);
      streak(rod,ox,y-.73,oz,dx,y,dz,.039,tint);
      streak(ray,ox,y-.73,oz,dx,y,dz,.067,ice,muted?.25:.85);
      if(i===4||i===6)streak(ray,dx,y,dz,dx+(i===4?.8:-.8),y-.95,dz-.34,.031,tint);
      ox=dx;oz=dz;
    }
  }
  function fissure(x:number,z:number,r:number,a:number,u:number,impale:boolean){
    const dx=Math.cos(a),dz=Math.sin(a);
    let ox=x+dx*.64,oz=z+dz*.64;
    for(let j=1;j<=5;j++){
      const l=j*r*.185,side=.18*Math.sin(a*13+j*2.83);
      const tx=x+dx*l+dz*side,tz=z+dz*l-dx*side;
      const t=clamp(u*1.62-j*.13),rise=Math.sin(Math.PI*t);
      streak(rod,ox,.047,oz,tx,.047,tz,.044,impale?0x35283f:0x492624);
      streak(ray,ox,.08,oz,tx,.08,tz,.053,impale?0x53ffd0:ember,.24+rise);
      if(clear(tx,tz)){
        const h=rise*(impale?1.1:.43)*(.86+.14*Math.sin(j+a));
        solid(impale?shard:rock,tx,h*.62,tz,.24,h,.28,impale?0x806798:0x935538,.32,-a);
        streak(ray,tx,.06,tz,tx-.36*h*dx,h*1.7,tz-.36*h*dz,.053,impale?ice:ivory,rise);
      }
      ox=tx;oz=tz;
    }
  }
  function swarm(p:Pulse,r:number,time:number,gargoyle:boolean){
    const size=gargoyle?.225:.12,tint=gargoyle?0xbc7efa:0x74ffb6;
    for(let i=0;i<(muted?6:22);i++){
      const t=i*2.399+time*(i%2?.95:-1.16);
      const radius=r*(.48+.35*Math.sin(time*2.1+i*5.2));
      const x=p.point.x+radius*Math.cos(t),z=p.point.z+radius*Math.sin(t);
      if(!clear(x,z))continue;
      const y=1.4+.66*Math.sin(t*4+i),lift=size*Math.sin(22*time+i);
      const yaw=-t+(i%2?Math.PI:0);
      solid(shard,x,y,z,size*.63,size*.58,size*1.64,0x37224e,0,yaw);
      for(let s=-1;s<=1;s+=2){
        const dx=s*size*Math.cos(yaw),dz=-s*size*Math.sin(yaw);
        solid(shard,x+dx,y+lift*.56,z+dz,size*1.2,size*.19,size*.67,tint,s*lift/size*.57,yaw);
      }
      streak(ray,x,y,z,x-.69*Math.sin(yaw),y-.06,z-.69*Math.cos(yaw),.073,tint,.72);
    }
  }
  function herd(p:Pulse,r:number,beat:number){
    // Ghostly horned beasts cross parallel chords of the target footprint.
    for(let i=0;i<(muted?3:8);i++){
      const t=fract(beat+i*.39),k=clamp(Math.min(t,1-t)*7);
      const x=p.point.x+r*.79*Math.sin(2.4*i);
      const z=p.point.z+(1-2*t)*Math.sqrt(Math.max(0,r*r-(x-p.point.x)**2));
      if(!clear(x,z)||k<.1)continue;
      const stride=Math.sin(t*35+i);
      const y=(.72+.093*Math.abs(stride))*k;
      solid(rock,x,y,z,.42*k,.4*k,.72*k,0xbc7041);
      solid(rock,x,y+.16*k,z-.52*k,.32*k,.33*k,.36*k,0xdf9758);
      for(let s=-1;s<=1;s+=2){
        streak(ray,x+s*.16*k,y+.16*k,z-.52*k,x+s*.58*k,y+.72*k,z-.78*k,.139*k,ivory);
        for(let j=-1;j<=1;j+=2){
          const fz=z+.38*j*k;
          streak(rod,x+.24*s*k,y,fz,x+.24*s*k,.065,fz+stride*.27*s*j*k,.09*k,0x854331);
        }
        streak(ray,x+.28*s*k,y,z,x+.28*s*k,.24*k,z+1.65*k,.139*k,ember,.67);
      }
    }
  }
  function rain(code:string,x:number,z:number,u:number,angle:number){
    const cold=code==='AHbz'||code==='A006'||code==='A022';
    const lunar=code==='AEsf'||code==='A02G',death=code==='A03P';
    const rocket=code==='A02T'||code==='A013',oil=code==='A02S';
    const tint=cold?0x55bcff:lunar?0x9b80ff:death?0x61e49d:oil?0xff4e1c:ember;
    const light=cold?ice:lunar?0xf2faff:death?0xa0ffce:ivory;
    const f=clamp((u-.08)/.76),height=5.8*(1-f*f);
    const drift=code==='AHbz'?-.39:code==='A022'?.05:rocket?.48:lunar?-.135:.24;
    const tx=x+height*drift,y=height+.105;
    const size=(code==='A00X'||code==='A03O'?.39:oil?.16:.21)*clamp(f*6)*clamp((1-u)*7);
    mark(x,z,.19+.3*f,tint,angle);
    if(cold){
      solid(shard,tx,y,z,size,size*3.14,size,tint,-Math.atan(drift));
      solid(shard,tx+.078,y,z,size*.6,size*2.42,size*.7,light,-Math.atan(drift));
    }else if(lunar||death){
      solid(shard,tx,y,z,size*.68,size*2.67,size*.68,light,angle);
      solid(shard,tx,y,z,size*1.83,size*.47,size*1.83,tint,angle);
    }else if(rocket){
      const ex=tx+.48*drift;
      streak(rod,tx,y,z,ex,y+.48,z,size*.55,0x484352);
      streak(rod,tx,y,z,tx+.13*drift,y+.13,z,size*.59,0xff5528);
      for(let s=-1;s<=1;s+=2)solid(shard,ex+s*size*.53,y+.41,z,size*.41,size*.86,size*.24,0xb44639,-s*.56);
    }else solid(rock,tx,y,z,size,size,size,oil?0x621e15:0xf1511a,u*5,angle);
    const trail=lunar?3.7:rocket?2.5:1.64;
    streak(ray,tx,y,z,tx+trail*drift,y+trail,z,size*.74,tint,.94);
    streak(ray,tx,y,z,tx+drift,y+1,z,size*.46,light,.94);
    if(u>.77){
      const t=(u-.77)/.23;
      for(let j=0;j<5;j++){
        const a=angle+j*tau/5,d=Math.sqrt(t)*.9,h=4*t*(1-t)*(.4+j*.09);
        const dx=x+d*Math.cos(a),dz=z+d*Math.sin(a);
        solid(shard,dx,h,dz,.09*(1-t),.28*(1-t),.09*(1-t),j%2?light:tint,.61,-a);
      }
    }
  }
  function update(b:Battle,time:number,reduced:boolean){
    muted=reduced;
    const clock=reduced?0:time;
    px=b.player.x;pz=b.player.z;
    backX=Math.sin(b.player.yaw);backZ=Math.cos(b.player.yaw);
    glow.opacity=reduced?.45:1;
    for(let i=0;i<batches.length;i++)batches[i]!.count=0;
    let budget=8;
    for(let n=b.areas.length-1;n>=0&&budget>0;n--){
      const p=b.areas[n]!;
      if(p.hostile||p.left<=0||p.skill?.kind!=='storm'||(p.follow&&(!b.hero.alive||b.hero.id!==p.caster)))continue;
      budget--;
      const code=p.skill.code,r=p.area/unitsPerMetre;
      // Group rapid salvos so a 150ms tick never flashes the whole sky.
      const stride=Math.max(1,Math.ceil(.56/p.every));
      const beat=reduced?.54:-(p.left-1+clamp(p.next/p.every))/stride;
      if(code==='AUls'||code==='A03G'){swarm(p,r,clock,code==='A03G');continue;}
      if(code==='Arsp'){herd(p,r,beat);continue;}
      const quake=code==='AOeq'||code==='A00Q';
      const storm=code==='A01M'||code==='ANmo'||code==='A02U';
      const count=reduced?3:quake?6:storm?8:12;
      for(let i=0;i<count;i++){
        if(quake){
          fissure(p.point.x,p.point.z,r,i*tau/count+.103,fract(beat+i*.059),code==='A00Q');
          continue;
        }
        const cursor=beat+i*.381966;
        const a=i*2.4+Math.floor(cursor)*1.78;
        const d=r*(i===0?0:.21+.67*fract(i*.687));
        const x=p.point.x+d*Math.cos(a),z=p.point.z+d*Math.sin(a);
        if(!clear(x,z))continue;
        if(storm){
          mark(x,z,.41,ice,a);
          discharge(x,z,fract(cursor),code==='A02U',clock);
        }else rain(code,x,z,fract(cursor),a);
      }
    }
    for(let i=0;i<batches.length;i++){
      const mesh=batches[i]!;
      mesh.visible=mesh.count>0;
      if(!mesh.visible)continue;
      mesh.instanceMatrix.needsUpdate=true;
      mesh.instanceColor!.needsUpdate=true;
    }
  }
  function dispose(){
    for(const mesh of batches){mesh.removeFromParent();mesh.geometry.dispose();mesh.dispose();}
    glow.dispose();facets.dispose();
  }
  return {update,dispose};
}
