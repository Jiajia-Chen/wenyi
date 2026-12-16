import {handleReading, DEFAULT_MODEL} from '../../server/reading.mjs';

export default async (request) => {
  if (request.method !== 'POST') return Response.json({error:'method'},{status:405,headers:{Allow:'POST'}});
  const origin = new URL(request.url).origin;
  if (request.headers.get('origin') && request.headers.get('origin') !== origin)
    return Response.json({error:'origin'},{status:403});
  if (!(request.headers.get('content-type') || '').includes('application/json'))
    return Response.json({error:'content_type'},{status:415});
  const bytes = await request.arrayBuffer();
  if (bytes.byteLength > 12000) return Response.json({error:'too_large'},{status:413});
  let body;
  try { body = JSON.parse(new TextDecoder().decode(bytes)); }
  catch { return Response.json({error:'invalid_json'},{status:400}); }
  const headers = new Headers({'Content-Type':'application/json'});
  const forwarded = request.headers.get('x-nf-client-connection-ip') || 'public';
  const {createHash} = await import('node:crypto');
  headers.set('oai-authenticated-user-id',`public:${createHash('sha256').update(forwarded).digest('hex')}`);
  if (request.headers.get('origin')) headers.set('origin',request.headers.get('origin'));
  return handleReading(new Request(`${origin}/api/reading`,{method:'POST',headers,body:JSON.stringify(body)}),{
    apiKey:process.env.DEEPSEEK_API_KEY,model:process.env.DEEPSEEK_MODEL || DEFAULT_MODEL,
    apiBase:process.env.DEEPSEEK_API_BASE || 'https://api.deepseek.com'
  });
};
