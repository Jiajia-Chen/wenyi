export function createAIReading({pair}){
 const $=id=>document.getElementById(id);
 let controller=null,sequence=0,last=null,pending=false;
 const messages={signin:['请重新登录网站后重试。','Please sign in again and retry.'],rate_limit:['请求较多，请稍等一分钟再试。','Please wait a minute before trying again.'],provider_limit:['AI 服务的额度或频率暂受限制，请稍后重试。','The AI service has a quota or rate limit. Please try again later.'],configuration:['AI 服务密钥需要更新，暂时无法解读。','The AI service credential needs updating.'],unavailable:['AI 解读暂未配置完成。','AI reading is not configured yet.'],refusal:['这次问题未能生成解读。可以换一种表述，或寻求合适的现实支持。','This question could not be interpreted. Try rephrasing, or seek appropriate real-world support.'],timeout:['这次解读用时较长，请重试。','This reading took too long. Please retry.'],invalid_request:['问题或起卦记录不完整，请重新确认。','Please check your question and casting record.'],provider_error:['这次解读暂未完成，已有内容仍可查看。','This reading could not be completed. Your existing reading is still available.']};
 function cancel(){sequence++;controller?.abort();controller=null;pending=false;last=null;$('ai-reading').hidden=true;$('basic-reading').hidden=false;}
 async function request(payload){
  if(pending)return;
  pending=true;const id=++sequence;last=payload;controller=new AbortController();
  $('ai-reading').setAttribute('aria-busy','true');$('ai-error').hidden=true;$('ai-retry').hidden=true;$('ai-loading').hidden=false;
  pair($('ai-status'),'正在把问题与卦象，写成一篇解读…','Weaving your question and the symbols into a complete reading…');
  try{
   const response=await fetch('/api/reading',{method:'POST',headers:{'Content-Type':'application/json'},signal:controller.signal,body:JSON.stringify(payload)});
   const result=await response.json();if(id!==sequence)return;
   if(!response.ok||!result.reading)throw new Error(result.error||'provider_error');
   const chinese=document.createElement('p'),english=document.createElement('p');
   chinese.lang='zh-CN';chinese.className='reading-prose reading-prose-zh';chinese.textContent=result.reading.zh;
   english.lang='en';english.className='reading-prose reading-prose-en';english.textContent=result.reading.en;
   $('ai-content').replaceChildren(chinese,english);$('basic-reading').hidden=true;
   pair($('ai-status'),'AI 解读 · 一次提问，一篇完整解读','AI reading · One question, one complete interpretation');
   $('ai-heading').focus({preventScroll:true});
  }catch(error){
   if(id!==sequence||error.name==='AbortError')return;
   pair($('ai-status'),'这次解读尚未完成','This reading is not complete');pair($('ai-error'),...(messages[error.message]||messages.provider_error));
   $('ai-error').hidden=false;$('ai-retry').hidden=false;$('basic-reading').hidden=false;
  }finally{if(id===sequence){pending=false;controller=null;$('ai-loading').hidden=true;$('ai-reading').setAttribute('aria-busy','false');}}
 }
 function start(number,question,context){
  cancel();if(!question.trim())return;
  $('ai-question').textContent=question.trim();$('ai-reading').hidden=false;$('ai-content').replaceChildren();
  return request({number,question,values:context?.values?[...context.values]:null});
 }
 $('ai-retry').onclick=()=>{if(last&&!pending)request(last);};
 return{start,cancel};
}
