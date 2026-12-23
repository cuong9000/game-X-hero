import * as T from 'three';
import type {Point} from './actor-forge.js';

export function proportions(id:string,riding:boolean){
  const stout=['Hmkg','H008','Npbm'].includes(id);
  const monster=['Otch','Udre','Nplh','Nklj','O00B','Nbst'].includes(id);
  const narrow=['Hjai','Hblm','H009','Hvwd','Emoo','Oshd','H007','H000','N00W'].includes(id);
  const width=riding?.78:monster?.91:stout?.88:narrow?.704:.77;
  const depth=stout||monster?.89:.78;
  const face=stout||monster?.69:riding?.52:.545;
  const waist=stout?.713:riding?.69:monster?.854:.93;
  const torso=riding?.92:stout?.97:1.01;
  const chin=waist+.889*torso;
  const height=(y:number)=>y<.69?y*waist/.69:waist+(y-.69)*torso;

  // Warp the rest mesh and joint origins together. Equipment stays rigid in
  // grip space and saddle/hoof coordinates stay in mount space.
  return (geometry:T.BufferGeometry,bind:Point[],names:{name:string}[],riderBones:number)=>{
    const pos=geometry.getAttribute('position'),joints=geometry.getAttribute('skinIndex');
    const shift=riding?.31:0;
    const mapping=bind.slice(0,riderBones).map(([x,y,z],index)=>{
      const name=names[index]!.name;
      const head=name==='head',hand=name.startsWith('hand');
      const w=riding&&/^(shin|boot|thigh)/.test(name)?1:width;
      const target:Point=[x*w,shift+(head?chin:height(y-shift)),z*depth];
      bind[index]=target;
      return {head,hand,w,target,x,y:y-shift,z};
    });
    const angle=-.09,c=Math.cos(angle),s=Math.sin(angle);
    for(let i=0;i<pos.count;i++){
      const joint=mapping[joints.getX(i)];
      if(!joint)continue;
      const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
      const {head,hand,w,target}=joint;
      if(head){
        const dy=(y-joint.y)*face,dz=(z-joint.z)*face;
        pos.setXYZ(i,x*face,target[1]+dy*c-dz*s,target[2]+dy*s+dz*c);
      }else if(hand){
        pos.setXYZ(i,target[0]+(x-joint.x)*.82,target[1]+(y-joint.y)*.94,target[2]+(z-joint.z)*.88);
      }else pos.setXYZ(i,x*w,height(y)+shift,z*depth);
    }
    geometry.computeBoundingSphere();
  };
}

// Smooth adjacent faces only within a bevel angle, keeping blade and cut-gem edges sharp.
export function polish(geo:T.BufferGeometry){
  geo.computeVertexNormals();
  const pos=geo.getAttribute('position'),normal=geo.getAttribute('normal');
  const source=normal.array.slice(),last=new Map<number,number>(),next=new Int32Array(pos.count);
  for(let i=0;i<pos.count;i++){
    const hash=(Math.round(pos.getX(i)*10000)*65536+Math.round(pos.getY(i)*10000))*65536+Math.round(pos.getZ(i)*10000);
    next[i]=last.get(hash)??-1;
    last.set(hash,i);
  }
  for(const start of last.values()){
    for(let i=start;i>=0;i=next[i]!){
      const a=source[i*3]!,b=source[i*3+1]!,c=source[i*3+2]!;
      let nx=a,ny=b,nz=c;
      for(let j=start;j>=0;j=next[j]!){
        if(i===j)continue;
        const x=source[3*j]!,y=source[3*j+1]!,z=source[3*j+2]!;
        if(x*a+y*b+z*c>.537){nx+=x;ny+=y;nz+=z;}
      }
      const scale=1/(Math.sqrt(nx*nx+ny*ny+nz*nz)||1);
      normal.setXYZ(i,nx*scale,ny*scale,nz*scale);
    }
  }
}
