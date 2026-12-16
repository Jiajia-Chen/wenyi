import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createApp} from '../server.mjs';

async function serve(t,options={}) {
  const server = createApp({env:{PUBLIC_ORIGIN:'http://example.test',...options.env},fetchImpl:options.fetchImpl});
  server.listen(0,'127.0.0.1'); await once(server,'listening');
  t.after(()=>new Promise(resolve=>{server.close(resolve);server.closeAllConnections();}));
  return `http://127.0.0.1:${server.address().port}`;
}
const post = (base,headers={},body=JSON.stringify({number:1,question:'如何理解这次合作的机会？'})) => fetch(base+'/api/reading',{
  method:'POST',headers:{'Content-Type':'application/json',Origin:'http://example.test',...headers},body
});
test('portable serves real assets and blocks private files',async t=>{
  const base=await serve(t);
  const home=await fetch(base+'/');assert.equal(home.status,200);assert.match(await home.text(),/观象/);
  for(const file of ['/app.js','/vendor/three.js','/assets/ritual/bronze-disc-v1.png'])assert.equal((await fetch(base+file)).status,200);
  for(const file of ['/.env','/server/reading.mjs','/package.json','/%2eenv','/unknown'])assert.equal((await fetch(base+file)).status,404);
  assert.equal((await fetch(base+'/app.js',{method:'HEAD'})).headers.get('content-type'),'text/javascript; charset=utf-8');
  assert.deepEqual(await (await fetch(base+'/healthz')).json(),{ok:true});
  const shared=await fetch(base+'/share?gua=38');assert.equal(shared.status,200);const html=await shared.text();assert.match(html,/twitter:card/);assert.match(html,/hexagram-38.png/);assert.match(html,/http:\/\/example.test\/share\?gua=38/);
});
test('portable validates origin, body, method and missing credentials without provider calls',async t=>{
  let calls=0;const base=await serve(t,{fetchImpl:()=>{calls++;throw Error('unexpected');}});
  assert.equal((await post(base,{Origin:'https://attacker.test'})).status,403);
  assert.equal((await post(base,{'Content-Type':'text/plain'})).status,415);
  assert.equal((await post(base,{},'x'.repeat(12001))).status,413);
  assert.equal((await post(base,{},'{bad')).status,400);
  assert.equal((await fetch(base+'/api/reading')).status,405);
  const r=await post(base);assert.equal(r.status,503);assert.deepEqual(await r.json(),{error:'unavailable'});assert.equal(calls,0);
});
test('portable AI uses own server key and model, with a global limit that spoofed headers cannot bypass',async t=>{
  let calls=0;
  const base=await serve(t,{env:{OPENAI_API_KEY:'test-only-key',OPENAI_MODEL:'test-model',OPENAI_REASONING_EFFORT:'low',AI_DAILY_LIMIT:'1'},
    fetchImpl:async(url,options)=>{
      calls++;assert.equal(options.headers.Authorization,'Bearer test-only-key');
      const b=JSON.parse(options.body);assert.equal(b.model,'test-model');assert.equal(b.reasoning.effort,'low');assert.equal(b.store,false);
      assert.equal(JSON.parse(b.input).primary.number,1);
      return Response.json({status:'completed',output:[{content:[{type:'output_text',text:JSON.stringify({zh:'测试解读。',en:'Test reading.'})}]}]});
    }});
  const first=await post(base,{'oai-authenticated-user-id':'pretend-user'});
  assert.equal(first.status,200);assert.deepEqual((await first.json()).reading,{zh:'测试解读。',en:'Test reading.'});
  const second=await post(base,{'oai-authenticated-user-id':'another-user','X-Real-IP':'192.0.2.1'});
  assert.equal(second.status,429);assert.equal(calls,1);
});
test('production requires an explicit HTTPS origin',()=>{
  assert.throws(()=>createApp({env:{NODE_ENV:'production'}}),/PUBLIC_ORIGIN/);
});
