import {bootCampaign} from './campaign-main.js';
import {language,onLanguage,tr} from './language.js';
import './language.css';

document.documentElement.lang=language;
const viewport=document.getElementById('viewport')!,portrait=document.getElementById('portrait')!;
const loading=document.getElementById('loading')!;
onLanguage(viewport,()=>{
  loading.textContent=tr('Đang mở cổng thành…','Opening the castle gates…');
  viewport.setAttribute('aria-label',tr('Phòng thủ cổng thành','Defend the castle gates'));
  portrait.textContent=tr('Xoay ngang để phòng thủ cổng thành','Rotate to landscape to defend the castle gates');
});

bootCampaign().catch(error=>{
  loading.hidden=false;
  loading.textContent=tr('Không mở được X-Hero. Hãy kiểm tra WebGL 2 và tải lại trang.','Could not start X-Hero. Check WebGL 2 support and reload the page.');
  console.error(error);
});
