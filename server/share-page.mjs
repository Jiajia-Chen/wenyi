import {shareDetails} from '../public/share-data.js';
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function renderSharePage(page,requestURL){
  const url=new URL(requestURL),d=shareDetails(url.searchParams.get('gua'),url.origin);
  const meta=[['property','og:type','website'],['property','og:site_name','问易 WENYI'],
    ['property','og:title',d.title],['property','og:description',d.description],['property','og:url',d.url],
    ['property','og:image',d.image],['property','og:image:width','1200'],['property','og:image:height','630'],
    ['property','og:image:alt',d.alt],['name','twitter:card','summary_large_image'],['name','twitter:title',d.title],
    ['name','twitter:description',d.description],['name','twitter:image',d.image],['name','twitter:image:alt',d.alt]]
    .map(([key,name,value])=>`<meta ${key}="${name}" content="${escape(value)}">`).join('');
  return page.replace(/<title>[^<]*<\/title>/,`<title>${escape(d.title)}</title>`)
    .replace(/<meta name="description" content="[^"]*">/,`<meta name="description" content="${escape(d.description)}">`)
    .replace('</head>',`<base href="/">${meta}<link rel="canonical" href="${escape(d.url)}"></head>`);
}
