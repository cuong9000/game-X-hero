import * as T from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {TexturePass} from 'three/addons/postprocessing/TexturePass.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';

/** Render the battlefield once. Only the isolated effects read its depth.
 * The base colour buffer is clamped below the bloom threshold. */
export function campaignLight(renderer:T.WebGLRenderer,scene:T.Scene,camera:T.PerspectiveCamera,root:T.Group){
  const supported=!matchMedia('(pointer: coarse)').matches&&renderer.extensions.has('EXT_color_buffer_float');
  const layer=new T.Scene(),size=new T.Vector2();
  const depth=new T.DepthTexture(1,1,T.UnsignedIntType);
  const world=new T.WebGLRenderTarget(1,1,{depthTexture:depth,colorSpace:T.SRGBColorSpace,samples:2});
  const uniforms={
    uHasDepth:{value:0},uFloor:{value:null as T.DepthTexture|null},uResolution:{value:size},
    uClip:{value:new T.Vector2(camera.near,camera.far)}
  };
  const depthHeader=`
    uniform float uHasDepth;
    uniform sampler2D uFloor;
    uniform vec2 uResolution,uClip;
    float viewDistance(float z){
      return uClip.x*uClip.y/max(0.00001,uClip.y-z*(uClip.y-uClip.x));
    }
  `;
  const depthFade=`
    if(uHasDepth>0.5){
      float worldZ=texture2D(uFloor,gl_FragCoord.xy/uResolution).r;
      float gap=viewDistance(worldZ)-viewDistance(gl_FragCoord.z);
      if(gap<=0.)discard;
      gl_FragColor.a*=smoothstep(0.,.095,gap);
      gl_FragColor.rgb*=1.+.45*(1.-smoothstep(.02,.20,gap));
    }
    #include <colorspace_fragment>
  `;
  if(supported)root.traverse(obj=>{
    if(!(obj instanceof T.Mesh))return;
    const material:T.Material=obj.material;
    material.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,uniforms);
      shader.fragmentShader=depthHeader+shader.fragmentShader.replace('#include <colorspace_fragment>',depthFade);
    };
  });
  let composer:EffectComposer|undefined;
  function create(){
    // The world has already been multisampled. Avoid a second set of
    // multisampled floating-point buffers just for the full-screen passes.
    const post=new EffectComposer(renderer,new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false}));
    post.setPixelRatio(1);
    const fx=new RenderPass(layer,camera);
    fx.clear=false;
    post.addPass(new TexturePass(world.texture));
    post.addPass(fx);
    post.addPass(new UnrealBloomPass(new T.Vector2(2,2),.3,.24,1.05));
    post.addPass(new OutputPass());
    return post;
  }
  renderer.info.autoReset=false;
  function begin(simple:boolean){
    renderer.info.reset();
    const hdr=supported&&!simple&&root.children.some(visible);
    uniforms.uHasDepth.value=Number(hdr);
    uniforms.uFloor.value=hdr?depth:null;
    const parent=hdr?layer:scene;
    if(root.parent!==parent)parent.add(root);
    if(!hdr)return;
    layer.fog=scene.fog;
    composer??=create();
    renderer.getDrawingBufferSize(size);
    if(world.width!==size.x||world.height!==size.y){
      world.setSize(size.x,size.y);
      composer.setSize(size.x,size.y);
    }
    renderer.setRenderTarget(world);
  }
  function end(){
    if(root.parent!==layer)return;
    renderer.setRenderTarget(null);
    composer!.render(0);
  }
  // Free post-processing targets only on a sustained quality transition.
  // Idle frames and brief map views can reuse them without reallocating.
  function releasePost(){
    if(!composer)return;
    uniforms.uFloor.value=null;
    world.setSize(1,1);
    for(const pass of composer.passes)pass.dispose();
    composer.dispose();composer=undefined;
  }
  function dispose(){
    renderer.info.autoReset=true;
    releasePost();
    world.dispose();root.removeFromParent();
  }
  return {begin,end,releasePost,dispose};
}
function visible(obj:T.Object3D){return obj.visible;}
