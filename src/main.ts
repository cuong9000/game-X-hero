import {bootCampaign} from './campaign-main.js';

bootCampaign().catch(error=>{
  const loading=document.getElementById('loading')!;
  loading.hidden=false;
  loading.textContent='Không mở được X-Hero. Hãy kiểm tra WebGL 2 và tải lại trang.';
  console.error(error);
});
