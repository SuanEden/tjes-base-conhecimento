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
test('Interface do painel e serviços de API têm sintaxe válida',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 const script=html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
 assert.ok(script,'script principal encontrado');
 assert.doesNotThrow(()=>new Script(script));
 for(const path of ['../api/_shared.js','../api/auth.js','../api/publish.js']){
  const js=readFileSync(new URL(path,import.meta.url),'utf8');
  assert.doesNotThrow(()=>new Script(js),path);
 }
});
test('Publicação exige integridade de origem e atualização atômica',()=>{
 const server=readFileSync(new URL('../api/publish.js',import.meta.url),'utf8');
 const client=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 assert.match(server,/expectedDataSha/);
 assert.match(server,/currentData\.sha!==payload\.expectedDataSha/);
 assert.match(server,/force:false/);
 assert.match(client,/expectedDataSha:baseBlobSha/);
});

import { webcrypto } from 'node:crypto';
test('SHA calculado pelo painel corresponde ao blob Git da biblioteca',async()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 const begin=html.indexOf('async function gitBlobSha('),end=html.indexOf('function previewTitle(',begin);
 assert.ok(begin>0&&end>begin,'função de integridade do painel encontrada');
 const fn=new Script(html.slice(begin,end)+';gitBlobSha').runInNewContext({crypto:webcrypto,TextEncoder,Uint8Array});
 const raw=readFileSync(new URL('../biblioteca-tjes.json',import.meta.url),'utf8');
 assert.equal(await fn(raw),manifest.sourceBlobSha);
});


test('Redesign mantém os pontos de integração da interface',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 for(const id of ['query','clearSearch','category','groupFilter','sortResults','results','article','new','export','admin','adminRole','adminPublishedCount','adminDraftCount','adminVersion','publication','pubStatus','login','publish','logout','backup','import','reset','file','ajuda','toast']){
  assert.ok(html.includes('id="'+id+'"')||html.includes("id='"+id+"'"),'ID obrigatório: '+id);
 }
 for(const target of ['conhecimentos','admin','publication','backup','ajuda']){
  assert.ok(html.includes('href="#'+target+'"'),'Navegação para #'+target);
 }
});
test('Redesign inclui navegação móvel e breakpoints responsivos',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 assert.ok(html.includes('<nav class="mobile-nav"'));
 assert.ok(html.includes('@media(max-width:900px)'));
 assert.ok(html.includes('@media(max-width:620px)'));
 assert.ok(html.includes('prefers-reduced-motion'));
 assert.ok(html.includes('focus-visible'));
});
test('Atalhos de pesquisa e proteção de rascunhos estão presentes',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 assert.ok(html.includes('clearSearch'));
 assert.ok(html.includes('event.metaKey'));
 assert.ok(html.includes('Salve ou cancele a edição antes de exportar o backup'));
});

test('Área administrativa protege operações de escrita por sessão',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 const auth=readFileSync(new URL('../api/auth.js',import.meta.url),'utf8');
 const publish=readFileSync(new URL('../api/publish.js',import.meta.url),'utf8');
 assert.match(html,/if\(!auth\?\.authenticated\)\{mode='view'/);
 assert.match(html,/auth\?\.authenticated\)acts\.append\(button\('Editar conhecimento'/);
 assert.match(html,/renderAdminDashboard\(\)/);
 assert.match(auth,/GITHUB_ALLOWED_USERS/);
 assert.match(auth,/SESSION_SECRET/);
 assert.match(auth,/PUBLIC_BASE_URL/);
 assert.match(publish,/S\.session\(req\)/);
 assert.match(publish,/x-tjes-csrf/);
});
test('Pesquisa oferece filtros por categoria e grupo e ordenação',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 assert.match(html,/id="groupFilter"/);
 assert.match(html,/id="sortResults"/);
 assert.match(html,/function groups\(\)/);
 assert.match(html,/function ranked\(\)/);
});
