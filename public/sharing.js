import {shareDetails,xIntent} from './share-data.js';
export function createSharing({getNumber}){
  const dialog=document.getElementById('share-dialog'),preview=document.getElementById('share-preview'),status=document.getElementById('share-status');
  let details=null;
  const say=(zh,en)=>{status.textContent=`${zh} / ${en}`;};
  const open=number=>{
    details=shareDetails(number,location.origin);status.textContent='';
    const setPair=(id,zh,en)=>{const el=document.getElementById(id);el.replaceChildren();for(const [lang,text]of [['zh-CN',zh],['en',en]]){const span=document.createElement('span');span.lang=lang;span.className=lang==='en'?'bi-en':'bi-zh';span.textContent=text;el.append(span);}};
    setPair('share-title','分享我的卦象','My hexagram, in a few words.');
    if(details.reading){
      setPair('share-summary-meaning',details.reading.meaningZh,details.reading.meaningEn);
      setPair('share-summary-reflection',details.reading.reflectionZh,details.reading.reflectionEn);
    }
    preview.src=details.portrait;preview.alt=details.alt;
    document.getElementById('share-link').value=details.url;
    document.getElementById('share-x').href=xIntent(details);
    const download=document.getElementById('share-download');
    download.href=details.portrait;download.download=details.number?`WENYI-${String(details.number).padStart(2,'0')}-portrait.png`:'WENYI-portrait.png';
    dialog.showModal();
  };
  document.getElementById('share').addEventListener('click',()=>open(getNumber()));
  document.getElementById('share-site').addEventListener('click',()=>open(getNumber()));
  preview.onerror=()=>say('图片暂时无法加载，请稍后重试。','The image could not load. Please try again.');
  document.getElementById('share-copy').addEventListener('click',async()=>{
    try{await navigator.clipboard.writeText(details.url);say('链接已复制。','Link copied.');}
    catch{const input=document.getElementById('share-link');input.focus();input.select();say('请选择并复制下方链接。','Select and copy the link below.');}
  });
}
