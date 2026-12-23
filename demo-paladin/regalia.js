import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Both pieces are authored around the palm. A positive Z normal points at the viewer.
export function regalia(steel, gold, blue, leather) {
  const gem = new T.MeshStandardMaterial({
    color:0x257bcc, metalness:.28, roughness:.17, emissive:0x093f75, emissiveIntensity:1.2
  });
  const gunmetal = steel.clone();
  gunmetal.color.multiplyScalar(.28);
  const batches = new Map();
  const pi = Math.PI;
  function add(mat, geometry, x=0, y=0, z=0) {
    geometry.translate(x,y,z);
    if (!batches.has(mat)) batches.set(mat,[]);
    batches.get(mat).push(geometry.index ? geometry.toNonIndexed() : geometry);
  }
  function assemble(name) {
    const piece = new T.Group();
    piece.name = name;
    for(const [mat, parts] of batches) {
      const mesh = new T.Mesh(mergeGeometries(parts),mat);
      mesh.castShadow = mesh.receiveShadow = true;
      piece.add(mesh);
    }
    batches.clear();
    return piece;
  }
  function turned(mat, profile, n=16, across=false, y=0) {
    const g = new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),n);
    g.rotateY(pi/n);
    if (across) g.rotateZ(-pi/2);
    add(mat,g,0,y);
  }
  function disk(mat, radius, depth, z, y) {
    add(mat,new T.CylinderGeometry(radius*.93,radius,depth,24).rotateX(pi/2),0,y,z);
  }
  function wire(mat,r,t,z,y) {
    add(mat,new T.TorusGeometry(r,t,6,40),0,y,z);
  }
  function pin(mat,r,x,y,z) {
    add(mat,new T.SphereGeometry(r,8,5).scale(1,1,.68),x,y,z);
  }
  function jewel(r,y,z) {
    disk(gold,r*1.16,r*.28,z,y);
    wire(gold,r,.095*r,z+.12*r,y);
    add(gem,new T.OctahedronGeometry(r,1).scale(.97,1.09,.65),0,y,z+.11*r);
  }

  // Shield shell. Rings follow the same convex mould as the face and the ornament.
  const crown = (x,y)=>.172-.68*x*x-.082*y*y;
  const half = [[0,.525],[.063,.493],[.19,.456],[.302,.456],[.335,.409],
    [.328,.266],[.309,.08],[.268,-.102],[.208,-.245],[.125,-.37],[0,-.525]];
  const contour = [...half,...half.slice(1,-1).reverse().map(([x,y])=>[-x,y])];
  function sheet(mat,s0,d0,s1,d1) {
    const points=[],uv=[],idx=[];
    for(let i=0;i<contour.length;i++) {
      const [a,b]=contour[i];
      for(const [scale,offset] of [[s0,d0],[s1,d1]]) {
        const x=scale*a,y=scale*b;
        points.push(x,y,crown(x,y)+offset);
        uv.push(x+.5,y+.525);
      }
      const j=2*i,k=(j+2)%(2*contour.length);
      idx.push(j,j+1,k, k,j+1,k+1);
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(points,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(idx);
    g.computeVertexNormals();
    add(mat,g);
  }
  for(let i=0;i<16;i++){
    sheet(blue,1-i/16,0,1-(i+1)/16,0);
    sheet(leather,i/16,-.028,(i+1)/16,-.028);
  }
  sheet(steel,1,-.028,1,.009);
  sheet(steel,1,.009,.985,.019);
  sheet(gold,.985,.019,.959,.019);
  sheet(gold,.959,.019,.949,.011);
  sheet(gunmetal,.949,.011,.872,.011);
  sheet(gold,.872,.011,.861,.015);
  sheet(gold,.861,.015,.847,.008);
  sheet(gold,.847,.008,.847,0);
  sheet(gold,.816,.004,.809,.004);
  for(let i=0;i<contour.length;i++) {
    const [ax,ay]=contour[i], [bx,by]=contour[(i+1)%contour.length];
    const n=Math.ceil(Math.hypot(ax-bx,ay-by)/.109);
    for(let j=0;j<n;j++) {
      const x=.91*(ax+(bx-ax)*j/n), y=.91*(ay+(by-ay)*j/n);
      pin(gold,.009,x,y,crown(x,y)+.011);
    }
  }
  // Faceted chasing. Four triangular planes meet along a bright central fold.
  function plume(mat,x,y,u,v,width,h,surface) {
    const dx=u-x,dy=v-y,k=width/Math.hypot(dx,dy);
    const m=x+.29*dx,n=y+.29*dy;
    const outline=[[x,y],[m+dy*k,n-dx*k],[u,v],[m-dy*k,n+dx*k]];
    const pos=[],uv=[];
    for(let i=0;i<4;i++){
      for(const [a,b,lift=0] of [outline[i],outline[(i+1)%4],[m,n,h]]) {
        pos.push(a,b,surface(a,b)+lift);
        uv.push(.5+a,.5+b);
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.computeVertexNormals();
    add(mat,geo);
  }
  const field=(x,y)=>crown(x,y)+.006;
  const cy=.075;
  for (let i=0;i<16;i++) {
    const a=i*pi/8, x=Math.sin(a),y=Math.cos(a);
    const span=i===0?.35:i===8?.493:i%4===0?.245:i%2===0?.225:.167;
    plume(i%2?steel:gold,x*.083,cy+y*.083,x*span,cy+y*span,i%2?.013:.028,.022,field);
  }
  for(const s of [-1,1]) {
    plume(gold,s*.052,.263,s*.221,.35,.018,.009,field);
    plume(steel,s*.076,.243,s*.231,.316,.012,.008,field);
    plume(gold,s*.043,-.186,s*.133,-.146,.011,.009,field);
    plume(gold,s*.041,-.171,s*.151,-.112,.013,.009,field);
    plume(gold,s*.038,-.153,s*.165,-.074,.014,.009,field);
  }
  disk(gunmetal,.106,.032,.186,cy);
  wire(gold,.099,.007,.202,cy);
  wire(gold,.078,.003,.204,cy);
  for(let i=0;i<16;i++) pin(steel,.004,Math.sin(i*pi/8)*.088,cy+Math.cos(i*pi/8)*.088,.203);
  jewel(.056,cy,.212);
  for(const s of [-1,1]) {
    add(gunmetal,new T.CylinderGeometry(.022,.022,.15,12).rotateX(pi/2),0,.117*s,.073);
  }
  turned(leather,[[0,-.127],[.022,-.127],[.019,0],[.022,.127],[0,.127]]);
  const shield=assemble('Solar aegis');

  turned(leather,[[0,-.602],[.023,-.602],[.019,-.254],[.024,.098],[.022,.427],[0,.427]]);
  for(let i=0;i<32;i++){
    const r=.021+Math.abs(i-13)*.00019;
    add(gunmetal,new T.TorusGeometry(r,.0016,5,12).rotateX(pi*.475),0,-.564+i*.022);
  }
  turned(steel,[[0,-.634],[.031,-.612],[.04,-.589],[.037,-.573],[.028,-.558],[0,-.558]],10);
  turned(gold,[[.029,-.616],[.042,-.597],[.042,-.583],[.038,-.58]],10);
  for(const y of [-.556,-.223,.124,.282,.358]){
    turned(gold,[[.02,-.013],[.03,-.008],[.031,.007],[.022,.014]],12,false,y);
  }
  turned(steel,[[.023,.138],[.034,.163],[.028,.27],[.04,.297],[.064,.351],[.062,.4]]);
  // Forged octagonal flanges, capped on each end of the striking bar.
  const head=.48;
  turned(gunmetal,[[0,-.22],[.112,-.22],[.116,-.213],[.116,-.177],[.086,-.15],
    [.08,-.085],[.114,-.071],[.114,.071],[.08,.085],[.086,.15],[.116,.177],
    [.116,.213],[.112,.22],[0,.22]],8,true,head);
  for(const s of [-1,1]){
    function collar(mat,profile) {
      const row=profile.map(([r,x])=>[r,x*s]);
      turned(mat,s<0?row.reverse():row,8,true,head);
    }
    collar(steel,[[.11,.17],[.119,.18],[.119,.212],[.108,.224],[0,.224]]);
    collar(gold,[[.087,.145],[.12,.168],[.12,.181],[.113,.186]]);
    collar(steel,[[.086,.077],[.097,.095],[.094,.144],[.088,.15]]);
    collar(gold,[[.113,.047],[.12,.052],[.12,.071],[.097,.094],[.09,.103]]);
    collar(gold,[[.092,.114],[.099,.117],[.099,.124],[.09,.128]]);
    pin(steel,.009,s*.061,head+.071,.111);
    pin(steel,.009,s*.061,head-.071,.111);
  }
  turned(gold,[[.047,.576],[.052,.59],[.033,.603],[0,.631]],8);
  disk(blue,.08,.022,.111,head);
  wire(gold,.076,.005,.122,head);
  for(let i=0;i<8;i++){
    const a=i*pi/4,r=i%2?.066:.095;
    plume(gold,0,head,r*Math.sin(a),head+r*Math.cos(a),.014,.013,()=>.124);
  }
  jewel(.031,head,.136);
  const hammer=assemble('Dawn maul');
  return {shield,hammer};
}
