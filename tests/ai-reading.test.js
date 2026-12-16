import test from 'node:test';import assert from 'node:assert/strict';import {prepareReading,extractReading,handleReading} from '../server/reading.mjs';
const cast={number:38,question:'Should I change teams if my colleague and I disagree?',values:[7,7,8,7,6,9]};
test('screenshot cast is one reading: 38 with lines 5 and 6 changing to 58',()=>{const r=prepareReading(cast);assert.equal(r.primary.number,38);assert.equal(r.related.number,58);assert.deepEqual(r.changing_lines,[5,6]);assert.equal(r.question,cast.question);});
test('single numbered draw has no invented changing lines',()=>{const r=prepareReading({number:1,question:'How can I start this project?'});assert.equal(r.related,null);assert.deepEqual(r.changing_lines,[]);});
test('server rejects mismatched records and invalid questions',()=>{assert.throws(()=>prepareReading({...cast,number:58}));assert.throws(()=>prepareReading({...cast,values:[7,7,8]}));assert.throws(()=>prepareReading({...cast,question:' '}));assert.throws(()=>prepareReading({...cast,question:'a'.repeat(1001)}));});
const reading={zh:'一篇完整的中文解读。',en:'One coherent English reading.'};
test('no partial or refused output is rendered as a finished reading',()=>{assert.throws(()=>extractReading({status:'incomplete',output:[]}));assert.throws(()=>extractReading({status:'completed',output:[{content:[{type:'refusal',refusal:'no'}]}]}));assert.deepEqual(extractReading({status:'completed',output:[{content:[{type:'output_text',text:JSON.stringify(reading)}]}]}),reading);});
const req=(body,headers={})=>new Request('https://example.test/api/reading',{method:'POST',headers:{'Content-Type':'application/json','oai-authenticated-user-id':'test-user',...headers},body:JSON.stringify(body)});
test('unauthenticated and cross-origin requests never reach OpenAI',async()=>{let calls=0;const options={apiKey:'test-only-key',fetchImpl:()=>{calls++;throw Error('unexpected')}};const anon=req(cast);anon.headers.delete('oai-authenticated-user-id');assert.equal((await handleReading(anon,options)).status,401);assert.equal((await handleReading(req(cast,{origin:'https://wrong.test'}),options)).status,403);assert.equal(calls,0);});
test('API receives the actual question and both computed hexagrams with storage disabled',async()=>{let sent;const r=await handleReading(req(cast),{apiKey:'test-only-key',fetchImpl:async(url,options)=>{assert.equal(url,'https://api.openai.com/v1/responses');sent=JSON.parse(options.body);return Response.json({status:'completed',output:[{content:[{type:'output_text',text:JSON.stringify(reading)}]}]});}});assert.equal(r.status,200);assert.equal(sent.store,false);assert.equal(sent.model,'gpt-6-luna');assert.equal(sent.reasoning.effort,'none');assert.equal(sent.max_output_tokens,2600);const payload=JSON.parse(sent.input);assert.equal(payload.question,cast.question);assert.equal(payload.primary.number,38);assert.equal(payload.related.number,58);assert.equal(sent.text.format.strict,true);});
test('upstream failure does not leak provider details or become a fake AI success',async()=>{const r=await handleReading(req(cast),{apiKey:'test-only-key',fetchImpl:async()=>new Response('private provider detail',{status:401})});assert.equal(r.status,502);assert.deepEqual(await r.json(),{error:'configuration'});});
test('reading contains only two complete language paragraphs',()=>{
 const response=data=>({status:'completed',output:[{content:[{type:'output_text',text:JSON.stringify(data)}]}]});
 assert.deepEqual(extractReading(response({zh:'第一句。\n\n第二句。',en:'First sentence.\nSecond sentence.'})),{zh:'第一句。 第二句。',en:'First sentence. Second sentence.'});
 assert.throws(()=>extractReading(response({zh:'',en:'English only.'})));
 assert.throws(()=>extractReading(response({answer:{zh:'旧格式',en:'Old format'}})));
});
test('second-turn payload is rejected before making a paid request',async()=>{
 let calls=0;
 const r=await handleReading(req({...cast,clarification:{answer:'One more question'}}),{apiKey:'test-only-key',fetchImpl:()=>{calls++;throw Error('must not call')}});
 assert.equal(r.status,400);assert.equal(calls,0);
});
test('symbolic context preserves real upper/lower images for all 64 hexagrams',()=>{
 for(let n=1;n<=64;n++){const r=prepareReading({number:n,question:'How does this relate to a decision?'});for(const k of ['upper','lower']){assert.ok(r.primary.symbols[k].nature);assert.ok(r.primary.symbols[k].classical_quality);}}
 const r=prepareReading({number:17,question:'我梦到一位朋友来找我。'});assert.equal(r.primary.symbols.upper.name,'兑');assert.equal(r.primary.symbols.lower.name,'震');assert.ok(r.dream_context);assert.match(r.dream_context.attribution,/No verified/);
});
test('dream guidance is not forced onto an ordinary question or a career aspiration',()=>{
 assert.equal(prepareReading(cast).dream_context,null);
 assert.equal(prepareReading({number:1,question:'我的梦想是开一家咖啡馆，如何起步？'}).dream_context,null);
});
