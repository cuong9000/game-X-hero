import * as T from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

// Menu, lobby, draft and campaign share one reflection probe per renderer.
const studios=new WeakMap<T.WebGLRenderer,{target:T.WebGLRenderTarget;users:number}>();
export function studio(renderer:T.WebGLRenderer,scene:T.Scene,intensity=.43){
  let env=studios.get(renderer);
  if(!env){
    const room=new RoomEnvironment(),generator=new T.PMREMGenerator(renderer);
    const target=generator.fromScene(room,.05);
    room.dispose();generator.dispose();
    env={target,users:0};studios.set(renderer,env);
  }
  env.users++;
  scene.environment=env.target.texture;
  scene.environmentIntensity=intensity;
  return ()=>{
    scene.environment=null;
    if(!--env.users){env.target.dispose();studios.delete(renderer);}
  };
}

// Surface types travel with the bind-pose geometry. No extra draw for inlay,
// cloth or faceted crystals, including on skinned riders.
export function heroFinish(geometry:T.BufferGeometry){
  const mat=new T.MeshStandardMaterial({vertexColors:true,metalness:.44,roughness:.51});
  if(!geometry.hasAttribute('finish'))throw Error('Missing hero surface attributes');
  mat.onBeforeCompile=program=>{
    program.vertexShader='attribute vec3 finish; varying vec3 vFinish; varying vec3 vRest;\n'+program.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\n vRest=position; vFinish=finish;');
    program.fragmentShader='varying vec3 vFinish; varying vec3 vRest;\n'+program.fragmentShader
      .replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        vec3 cell=fract(floor(vRest*370.)*vec3(.1031,.103,.0973));
        cell+=dot(cell,cell.yzx+33.33);
        float grain=fract((cell.x+cell.y)*cell.z)-.5;
        float weave=sin(vRest.y*422.)*sin(dot(vRest.xz,vec2(412.,397.)));
        float fine=1.-smoothstep(.001,.014,length(fwidth(vRest)));
        roughnessFactor=clamp(vFinish.y+fine*(grain*.19+.04*weave),.15,1.);
        diffuseColor.rgb*=.77+fine*(grain*.13+.07*weave);
      `)
      .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n metalnessFactor=vFinish.x;')
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*vFinish.z;');
  };
  return mat;
}

export function finishes(coat:number,lining:number,trim:number,jewel:number,skin:number,hair:number){
  const metal=new Set([trim,0xffb936,0xc1d8f1,0xc5d6e3,0xd4a45e,0xbbdaf4,0xe9b654]);
  return (color:number):[number,number,number]=>{
    if(color===jewel||color===0x74ffab||color===0x55f8ff)return [.34,.19,.55];
    if(metal.has(color))return [.82,.32,.01];
    if(color===skin||color===hair)return [.035,.66,0];
    if(color===lining)return [.08,.74,0];
    if(color===coat||color===0x147e9a||color===0x0e9082)return [.72,.32,0];
    return [.14,.58,0];
  };
}
