import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import {shareDetails,shareNumber,shareReading,xIntent} from '../public/share-data.js';
import {hexagrams} from '../public/data.js';
import {english} from '../public/english.js';
import {renderSharePage} from '../server/share-page.mjs';
test('all 64 cards map to their public number and omit private URL context',()=>{
  for(let n=1;n<=64;n++){
    const d=shareDetails(n,'https://example.com/?question=private#secret');
    assert.equal(d.url,`https://example.com/share?gua=${n}`);
    assert.ok(!JSON.stringify(d).includes('private'));
    const intent=new URL(xIntent(d));assert.equal(intent.hostname,'twitter.com');assert.equal(intent.searchParams.get('url'),d.url);assert.equal(intent.searchParams.get('text'),d.text);
    const file=new URL('../public'+new URL(d.image).pathname,import.meta.url);
    const png=readFileSync(file);assert.equal(png.readUInt32BE(16),1200);assert.equal(png.readUInt32BE(20),630);assert.ok(statSync(file).size<5000000);
    const portraitFile=new URL('../public'+new URL(d.portrait).pathname,import.meta.url);
    const portrait=readFileSync(portraitFile);assert.equal(portrait.readUInt32BE(16),1080);assert.equal(portrait.readUInt32BE(20),2160);assert.ok(statSync(portraitFile).size<5000000);
  }
});
test('every share includes public meaning and reflection, never a personal reading',()=>{
  for(let n=1;n<=64;n++){
    const r=shareReading(n),d=shareDetails(n,'https://example.com/?question=SECRET&name=PRIVATE');
    assert.deepEqual(Object.keys(r).sort(),['meaningEn','meaningZh','reflectionEn','reflectionZh']);
    assert.equal(r.meaningZh+r.reflectionZh,hexagrams[n-1].meaning);
    assert.equal(r.meaningEn+' '+r.reflectionEn,english[n-1].meaning);
    assert.ok(d.text.includes(r.meaningZh)&&d.text.includes(r.reflectionZh));
    assert.ok(!JSON.stringify(d).includes('SECRET')&&!JSON.stringify(d).includes('PRIVATE'));
    const weight=[...d.text].reduce((total,c)=>total+(c.codePointAt(0)>4351?2:1),0)+24;
    assert.ok(weight<=280);
  }
  assert.equal(shareReading(null),null);
});
test('site sharing, invalid values and HTML attributes are safe',()=>{
  for(const n of [null,0,65,'1x','<script>','1&question=x'])assert.equal(shareNumber(n),null);
  assert.equal(shareDetails(null,'https://example.com/foo?q=secret').url,'https://example.com/share');
  const page='<head><title>Old</title><meta name="description" content="Old"></head><body>Site</body>';
  const result=renderSharePage(page,'https://example.com/?gua=38&question=PRIVATE');
  assert.match(result,/twitter:card" content="summary_large_image/);assert.match(result,/hexagram-38.png/);assert.match(result,/火泽睽/);assert.ok(!result.includes('PRIVATE'));
  const invalid=renderSharePage(page,'https://example.com/?gua=%22%3E%3Cscript%3E');assert.ok(!invalid.includes('<script>'));assert.match(invalid,/assets\/share\/wenyi.png/);
});
