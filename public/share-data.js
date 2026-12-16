import {hexagrams} from './data.js';
import {english} from './english.js';

export function shareNumber(value){
  if(typeof value!=='string' && typeof value!=='number')return null;
  const s=String(value);if(!/^\d{1,2}$/.test(s))return null;
  const n=Number(s);return n>=1&&n<=64?n:null;
}
export function shareReading(value){
  const n=shareNumber(value);if(!n)return null;
  const h=hexagrams[n-1],e=english[n-1];
  const split=(text,end,fallback)=>{const i=text.indexOf(end);return i<0?[text,fallback]:[text.slice(0,i+1),text.slice(i+1).trim()||fallback];};
  const [meaningZh,reflectionZh]=split(h.meaning,'。',h.heading);
  const [meaningEn,reflectionEn]=split(e.meaning,'.',e.heading);
  // Only public editorial text. No personal question, AI reading or session state.
  return {meaningZh,meaningEn,reflectionZh,reflectionEn};
}
export function shareDetails(value,origin){
  const n=shareNumber(value),url=new URL('/share',origin);
  if(n)url.searchParams.set('gua',String(n));
  const h=n?hexagrams[n-1]:null,e=n?english[n-1]:null;
  const reading=shareReading(n);
  const title=h?`易经六十四卦 · 第${n}卦 ${h.full_name} / ${e.name}`:'问易 WENYI · 一卦一念';
  const description=h?`${reading.meaningZh} ${reading.meaningEn}`:'转一念，见一卦。 A small turn. A new perspective.';
  const image=new URL(n?`/assets/share/hexagram-${String(n).padStart(2,'0')}.png`:'/assets/share/wenyi.png',url).href;
  const portrait=new URL(n?`/assets/share/portrait/hexagram-${String(n).padStart(2,'0')}.png`:'/assets/share/portrait/wenyi.png',url).href;
  return {number:n,url:url.href,title,description,image:image+'?v=4',portrait:portrait+'?v=9',reading,alt:h?`${h.full_name} / ${e.name} — ${reading.meaningZh} ${reading.reflectionZh}`:'问易 WENYI · 六十四卦 / The Book of Changes',
    text:h?`易经六十四卦 · 第${n}卦：${h.full_name} · ${e.name}\n${reading.meaningZh}\n${reading.reflectionZh}\n#问易 #IChing`:'一卦一念 · 问易 WENYI\nA small turn. A new perspective.\n#问易 #IChing'};
}
export function xIntent(details){
  const url=new URL('https://twitter.com/intent/tweet');
  url.searchParams.set('text',details.text);url.searchParams.set('url',details.url);
  return url.href;
}
