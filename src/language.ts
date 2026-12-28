export type Language='en'|'vi';
const key='xhero.language';
export let language:Language='vi';
try{if(localStorage.getItem(key)==='en')language='en';}catch{/* Storage may be disabled. */}

export function tr(vi:string,en:string){return language==='en'?en:vi;}
const formats={vi:new Intl.NumberFormat('vi-VN'),en:new Intl.NumberFormat('en-US')};
export function amount(value:number){return formats[language].format(value);}

// Attach updates to their owning elements. Replacing a view also retires its
// bindings, without keeping a global list of rooms, dialogs or WebGL scenes.
const refreshers=new WeakMap<Element,()=>void>();
export function onLanguage(owner:Element,refresh:()=>void){
  owner.setAttribute('data-localized','');
  refreshers.set(owner,refresh);
  refresh();
  return ()=>{
    refreshers.delete(owner);
    owner.removeAttribute('data-localized');
  };
}

// Capture only the initial, authored labels of a persistent view. Later
// updates (timers, player names, etc.) are rendered by the view itself.
export function bindLabels(root:Element,english:Record<string,string>){
  const labels:{node:Node,vi:string,en:string}[]=[];
  function add(node:Node){
    const vi=node.nodeValue??'';
    const key=vi.trim();
    if(Object.hasOwn(english,key))labels.push({node,vi,en:vi.replace(key,()=>english[key]!)});
  }
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT);
  do{
    const node=walker.currentNode;
    if(node instanceof Element){
      for(const attr of ['title','aria-label','placeholder']){
        const value=node.getAttributeNode(attr);
        if(value)add(value);
      }
    }else add(node);
  }while(walker.nextNode());
  return onLanguage(root,()=>{for(const {node,vi,en} of labels)node.nodeValue=tr(vi,en);});
}
export function setLanguage(next:Language){
  language=next;
  if(typeof document==='undefined')return;
  document.documentElement.lang=next;
  try{localStorage.setItem(key,next);}catch{/* Keep the choice for this session. */}
  document.querySelectorAll('[data-localized]').forEach(el=>{
    if(el.isConnected)refreshers.get(el)?.();
  });
}

export function languageButton(){
  const button=document.createElement('button');
  button.className='language-switch';
  button.type='button';
  button.innerHTML='<span lang="en">EN</span><i aria-hidden="true">/</i><span lang="vi">VI</span>';
  onLanguage(button,()=>{
    button.title=tr('Chuyển sang tiếng Anh','Switch to Vietnamese');
    button.setAttribute('aria-label','EN/VI · '+button.title);
    button.setAttribute('aria-pressed',String(language==='en'));
  });
  button.onclick=()=>setLanguage(language==='vi'?'en':'vi');
  return button;
}
