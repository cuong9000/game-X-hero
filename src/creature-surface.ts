import * as T from 'three';

// One tiling relief shared by the entire pool. Sampling the bind pose keeps
// surface marks fixed to moving limbs, even on a skinned mesh.
let grain:T.DataTexture|undefined,users=0;
function weathering(){
  const n=128,pixels=new Uint8Array(n*n*4);
  let state=917;
  const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const p=x*Math.PI/64,q=y*Math.PI/64;
    const seam=Math.abs(Math.sin(6*p-2*q+.09*Math.sin(8*q)));
    const pits=rand()<.016?67:0;
    const d=220+9*Math.sin(5*p+3*Math.cos(4*q))+7*Math.sin(3*p+q)+(rand()-.5)*44-pits;
    const v=Math.min(255,d-(seam<.063?31:0));
    pixels.set([v*.995,v,v,255],(y*n+x)*4);
  }
  const map=new T.DataTexture(pixels,n,n);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=map.needsUpdate=true;
  return map;
}

export function creatureMaterial(){
  grain??=weathering();users++;
  const material=new T.MeshStandardMaterial({vertexColors:true,map:grain,bumpMap:grain,
    bumpScale:.0021,roughnessMap:grain,roughness:.84,metalness:.08});
  function release(){
    material.removeEventListener('dispose',release);
    if(--users===0){grain?.dispose();grain=undefined;}
  }
  material.addEventListener('dispose',release);
  // Vertex pigments distinguish cold steel and warm brass from hides.
  // Keep the whole outfit in a single draw even with mixed surface finishes.
  material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <metalnessmap_fragment>',`
      #include <metalnessmap_fragment>
      float steel = smoothstep(.07,.33,vColor.b) * step(vColor.r,vColor.b) * step(vColor.r*.60,vColor.g);
      float gilt = smoothstep(.32,.8,vColor.r) * step(.16,vColor.g) * step(vColor.b*2.,vColor.g);
      float polish = max(steel,gilt);
      metalnessFactor += .58*polish;
      roughnessFactor *= 1.-.46*polish;
    `);
  };
  return material;
}

// Blend normals on shallow folds, preserving the crisp bevels on plate edges.
export function dressSurface(g:T.BufferGeometry){
  const p=g.getAttribute('position'),n=g.getAttribute('normal'),bone=g.getAttribute('skinIndex');
  const uv=new Float32Array(p.count*2),indices:number[]=[];
  const smooth=new Map<string,number[]>();
  for(let i=0;i<p.count;i+=3){
    const x=Math.abs(n.getX(i)),y=Math.abs(n.getY(i)),z=Math.abs(n.getZ(i));
    if(x+y+z<.1)continue; // Collapsed tip of a cone
    indices.push(i,i+1,i+2);
    for(let j=i;j<i+3;j++){
      const a=p.getX(j),b=p.getY(j),c=p.getZ(j);
      uv[2*j]=(x>y&&x>z?c:a)*1.24;
      uv[2*j+1]=(y>x&&y>z?c:b)*1.24;
      const key=[bone?.getX(j)??0,Math.round(a*10000),Math.round(b*10000),Math.round(c*10000)].join(',');
      let at=smooth.get(key);
      if(!at){at=[];smooth.set(key,at);}
      at.push(j);
    }
  }
  const old=n.array.slice(),sum=new T.Vector3();
  for(const group of smooth.values())for(const i of group){
    sum.setScalar(0);
    for(const j of group){
      const x=old[j*3]!,y=old[j*3+1]!,z=old[j*3+2]!;
      if(n.getX(i)*x+n.getY(i)*y+n.getZ(i)*z>.53){
        sum.x+=x;sum.y+=y;sum.z+=z;
      }
    }
    sum.normalize();n.setXYZ(i,sum.x,sum.y,sum.z);
  }
  g.setAttribute('uv',new T.BufferAttribute(uv,2));
  g.setIndex(indices);
  return g;
}
