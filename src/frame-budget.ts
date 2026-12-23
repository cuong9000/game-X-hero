// Keep simulation and controls independent of rendering cost. A single pause,
// shader compile or tab switch must not force the whole match to low quality.
export function frameBudget(){
  const scales=[1,.88,.72] as const;
  let tier=0,frames=0,slow=0,fast=0,ms=0,goodWindows=0,stalls=0;
  function reset(){
    frames=slow=fast=ms=goodWindows=stalls=0;
  }
  function sample(dt:number){
    if(dt<=0||dt>1000){reset();return false}
    // Eight frames at single-digit FPS can take several seconds. Skip
    // the intermediate tier only after consecutive severe stalls.
    stalls=dt>100?stalls+1:0;
    if(stalls>=3&&tier<scales.length-1){
      tier=scales.length-1;
      reset();
      return true;
    }
    frames++;ms+=dt;
    if(dt>35)slow++;
    if(dt<23)fast++;
    if(ms<1200||frames<8)return false;
    const old=tier;
    if(slow>=frames*.55){
      tier=Math.min(scales.length-1,tier+1);
      goodWindows=0;
    }else if(fast>=frames*.9){
      if(++goodWindows>=5){
        tier=Math.max(0,tier-1);
        goodWindows=0;
      }
    }else goodWindows=0;
    frames=slow=fast=ms=0;
    return old!==tier;
  }
  return {
    reset,sample,
    get scale(){return scales[tier]!},
    get simple(){return tier>0},
    get dynamicShadows(){return tier<scales.length-1}
  };
}
