import http from 'node:http';
import {readFile, realpath, stat} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {isIP} from 'node:net';
import {handleReading, DEFAULT_MODEL} from './server/reading.mjs';
import {renderSharePage} from './server/share-page.mjs';

const root = path.resolve(fileURLToPath(new URL('./public/', import.meta.url)));
const mime = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8',
  '.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.woff2':'font/woff2','.ttf':'font/ttf','.txt':'text/plain; charset=utf-8'};
const positive = (value, fallback) => {
  const n = Number(value ?? fallback);
  if (!Number.isInteger(n) || n < 1) throw new Error('Limits must be positive integers');
  return n;
};
export function createApp({env = process.env, fetchImpl = fetch} = {}) {
  const port = Number(env.PORT || 3000);
  const publicOrigin = new URL(env.PUBLIC_ORIGIN || `http://localhost:${port}`).origin;
  if (env.NODE_ENV === 'production' && (!env.PUBLIC_ORIGIN || !publicOrigin.startsWith('https://')))
    throw new Error('Production requires PUBLIC_ORIGIN=https://your-domain');
  const trusted = new Set((env.TRUSTED_PROXY_IPS || '').split(',').map(s=>s.trim()).filter(Boolean));
  const dailyLimit = positive(env.AI_DAILY_LIMIT, 100);
  const concurrentLimit = positive(env.AI_MAX_CONCURRENT, 2);
  let day = '', dailyCalls = 0, activeCalls = 0;
  const send = (res, status, body, headers = {}) => {
    res.writeHead(status, {'Content-Type':'application/json; charset=utf-8',
      'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...headers});
    res.end(JSON.stringify(body));
  };
  return http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, publicOrigin);
      if (url.pathname === '/healthz' && req.method === 'GET') return send(res,200,{ok:true});
      if (url.pathname === '/api/reading') {
        if (req.method !== 'POST') return send(res,405,{error:'method'},{Allow:'POST'});
        if (req.headers.origin && req.headers.origin !== publicOrigin) return send(res,403,{error:'origin'});
        if (!(req.headers['content-type'] || '').includes('application/json')) return send(res,415,{error:'content_type'});
        if (Number(req.headers['content-length'] || 0) > 12000) return send(res,413,{error:'too_large'});
        const chunks = []; let size = 0;
        for await (const chunk of req) {
          size += chunk.length;
          if (size > 12000) {send(res,413,{error:'too_large'}); return;}
          chunks.push(chunk);
        }
        const peer = req.socket.remoteAddress || 'unknown';
        const forwarded = req.headers['x-real-ip'];
        const ip = trusted.has(peer) && typeof forwarded === 'string' && isIP(forwarded) ? forwarded : peer;
        // Internal rate-limit identity only. Never trust a user-supplied Sites auth header.
        const id = createHash('sha256').update(ip).digest('hex');
        const headers = new Headers({'Content-Type':'application/json','oai-authenticated-user-id':`public:${id}`});
        if (req.headers.origin) headers.set('origin',req.headers.origin);
        const abort = new AbortController();
        const onClose = () => {if (!res.writableEnded) abort.abort();};
        res.on('close',onClose);
        const limitedFetch = async (target, options) => {
          const today = new Date().toISOString().slice(0,10);
          if (day !== today) {day = today; dailyCalls = 0;}
          if (dailyCalls >= dailyLimit || activeCalls >= concurrentLimit)
            return new Response('',{status:429});
          dailyCalls++; activeCalls++;
          try {
            const body = JSON.parse(options.body);
            if (env.OPENAI_REASONING_EFFORT === 'omit') delete body.reasoning;
            else if (env.OPENAI_REASONING_EFFORT) body.reasoning = {effort:env.OPENAI_REASONING_EFFORT};
            const response = await fetchImpl(target,{...options,body:JSON.stringify(body)});
            // Keep the concurrency slot until the provider's body has finished downloading.
            return new Response(await response.arrayBuffer(),{status:response.status,headers:response.headers});
          } finally {activeCalls--;}
        };
        try {
          const response = await handleReading(new Request(`${publicOrigin}/api/reading`,{
            method:'POST',headers,body:Buffer.concat(chunks),signal:abort.signal
          }), {apiKey:env.OPENAI_API_KEY,model:env.OPENAI_MODEL || DEFAULT_MODEL,fetchImpl:limitedFetch});
          if (!res.destroyed) {
            res.writeHead(response.status,Object.fromEntries(response.headers));
            res.end(Buffer.from(await response.arrayBuffer()));
          }
        } finally {res.off('close',onClose);}
        return;
      }
      if (!['GET','HEAD'].includes(req.method)) return send(res,405,{error:'method'},{Allow:'GET, HEAD'});
      let pathname;
      try {pathname = decodeURIComponent(url.pathname);} catch {return send(res,400,{error:'path'});}
      if (pathname.includes('\0') || pathname.split('/').some(p=>p.startsWith('.')))
        return send(res,404,{error:'not_found'});
      const candidate = path.resolve(root, '.' + (['/', '/share'].includes(pathname) ? '/index.html' : pathname));
      let filename;
      try {
        filename = await realpath(candidate);
        if (!filename.startsWith(root + path.sep))
          return send(res,404,{error:'not_found'});
        if (!(await stat(filename)).isFile()) return send(res,404,{error:'not_found'});
      } catch {return send(res,404,{error:'not_found'});}
      let data = await readFile(filename);
      if (['/', '/share'].includes(pathname)) data = Buffer.from(renderSharePage(data.toString('utf8'),publicOrigin + req.url));
      res.writeHead(200,{'Content-Type':mime[path.extname(filename)] || 'application/octet-stream',
        'Content-Length':data.length,'X-Content-Type-Options':'nosniff',
        'Cache-Control':'no-cache','Referrer-Policy':'strict-origin-when-cross-origin'});
      res.end(req.method === 'HEAD' ? undefined : data);
    } catch {
      if (!res.headersSent && !res.destroyed) send(res,500,{error:'server_error'});
      else if (!res.destroyed) res.end();
    }
  });
}
if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const app = createApp();
  app.requestTimeout = 15000;
  app.headersTimeout = 10000;
  app.listen(Number(process.env.PORT || 3000),process.env.HOST || '127.0.0.1',()=>{
    console.log(`WENYI listening on ${process.env.HOST || '127.0.0.1'}:${process.env.PORT || 3000}`);
  });
}
