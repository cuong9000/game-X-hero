import {onLanguage,tr} from './language.js';
type Cue='swing'|'hit'|'counter'|'break'|'wave';

// Procedural one-shots. Keep synthesis independent of the combat random stream.
export function sound(hud:HTMLElement){
  const button=document.createElement('button');
  button.id='sound';
  button.type='button';
  button.style.cssText='position:absolute;left:var(--x);top:calc(var(--y) + clamp(150px,37vh,180px));font-size:12px;padding:6px 10px';
  hud.append(button);
  const voices=new Set<AudioBufferSourceNode>();
  const samples=new Map<Cue,AudioBuffer>();
  let context:AudioContext|undefined;
  let enabled=false,disposed=false;

  function state(mode:'muted'|'on'|'unavailable'){
    enabled=mode==='on';
    button.dataset.state=mode;
    button.setAttribute('aria-pressed',String(enabled));
    updateLabel();
    button.disabled=mode==='unavailable';
  }
  state('muted');
  function updateLabel(){
    button.textContent=enabled?tr('Âm thanh bật','Sound on'):button.dataset.state==='muted'?
      tr('Âm thanh tắt','Sound off'):tr('Không có âm thanh','No audio');
  }
  onLanguage(button,updateLabel);

  function synth(ctx:AudioContext,cue:Cue){
    const seconds={swing:.21,hit:.28,counter:.35,break:.85,wave:.72}[cue];
    const rate=ctx.sampleRate;
    const buffer=ctx.createBuffer(1,Math.ceil(seconds*rate),rate);
    const data=buffer.getChannelData(0);
    let seed=731,low=0;
    for(let i=0;i<data.length;i++){
      const t=i/rate,u=t/seconds,a=t*2*Math.PI;
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const noise=seed/2147483648-1;
      low+=.15*(noise-low);
      const thud=Math.sin(a*(62+85*Math.exp(-24*t)));
      let sample=0;
      switch(cue){
        case 'swing':
          sample=(low+.13*Math.sin(a*(480-290*u)))*Math.sin(Math.PI*u)**2;
          break;
        case 'wave':
          sample=(Math.sin(147*a)+.46*Math.sin(220*a)+.2*Math.sin(441*a))*Math.sin(Math.PI*u)*.42;
          break;
        case 'hit':
          sample=.7*thud*Math.exp(-22*t)+noise*Math.exp(-64*t)+.26*Math.sin(1160*a)*Math.exp(-13*t);
          break;
        case 'counter':
          sample=(thud+.6*low)*Math.exp(-11*t)+.3*Math.sin(315*a)*Math.exp(-19*t);
          break;
        case 'break':
          sample=(thud+low)*Math.exp(-5*t)+.28*(Math.sin(921*a)+Math.sin(1373*a))*Math.exp(-4*t);
          break;
      }
      data[i]=.22*sample*Math.min(1,t*500,(seconds-t)*80);
    }
    return buffer;
  }

  function play(cue:Cue){
    if(!enabled||!context||context.state!=='running'||disposed||voices.size>=8)return;
    const sample=samples.get(cue)??synth(context,cue);
    samples.set(cue,sample);
    const voice=context.createBufferSource();
    voice.buffer=sample;
    voice.connect(context.destination);
    voice.onended=()=>{voice.disconnect();voices.delete(voice);};
    voices.add(voice);
    voice.start();
    button.dataset.cue=cue;
  }

  function quiet(){
    for(const voice of voices){voice.stop();voice.disconnect();}
    voices.clear();
    delete button.dataset.cue;
  }

  button.onclick=async()=>{
    document.getElementById('viewport')?.focus({preventScroll:true});
    if(enabled){quiet();state('muted');return;}
    try{
      context??=new AudioContext();
      button.disabled=true;
      await context.resume();
      if(!disposed)state('on');
    }catch{if(!disposed)state('unavailable');}
  };

  function dispose(){
    if(disposed)return;
    disposed=true;
    quiet();
    samples.clear();
    button.onclick=null;
    button.remove();
    void context?.close();
  }
  return {play,quiet,dispose};
}
