import {readFile} from 'node:fs/promises';
import {renderSharePage} from '../../server/share-page.mjs';

export default async (request) => {
  const origin = new URL(request.url).origin;
  const html = await readFile(new URL('../../public/index.html',import.meta.url),'utf8');
  return new Response(renderSharePage(html,origin+new URL(request.url).pathname+new URL(request.url).search),{
    headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'public, max-age=0, must-revalidate','X-Content-Type-Options':'nosniff'}
  });
};
