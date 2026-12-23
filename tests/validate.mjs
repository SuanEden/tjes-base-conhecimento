import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const library=JSON.parse(readFileSync(new URL('../biblioteca-tjes.json',import.meta.url),'utf8'));
const manifest=JSON.parse(readFileSync(new URL('../versao.json',import.meta.url),'utf8'));
test('Biblioteca tem formato e IDs únicos',()=>{
 assert.equal(library.version,1);
 assert.ok(Array.isArray(library.records));
 assert.ok(library.records.length>0&&library.records.length<=10000);
 const ids=new Set();
 for(const r of library.records){
  assert.match(r.id,/^[A-Z0-9_-]{2,32}$/i);
  assert.ok(!ids.has(r.id),'Duplicado: '+r.id);
  assert.equal(typeof r.text,'string');
  assert.ok(r.text.length<=100000);
  ids.add(r.id);
 }
});
test('Manifesto corresponde à biblioteca',()=>{
 assert.equal(manifest.schemaVersion,1);
 assert.ok(Number.isSafeInteger(manifest.contentVersion)&&manifest.contentVersion>=1);
 assert.equal(manifest.recordCount,library.records.length);
 assert.equal(manifest.dataFile,'biblioteca-tjes.json');
});

import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { Script } from 'node:vm';
const require=createRequire(import.meta.url);
const {validLibrary}=require('../api/_shared.js');
test('Backend aceita biblioteca válida e rejeita dados incompatíveis',()=>{
 assert.doesNotThrow(()=>validLibrary(library));
 const duplicate=library.records.map(r=>({...r}));
 duplicate[1].id=duplicate[0].id;
 assert.throws(()=>validLibrary({...library,records:duplicate}),/duplicado/);
 const caseDuplicate=library.records.map(r=>({...r}));
 caseDuplicate[1].id=caseDuplicate[0].id.toLowerCase();
 assert.throws(()=>validLibrary({...library,records:caseDuplicate}),/duplicado/);
 assert.throws(()=>validLibrary({...library,records:[]}),/Biblioteca inválida/);
 const invalid=library.records.map(r=>({...r}));
 invalid[0].id='@invalid';
 assert.throws(()=>validLibrary({...library,records:invalid}),/inválido/);
});
test('Conteúdo e manifesto identificam o mesmo blob Git',()=>{
 const bytes=readFileSync(new URL('../biblioteca-tjes.json',import.meta.url));
 const digest=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
 assert.equal(digest,manifest.sourceBlobSha);
});
test('Página, scripts e serviços de API têm sintaxe válida',()=>{
 for(const path of ['../app.js','../editor.js','../api/_shared.js','../api/auth.js','../api/publish.js']){
  assert.doesNotThrow(()=>new Script(readFileSync(new URL(path,import.meta.url),'utf8')),path);
 }
});
test('Publicação pelo servidor exige integridade de origem e atualização atômica',()=>{
 const server=readFileSync(new URL('../api/publish.js',import.meta.url),'utf8');
 assert.match(server,/S\.session\(req\)/);
 assert.match(server,/x-tjes-csrf/);
 assert.match(server,/currentData\.sha!==payload\.expectedDataSha/);
 assert.match(server,/force:false/);
});

import { webcrypto } from 'node:crypto';
test('SHA calculado pela página corresponde ao blob Git da biblioteca',async()=>{
 const js=readFileSync(new URL('../app.js',import.meta.url),'utf8');
 const code=js.match(/async function gitBlobSha\([\s\S]*?\n}/)?.[0];
 assert.ok(code,'função de integridade encontrada');
 const fn=new Script(code+';gitBlobSha').runInNewContext({crypto:webcrypto,TextEncoder,Uint8Array});
 assert.equal(await fn(readFileSync(new URL('../biblioteca-tjes.json',import.meta.url),'utf8')),manifest.sourceBlobSha);
});
test('A página carrega os arquivos da interface',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 for(const file of ['app.css','editor.js','app.js'])assert.ok(html.includes(file),file);
 for(const id of ['view','editStart','editBar','editDownload','editDiscard','editStop','theme','toast'])assert.ok(html.includes('id="'+id+'"'),id);
});
