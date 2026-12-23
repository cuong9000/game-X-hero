import * as T from 'three';
import {atlas,atlasUrl,columns,type Clip} from './pixel-atlas.js';

/** One atlas, one dynamic batch for all heroes, summons and impact accents.
 * All playheads are derived from simulation or cue time, including during pause. */
export function pixelBursts(parent:T.Object3D){
  const capacity=128;
  const texture=typeof document==='undefined'?new T.Texture():new T.TextureLoader().load(atlasUrl);
  texture.colorSpace=T.SRGBColorSpace;
  texture.minFilter=texture.magFilter=T.NearestFilter;
  texture.generateMipmaps=false;
  const geometry=new T.InstancedBufferGeometry();
  const attr=()=>new T.InstancedBufferAttribute(new Float32Array(capacity*4),4).setUsage(T.DynamicDrawUsage);
  const origin=attr(),frame=attr();
  const direction=new T.InstancedBufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('position',new T.Float32BufferAttribute([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0],3));
  geometry.setIndex([0,1,2,0,2,3]);
  geometry.setAttribute('originSize',origin);
  geometry.setAttribute('frameData',frame);
  geometry.setAttribute('shotDirection',direction);
  geometry.instanceCount=0;
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{sheet:{value:texture},columns:{value:columns}},
    vertexShader:`
      attribute vec4 originSize,frameData;
      attribute vec3 shotDirection;
      uniform float columns;
      varying vec2 cellUv;
      varying float alpha;
      void main(){
        float column=mod(frameData.x,columns), row=floor(frameData.x/columns);
        vec2 cell=vec2(column,columns-1.-row);
        cellUv=(cell+.5+position.xy*vec2(frameData.z,1.))/columns;
        vec4 p=modelViewMatrix*vec4(originSize.xyz,1.);
        alpha=frameData.y*smoothstep(.5,2.,-p.z);
        vec2 offset=position.xy;
        if(dot(shotDirection,shotDirection)>0.){
          // The flash starts near (16,43) in its 84 px cell. Rotate about
          // that point in the projected direction of the barrel.
          vec3 d=mat3(modelViewMatrix)*shotDirection;
          vec2 projected=d.xy*(-p.z)+p.xy*d.z;
          float len=length(projected);
          vec2 axis=len>.0001?projected/len:vec2(0.,1.);
          offset=mat2(axis,vec2(-axis.y,axis.x))*(offset+vec2(26.,1.)/84.);
        }
        p.xy+=offset*originSize.w;
        // Bias the flash to the near surface of its target, keeping world occlusion.
        p.z+=min(frameData.w,-p.z*.12);
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      uniform sampler2D sheet;
      varying vec2 cellUv;
      varying float alpha;
      void main(){
        vec4 c=texture2D(sheet,cellUv);
        c.a*=alpha;
        if(c.a<.012)discard;
        gl_FragColor=vec4(c.rgb*(1.+.55*max(c.r,max(c.g,c.b))),c.a);
        #include <colorspace_fragment>
      }`
  });
  const mesh=new T.Mesh(geometry,material);
  mesh.name='Hero • PixelFX';
  mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=6;
  parent.add(mesh);
  function draw(clip:Clip,x:number,y:number,z:number,size:number,t:number,opacity=1,mirror=1,bias=.48,shot?:T.Vector3){
    if(geometry.instanceCount>=capacity||t<0||t>=1||opacity<=0)return;
    const [first,count]=atlas[clip],i=geometry.instanceCount++;
    origin.setXYZW(i,x,y,z,size);
    frame.setXYZW(i,first+Math.floor(t*count),opacity,shot?1:mirror,bias);
    if(shot)direction.setXYZ(i,shot.x-x,shot.y-y,shot.z-z);
    else direction.setXYZ(i,0,0,0);
  }
  return {
    draw,
    reset(){geometry.instanceCount=0;},
    flush(){
      mesh.visible=geometry.instanceCount>0;
      if(mesh.visible){origin.needsUpdate=true;frame.needsUpdate=true;direction.needsUpdate=true;}
    },
    dispose(){mesh.removeFromParent();geometry.dispose();material.dispose();texture.dispose();}
  };
}
