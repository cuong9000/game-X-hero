// This preview serves the built game. Only /measure gets the local FPS meter.
import {readFile} from 'node:fs/promises';
import {isIPv4} from 'node:net';
import {pathToFileURL} from 'node:url';
import {preview} from 'vite';

function installMeter(){
  const canvas=document.getElementById('viewport');
  const button=document.createElement('button');
  button.id='measure-fps';
  button.type='button';
  button.style.cssText='position:fixed;z-index:1000;top:calc(env(safe-area-inset-top,0px) + 54px);left:50%;transform:translateX(-50%);min-height:44px;border:1px solid #eabc76;background:#071924eb;color:white;border-radius:8px;font:600 13px/1.3 system-ui;padding:4px 12px;white-space:pre';
  const label='Đo FPS · 10 giây';
  button.textContent=label;
  let active=false,start,last,intervals,resolutions;
  function cancel(){
    if(!active)return;
    active=false;
    button.textContent=label;
  }
  button.onclick=()=>{
    if(active){cancel();return}
    delete button.dataset.result;
    active=true;
    start=last=undefined;
    intervals=[];
    resolutions=new Set();
    button.textContent='Đang đo · Chạm để hủy';
    button.blur();
  };
  // Count completed game draws, not idle browser animation callbacks.
  new MutationObserver(()=>{
    if(!button.isConnected)document.body.append(button);
    if(!active)return;
    const now=performance.now();
    resolutions.add(canvas.width+'×'+canvas.height);
    if(start===undefined){start=last=now;return}
    intervals.push(now-last);
    last=now;
    if(now-start<10000)return;
    active=false;
    intervals.sort((a,b)=>a-b);
    const fps=intervals.length*1000/(now-start);
    const p95=intervals[Math.ceil(.95*intervals.length)-1];
    button.dataset.result=JSON.stringify({fps,p95ms:p95,frames:intervals.length,elapsedMs:now-start,resolutions:[...resolutions]});
    button.textContent=fps.toFixed(1)+' FPS · P95 '+p95.toFixed(1)+' ms\n'+[...resolutions].join(' → ');
  }).observe(canvas,{attributes:true,attributeFilter:['data-draws']});
  document.addEventListener('visibilitychange',cancel);
  window.addEventListener('resize',cancel);
  new MutationObserver(()=>{if(document.querySelector('#cp-panel[open]'))cancel()})
    .observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});
}

export async function devicePreview(port=4197,host='127.0.0.1'){
  if(!isIPv4(host))throw Error('Cần địa chỉ IPv4 của máy chạy game');
  return preview({preview:{host,port,strictPort:true},plugins:[{
    name:'local-device-meter',
    configurePreviewServer(server){
      server.middlewares.use(async(req,res,next)=>{
        if(req.url?.split('?')[0]!=='/measure')return next();
        // A rebuild can replace the hashed JS and CSS while preview is running.
        try{
          const html=await readFile('dist/index.html','utf8');
          res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});
          res.end(html.replace('</body>','<script>('+installMeter.toString()+')()</script></body>'));
        }catch(error){next(error)}
      });
    }
  }]});
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  if(process.argv.length>3)throw Error('Chỉ nhập một địa chỉ IPv4');
  const server=await devicePreview(4197,process.argv[2]);
  server.printUrls();
  console.log('Mở /measure để đo trong trận. Kết quả chỉ hiển thị trên thiết bị.');
}
