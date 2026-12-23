const {chromium}=require('playwright'),assert=require('assert'),fs=require('fs');
(async()=>{const browser=await chromium.launch();fs.mkdirSync('artifacts',{recursive:true});
const base=process.env.SITE_URL||'http://127.0.0.1:4173/';
for(const [width,height] of [[1366,700],[390,750]]){
 const page=await browser.newPage({viewport:{width,height},acceptDownloads:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 // os testes não dependem do que está publicado no serviço do Google
 await page.route('**/publicar.json',r=>r.fulfill({json:{url:''}}));
 const shot=name=>page.screenshot({path:`artifacts/${name}-${width}.png`});
 const overflow=async()=>assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0,'sem rolagem lateral');
 const ready=async()=>{await page.locator('#view .empty',{hasText:'Carregando'}).waitFor({state:'detached',timeout:30000});await page.waitForTimeout(500)};
 const download=async selector=>{const [d]=await Promise.all([page.waitForEvent('download'),page.locator(selector).click()]);return fs.readFileSync(await d.path(),'utf8')};
 const fill=async values=>{for(const [label,value] of values)await page.locator('.edit-dialog label',{hasText:label}).locator('input,textarea').first().fill(value);await page.locator('.edit-dialog button',{hasText:'Salvar'}).click();await page.waitForTimeout(400)};
 await page.goto(base);await page.locator('.home').waitFor({timeout:30000});await overflow();await shot('inicio');
 await page.locator('#q').pressSequentially('certificado');await page.waitForTimeout(300);assert.ok(await page.locator('.hit').count()>10);
 assert.ok((await download('text=Exportar lista')).includes('Código'));
 await page.locator('.hit').first().click();await page.locator('article h1').waitFor();await page.locator('article button',{hasText:'Favoritar'}).click();await overflow();await shot('artigo');
 // a lista rola até o fim sem esmagar os itens
 await page.keyboard.press('Escape');await page.locator('.home').waitFor();assert.match(await page.locator('.home').locator('xpath=..').innerText(),/Seus favoritos/);
 await page.locator('.line').first().click();if(width>800){const box=await page.locator('.hit').nth(20).boundingBox();assert.ok(box.height>30)}
 // edição de conhecimento
 await page.locator('#editStart').click();assert.ok(await page.locator('#editDownload').isDisabled());
 await page.locator('article button',{hasText:'Editar'}).click();await fill([['Título','Título do teste'],['Passo a passo','Primeiro\n- detalhe\nSegundo']]);
 assert.equal(await page.locator('article h1').innerText(),'Título do teste');assert.match(await page.locator('article').innerText(),/detalhe/);
 // textos
 await page.locator('[data-tab=textos]').click();await page.locator('button',{hasText:'Novo texto'}).click();await fill([['Nome','Texto do teste'],['Texto','Conteúdo']]);
 assert.equal(await page.locator('article h1').innerText(),'Texto do teste');await overflow();await shot('textos');
 // unidades
 await page.locator('[data-tab=unidades]').click();await page.locator('.mapcard path').first().waitFor();assert.equal(await page.locator('.mapcard path').count(),78);await overflow();await shot('mapa');await page.locator('#q').pressSequentially('aracruz recepção');assert.equal(await page.locator('path.sel').count(),1);assert.match(await page.locator('.rank').innerText(),/5613/);await overflow();await shot('mapa-busca');await page.locator('#q').fill('xyzxyz');assert.match(await page.locator('.rank').innerText(),/Nada encontrado/);await page.locator('#q').fill('');assert.equal(await page.locator('path.sel').count(),0);await page.locator('path[data-comarca="Aracruz"]').dispatchEvent('click');assert.match(await page.locator('.rank').innerText(),/Aracruz/);await shot('mapa-filtro');await page.locator('.rank summary',{hasText:'Serviços do fórum'}).click();assert.ok(await page.locator('.rank .folder[open] .crow').count()>0);await overflow();await page.locator('button',{hasText:'Ver todos os contatos'}).click();if(width<800)await page.locator('.hit').first().click();await page.locator('button',{hasText:'Adicionar contato'}).click();await fill([['Unidade','Sala do teste']]);
 assert.match(await page.locator('#view').innerText(),/Sala do teste/);await overflow();await shot('unidades');
 const file=JSON.parse(await download('#editDownload'));assert.deepEqual(Object.keys(file).sort(),['biblioteca','textos','tipo','unidades']);
 assert.ok(file.biblioteca.records.some(r=>r.title==='Título do teste'&&r.guide.steps[0].items[0]==='detalhe'));
 await page.reload();await ready();assert.ok(await page.locator('#editBar').isVisible());assert.match(await page.locator('#view').innerText(),/./);
 await page.locator('#editStop').click();await page.locator('[data-tab=textos]').click();await page.locator('#q').fill('Texto do teste');await page.waitForTimeout(300);assert.equal(await page.locator('.hit').count(),0);
 await page.locator('#editStart').click();await page.locator('#editDiscard').click();await page.waitForTimeout(300);assert.ok(await page.locator('#editDownload').isDisabled());
 // grupos e favoritos dos textos
 const click=text=>page.locator('button:visible',{hasText:text}).first().click(),pick=(label,v)=>page.locator('.edit-dialog label',{hasText:label}).locator('select').selectOption(v),mine=()=>page.evaluate(()=>Object.fromEntries(['textos','unidades'].map(n=>[n,JSON.parse(localStorage.getItem('tjesRascunho-'+n))?.data])));
 await page.locator('[data-tab=textos]').click();await page.locator('#q').fill('');await page.locator('[data-tab=textos]').click();
 await click('Novo grupo');await fill([['Nome do grupo','Grupo do teste']]);await click('Novo texto');await fill([['Nome','Texto A'],['Observação','nota x'],['Texto','abc']]);
 await click('Favoritar');if(width<800)await click('Lista');await click('Editar grupo');await fill([['Nome do grupo','Grupo renomeado']]);let now=(await mine()).textos;
 assert.equal(now.grupos.at(-1).titulo,'📄 Grupo renomeado');assert.equal(now.grupos.at(-1).itens[0].nota,'nota x');assert.ok(now.grupos.at(-1).itens[0].favorito);
 await page.locator('[data-tab=textos]').click();assert.match(await page.locator('.home .list').first().innerText(),/Texto A/);await overflow();await shot('textos-edicao');
 await page.locator('.home .list .line',{hasText:'Texto A'}).click();await page.locator('article button',{hasText:'Editar'}).click();await pick('Grupo','0');await page.locator('.edit-dialog button',{hasText:'Salvar'}).click();await page.waitForTimeout(400);
 assert.equal((await mine()).textos.grupos[0].itens[0].nome,'Texto A');
 await page.locator('[data-tab=textos]').click();await page.locator('.home .panel',{hasText:'Grupo renomeado'}).click();if(width<800&&!await page.locator('button:visible',{hasText:'Editar grupo'}).count())await click('Lista');await click('Editar grupo');await page.locator('.edit-dialog button',{hasText:'Excluir'}).click();await page.waitForTimeout(400);
 assert.equal((await mine()).textos.grupos.length,now.grupos.length-1);
 // painel do mapa
 await page.locator('[data-tab=unidades]').click();await page.locator('[data-tab=unidades]').click();await page.locator('path[data-comarca="Aracruz"]').dispatchEvent('click');
 await page.locator('.rank summary',{hasText:'Serviços do fórum'}).click();await page.locator('.rank .folder[open] .iconbtn').first().click();await fill([['Telefone','9999-TESTE']]);
 assert.match(await page.locator('.rank').innerText(),/9999-TESTE/);await click('＋ Contato');await fill([['Unidade','Sala do mapa']]);await overflow();await shot('mapa-edicao');
 await click('Renomear ou excluir comarca');await fill([['Nome','Aracruz Teste']]);assert.match(await page.locator('.rank').innerText(),/Aracruz Teste/);
 await click('Renomear ou excluir comarca');await page.locator('.edit-dialog button',{hasText:'Excluir'}).click();await page.waitForTimeout(400);assert.ok(!(await mine()).unidades.locais.some(l=>l.comarca==='Aracruz Teste'));
 // renomear categoria
 await page.locator('[data-tab=base]').click();await page.locator('[data-tab=base]').click();await click('Renomear categoria');await fill([['Novo nome','Categoria do teste']]);
 assert.match(await page.locator('.home').innerText(),/Outros assuntos[\s\S]*Categoria do teste/i);await overflow();await shot('categoria');
 await page.locator('#editDiscard').click();await page.waitForTimeout(400);
 await page.locator('#theme').click();assert.equal(await page.evaluate(()=>document.documentElement.dataset.theme),'light');await overflow();
 assert.deepEqual(errors,[]);console.log(width+'x'+height+' ok');await page.close()}
// botão Publicar, com o serviço do Google simulado
{const page=await browser.newPage({viewport:{width:1366,height:700}}),errors=[],alerts=[],sent=[];let reply={ok:false,erro:'Senha incorreta.'};
 page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>{alerts.push(d.message());d.accept()});
 const url='https://script.google.com/macros/s/TESTE/exec';
 await page.route('**/publicar.json',r=>r.fulfill({json:{url}}));
 const stored=JSON.stringify({grupos:[{titulo:'⭐ Favoritos',itens:[{nome:'Vindo do Drive',codigo:'1',texto:'abc',nota:''}]}]});
 await page.route(url+'**',r=>{const headers={'access-control-allow-origin':'*'},name=new URL(r.request().url()).searchParams.get('arquivo');
  if(r.request().method()==='GET')return r.fulfill({body:name==='textos'?stored:'{"vazio":true}',headers});
  sent.push(JSON.parse(r.request().postData()));r.fulfill({json:reply,headers})});
 await page.goto(base+'#textos');await page.locator('.home').waitFor({timeout:30000});await page.locator('#editStart').click();
 assert.match(await page.locator('.home').innerText(),/Vindo do Drive/);assert.ok(await page.locator('#editPublish').isDisabled());
 await page.locator('button:visible',{hasText:'Novo texto'}).click();
 const save=async(values,button)=>{for(const [label,value] of values)await page.locator('.edit-dialog label',{hasText:label}).locator('input,textarea').first().fill(value);await page.locator('.edit-dialog button',{hasText:button}).click();await page.waitForTimeout(800)};
 await save([['Nome','Publicado no teste'],['Texto','Conteúdo']],'Salvar');
 await page.screenshot({path:'artifacts/publicar.png'});
 await page.locator('#editPublish').click();assert.equal(await page.locator('.edit-dialog input').getAttribute('type'),'password');await save([['Senha','errada']],'Publicar');
 assert.match(alerts.at(-1),/Senha incorreta.*continuam salvas/);assert.ok(await page.locator('#editPublish').isEnabled());
 reply={ok:true,arquivos:{textos:'x'}};await page.locator('#editPublish').click();await save([['Senha','senha-certa']],'Publicar');
 assert.match(alerts.at(-1),/Publicado/);const file=sent.at(-1).arquivos.textos;assert.match(file.base,/^[0-9a-f]{40}$/);assert.match(file.conteudo,/Publicado no teste/);
 assert.ok(await page.locator('#editPublish').isDisabled());assert.match(await page.locator('#view').innerText(),/Publicado no teste/);
 assert.deepEqual(errors,[]);console.log('publicar ok');await page.close()}
await browser.close()})().catch(e=>{console.error(e);process.exit(1)});
