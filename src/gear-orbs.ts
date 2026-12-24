import * as T from 'three';

// Mineral veins flow in object space, so the core turns with its setting.
export function orb(code:string){
  const fire=code==='ofir',storm=code==='oli2';
  const group=new T.Group();
  const core=new T.MeshStandardMaterial({metalness:.34,roughness:.145});
  core.onBeforeCompile=p=>{
    p.uniforms.vein={value:new T.Color(fire?0xff6307:storm?0x23cfff:0xa538ff)};
    p.uniforms.abyss={value:new T.Color(fire?0x570904:storm?0x041e59:0x170630)};
    p.uniforms.kind={value:fire?1:storm?2:0};
    p.vertexShader='varying vec3 localP;\n'+p.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlocalP=position;');
    p.fragmentShader=`
      varying vec3 localP;
      uniform vec3 vein,abyss;
      uniform float kind;
      float dust(vec3 q){
        q=fract(q*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);
      }
      float cloud(vec3 q){
        vec3 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);
        vec3 a=vec3(1,0,0),b=a.zxy,c=a.yzx;
        return mix(mix(mix(dust(i),dust(i+a),f.x),mix(dust(i+b),dust(i+a+b),f.x),f.y),
           mix(mix(dust(i+c),dust(i+c+a),f.x),mix(dust(i+b+c),dust(i+a+b+c),f.x),f.y),f.z);
      }
    `+p.fragmentShader.replace('#include <emissivemap_fragment>',`
      vec3 q=localP*vec3(4.,kind==1.?2.:3.,4.);
      float n=cloud(q)*.57+cloud(q*2.3)*.27+cloud(q*5.1)*.12+cloud(q*12.)*.04;
      float edge=1.-abs(dot(normalize(vViewPosition),normal));
      float streak=exp(-abs(n-.51)*(kind==2.?115.:40.));
      float halo=pow(edge,2.);
      if(kind==0.) streak*=smoothstep(.05,.38,edge);
      float t=kind==1.?smoothstep(.32,.68,n):n*n*(kind==0.?edge:1.);
      diffuseColor.rgb=abyss+vein*.18;
      totalEmissiveRadiance=vein*(t+halo+streak*1.8)+vec3(streak*streak*1.9);
    `);
  };
  group.add(new T.Mesh(new T.SphereGeometry(.77,64,40),core));
  const brass=new T.MeshStandardMaterial({color:0xcf8938,roughness:.26,metalness:.84});
  const glint=new T.MeshStandardMaterial({color:0xffdc95,roughness:.21,metalness:.73});
  const band=(r:number,d:number,y:number,m:T.Material)=>{
    const o=new T.Mesh(new T.TorusGeometry(r,d,10,64),m);o.rotation.x=Math.PI/2;o.position.y=y;group.add(o);
  };
  band(.54,.07,-.6,brass);band(.46,.036,-.68,glint);band(.63,.024,-.51,glint);
  const count=fire?9:storm?6:12;
  for(let i=0;i<count;i++){
    const a=i*Math.PI*2/count;
    const leaf=new T.Mesh(new T.OctahedronGeometry(1),i%2?brass:glint);
    leaf.position.set(.704*Math.sin(a),-.4,.704*Math.cos(a));
    leaf.scale.set(.147,i%2?.235:.397,.087);
    leaf.rotation.set(.57,a,fire?.21:0,'YXZ');
    group.add(leaf);
  }
  const orbit=new T.Mesh(new T.TorusGeometry(.907,.025,10,72),glint);
  orbit.rotation.set(.31,.24,0);group.add(orbit);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    const star=new T.Mesh(new T.OctahedronGeometry(i%3?.042:.089),brass);
    star.position.set(.907*Math.sin(a),.907*Math.cos(a),0);orbit.add(star);
  }
  group.rotation.z=fire?.14:storm?-.18:0;
  return group;
}
