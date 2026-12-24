import * as T from 'three';

export function arenaModel(id:number){
  const root=new T.Group();
  const color=[0xad70ff,0xff5948,0x24f9b0,0x49dbff][id-4]!;
  const stone=new T.MeshStandardMaterial({color:0x374264,flatShading:true});
  const gold=new T.MeshStandardMaterial({color:0xffb453,metalness:.48,roughness:.32});
  const glow=new T.MeshBasicMaterial({color});
  const crystal=new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.33,flatShading:true});
  function put(geo:T.BufferGeometry,m:T.Material,x:number,y:number,z:number){
    const o=new T.Mesh(geo,m);o.position.set(x,y,z);root.add(o);return o;
  }
  for(let j=0;j<5;j++){
    const r=1.55-j*.093;
    put(new T.CylinderGeometry(r,r+.04,j%2?.045:.14,12),[stone,gold,stone,glow,stone][j]!,0,j*.09,0);
  }
  const lamp=new T.PointLight(color,6,4);lamp.position.set(0,1.2,.25);root.add(lamp);
  function shard(x:number,y:number,z:number,h:number,w:number){
    const o=put(new T.OctahedronGeometry(),crystal,x,y,z);o.scale.set(w,h,w);return o;
  }
  const n=id===5?8:6;
  for(let i=0;i<n;i++){
    const a=2*Math.PI*i/n,x=Math.sin(a),z=Math.cos(a);
    put(new T.CylinderGeometry(.1,.16,.2,6),x?gold:stone,x,.51,z);
    shard(x,.89,z,id===7?.58-.32*z:.28,.12).rotation.z=-x*.28;
  }
  if(id===4||id===5){
    const mirror=new T.MeshStandardMaterial({color:0x291350,metalness:.6,roughness:.2,side:T.DoubleSide});
    put(new T.CircleGeometry(.89,48),mirror,0,1.56,0);
    for(const r of [.78,.88,1.01])put(new T.TorusGeometry(r,r===.88?.075:.018,8,48),r===.88?gold:glow,0,1.56,0);
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      shard(Math.sin(a),1.56+Math.cos(a),0,.21,.1).rotation.z=-a;
    }
    shard(0,1.56,.22,.59,.33);
    put(new T.TorusGeometry(.44,.025,6,4),gold,0,1.56,.24);
  }else{
    // Horned guardian mask above the altar.
    put(new T.DodecahedronGeometry(.72),id===6?gold:crystal,0,1.52,0).scale.y=1.15;
    for(const d of [-1,1]){
      put(new T.ConeGeometry(.23,1.18,6),id===6?gold:crystal,d*.67,2.17,0).rotation.z=-d*.48;
      put(new T.BoxGeometry(.48,.19,.18),stone,d*.29,1.63,.58).rotation.z=d*.31;
      put(new T.BoxGeometry(.29,.07,.19),glow,d*.26,1.6,.59).rotation.z=d*.31;
      put(new T.ConeGeometry(.12,.52,5),gold,d*.34,1.15,.5).rotation.z=Math.PI;
    }
    shard(0,1.96,.58,.34,.16);
    shard(0,1.35,.67,.3,.18);
  }
  return root;
}
