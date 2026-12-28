import {bindLabels,languageButton} from './language.js';
type LandscapeScreen = ScreenOrientation & {lock?:(mode:'landscape')=>Promise<void>};
type WebkitRoot = HTMLElement & {webkitRequestFullscreen?:()=>void|Promise<void>};

// Start the fullscreen request directly in the tap handler. A browser may
// require it to finish before accepting an orientation lock.
export function fullscreenActive(){
  return !!(document.fullscreenElement||
    (document as Document & {webkitFullscreenElement?:Element}).webkitFullscreenElement||
    matchMedia('(display-mode: fullscreen)').matches);
}

export async function enterLandscape(hint:HTMLElement){
  const root=document.documentElement as WebkitRoot;
  const fullscreen=root.requestFullscreen??root.webkitRequestFullscreen;
  if(!fullscreenActive()){
    try{
      if(fullscreen)await fullscreen.call(root);
      else hint.classList.add('manual-fullscreen');
    }catch{
      hint.classList.add('manual-fullscreen');
    }
  }
  const orientation=window.screen.orientation as LandscapeScreen|undefined;
  try{
    if(orientation?.lock){
      await orientation.lock('landscape');
      if(fullscreenActive()){
        const release=()=>{
          if(fullscreenActive())return;
          document.removeEventListener('fullscreenchange',release);
          document.removeEventListener('webkitfullscreenchange',release);
          orientation.unlock?.();
        };
        document.addEventListener('fullscreenchange',release);
        document.addEventListener('webkitfullscreenchange',release);
      }
    }else hint.classList.add('manual-rotation');
  }catch{
    hint.classList.add('manual-rotation');
  }
}

export function showMobileDisplay(){
  const intro=document.createElement('dialog');
  intro.id='mobile-display';
  intro.setAttribute('aria-labelledby','display-title');
  intro.setAttribute('aria-describedby','display-description');
  intro.innerHTML=`
    <small>X-Hero</small>
    <svg viewBox="0 0 160 96" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <g stroke="#efc67c" stroke-width="3">
        <path d="M16 34V19h16m96 0h16v15m0 30v15h-16M32 79H16V64"/>
        <path d="M46 17Q80 -5 114 17l-3-10m3 10-11 1M114 81Q80 103 46 81l3 10m-3-10 11-1"/>
      </g>
      <rect x="28" y="26" width="104" height="46" rx="8" fill="#071821" stroke="#8ce8da" stroke-width="3"/>
      <rect x="38" y="31" width="84" height="36" rx="3" fill="#144452" stroke="#367680"/>
      <path d="M45 61 63 42l12 12 17-18 23 25" stroke="#568c93" stroke-width="2"/>
      <path d="M80 33 91 48 80 65 69 48Z" fill="#1ba992" stroke="#ffe0a1" stroke-width="2"/>
      <path d="M80 35v26l8-13Z" fill="#b9fff1"/>
      <path d="M127 45v8" stroke="#affef2" stroke-width="2"/>
    </svg>
    <h2 id="display-title">Sẵn sàng vào trận</h2>
    <p id="display-description">Để chơi X-Hero thoải mái hơn, hãy <strong>xoay ngang</strong> thiết bị và bật chế độ <strong>toàn màn hình</strong>.</p>
    <button type="button" id="display-continue" autofocus>Tiếp tục <span aria-hidden="true">›</span></button>`;
  const hint=document.createElement('div');
  hint.id='display-tip';
  hint.setAttribute('role','status');
  hint.innerHTML='<span>Bật tính năng tự động xoay rồi xoay ngang thiết bị.</span> <span>Thử bật chế độ toàn màn hình trong menu trình duyệt.</span>';
  intro.append(languageButton());
  bindLabels(intro,{
    'Sẵn sàng vào trận':'Ready for battle',
    'Để chơi X-Hero thoải mái hơn, hãy':'For the best X-Hero experience, rotate to',
    'xoay ngang':'landscape','thiết bị và bật chế độ':'and enable','toàn màn hình':'fullscreen',
    'Tiếp tục':'Continue'
  });
  document.body.append(intro);
  function proceed(){
    intro.close();
    intro.remove();
  }
  intro.querySelector<HTMLButtonElement>('#display-continue')!.onclick=()=>{
    bindLabels(hint,{
      'Bật tính năng tự động xoay rồi xoay ngang thiết bị.':'Enable auto-rotate and turn your device sideways.',
      'Thử bật chế độ toàn màn hình trong menu trình duyệt.':'Try enabling fullscreen in your browser menu.'
    });
    document.body.append(hint);
    window.setTimeout(()=>hint.remove(),6500);
    void enterLandscape(hint);
    // Never block game startup on browser permissions or a pending rotation.
    proceed();
  };
  intro.oncancel=e=>{e.preventDefault();proceed();};
  intro.showModal();
}
