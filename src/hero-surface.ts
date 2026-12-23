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
export function heroFinish(geometry:T.BufferGeometry,spectral=false){
  const mat=new T.MeshStandardMaterial({vertexColors:true,metalness:.44,roughness:.51});
  if(!geometry.hasAttribute('finish'))throw Error('Missing hero surface attributes');
  // The Paladin statue is baked from the separate reference implementation.
  const reference=!geometry.hasAttribute('skinIndex');
  mat.customProgramCacheKey=()=>reference?'paladin-statue':spectral?'hero-wisps':'hero-grain-2';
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
        ${reference?'diffuseColor.rgb*=.77+fine*(grain*.13+.07*weave);':`
        float broad=sin(39.*vRest.x+4.*sin(31.*vRest.z))*sin(45.*vRest.y+3.*sin(17.*vRest.x));
        float brushed=smoothstep(.5,.8,vFinish.x);
        float grainMask=1.-smoothstep(.01,.045,length(fwidth(vRest)));
        diffuseColor.rgb*=.81+grainMask*broad*(.06+.07*brushed)+fine*(grain*.18+.09*weave);
        roughnessFactor+=grainMask*broad*.048*brushed;`}
      `)
      .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n metalnessFactor=vFinish.x;')
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*vFinish.z;');
    if(spectral)program.fragmentShader=program.fragmentShader.replace('#include <alphatest_fragment>',`
      #include <alphatest_fragment>
      float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
      if(noise>smoothstep(.02,.84,vRest.y))discard;
    `);
  };
  return mat;
}

export function finishes(coat:number,lining:number,trim:number,jewel:number,skin:number,hair:number){
  const metal=new Set([trim,0x657991,0xa5bccb,0xffedbb,0x192133,0xffb936,0xc1d8f1,0xc5d6e3,0xd4a45e,0xbbdaf4,0xe9b654]);
  return (color:number):[number,number,number]=>{
    if(color===jewel||color===0x74ffab||color===0x55f8ff)return [.34,.19,.55];
    if(metal.has(color))return [.82,.32,.01];
    if(color===0x5b3021||color===0x45231c||color===0x583140)return [.018,.61,0];
    if(color===0xf4e4bf||color===0xe6d5ac||color===0xffefca)return [.03,.51,0];
    if(color===0x795039||color===0x874321||color===0xab6338)return [.012,.83,0];
    if(color===skin||color===hair)return [.035,.66,0];
    if(color===lining)return [.08,.74,0];
    if(color===coat||color===0x147e9a||color===0x0e9082)return [.72,.32,0];
    return [.14,.58,0];
  };
}
