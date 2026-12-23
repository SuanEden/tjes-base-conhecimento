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
 for(const id of ['view','editStart','editBar','editPublish','editDownload','editDiscard','editStop','theme','toast'])assert.ok(html.includes('id="'+id+'"'),id);
});

/* script do Google que guarda as publicações feitas pelo site */
function publisher(tries={},password='senha-de-teste'){
 const gitSha=s=>{const b=Buffer.from(s);return createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')};
 const github=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
 const drive=new Map(),props={},log=[];let next=0;
 const create=(name,content)=>{const id='f'+ ++next;drive.set(id,{name,content});log.push(name);return file(id)};
 const file=id=>({getId:()=>id,getBlob:()=>({getDataAsString:()=>drive.get(id).content}),setContent:c=>{drive.get(id).content=c;log.push('set '+drive.get(id).name)}});
 const context={JSON,LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},
  CacheService:{getScriptCache:()=>({get:k=>tries[k],put:(k,v)=>{tries[k]=v}})},
  PropertiesService:{getScriptProperties:()=>({getProperty:k=>props[k],setProperty:(k,v)=>{props[k]=v}})},
  ContentService:{MimeType:{JSON:'json'},createTextOutput:text=>({setMimeType:()=>({text,...JSON.parse(text)})})},
  DriveApp:{getFileById:file,getFoldersByName:()=>({hasNext:()=>true,next:()=>({createFile:create})})},
  Utilities:{DigestAlgorithm:{SHA_1:'sha1'},newBlob:s=>({getBytes:()=>[...new Int8Array(Buffer.from(s))]}),computeDigest:(a,bytes)=>[...new Int8Array(createHash(a).update(Buffer.from(Int8Array.from(bytes).buffer)).digest())]},
  UrlFetchApp:{fetch:url=>({getResponseCode:()=>200,getContentText:()=>github(url.split('/main/')[1])})}};
 new Script(github('publicar/Code.gs').replace("var SENHA = 'troque-esta-senha';","var SENHA = '"+password+"';")).runInNewContext(context);
 const send=(senha,arquivos)=>context.doPost({postData:{contents:JSON.stringify({senha,arquivos})}});
 return{send,get:arquivo=>context.doGet({parameter:{arquivo}}),log,github,gitSha};
}
test('Publicação exige trocar a senha e bloqueia depois de várias tentativas',()=>{
 assert.match(publisher({},'troque-esta-senha').send('troque-esta-senha',{}).erro,/Troque a senha/);
 const p=publisher();
 assert.equal(p.send('errada',{}).erro,'Senha incorreta.');
 for(let i=0;i<8;i++)p.send('errada',{});
 assert.match(p.send('senha-de-teste',{}).erro,/Aguarde/);
});
test('Publicação não grava por cima de versão mais nova nem arquivo desconhecido',()=>{
 const p=publisher(),units=p.github('unidades.json');
 assert.ok(p.send('senha-de-teste',{unidades:{base:'antigo',conteudo:units}}).conflito);
 assert.equal(p.send('senha-de-teste',{'app.js':{base:'x',conteudo:'1'}}).ok,false);
 assert.equal(p.send('senha-de-teste',{unidades:{base:p.gitSha(units),conteudo:'{"locais":[]}'}}).ok,false);
 assert.deepEqual(p.log,[]);
});
test('Publicação guarda no Drive, mantém a versão anterior e devolve na leitura',()=>{
 const p=publisher(),before=p.github('biblioteca-tjes.json'),next=JSON.stringify({...library,records:library.records.slice(1)});
 assert.equal(p.get('biblioteca').vazio,true);
 const result=p.send('senha-de-teste',{biblioteca:{base:p.gitSha(before),conteudo:next}});
 assert.equal(result.ok,true);assert.equal(result.arquivos.biblioteca,p.gitSha(next));
 assert.equal(p.get('biblioteca').text,next);assert.equal(p.log.length,2);
 // a segunda publicação confere com o que está no Drive
 assert.ok(p.send('senha-de-teste',{biblioteca:{base:p.gitSha(before),conteudo:next}}).conflito);
 assert.equal(p.send('senha-de-teste',{biblioteca:{base:p.gitSha(next),conteudo:before}}).ok,true);
 assert.equal(p.get('biblioteca').text,before);
});
