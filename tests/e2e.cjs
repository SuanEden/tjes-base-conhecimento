const {chromium}=require('playwright'),assert=require('assert'),fs=require('fs');
(async()=>{const browser=await chromium.launch();fs.mkdirSync('artifacts',{recursive:true});
const base=process.env.SITE_URL||'http://127.0.0.1:4173/';
for(const [width,height] of [[1366,700],[390,750]]){
 const page=await browser.newPage({viewport:{width,height},acceptDownloads:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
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
 await page.locator('[data-tab=unidades]').click();await page.locator('.mapcard path').first().waitFor();assert.equal(await page.locator('.mapcard path').count(),78);await overflow();await shot('mapa');await page.locator('#q').pressSequentially('aracruz recepção');assert.equal(await page.locator('path.sel').count(),1);assert.match(await page.locator('.rank').innerText(),/5613/);await overflow();await shot('mapa-busca');await page.locator('#q').fill('xyzxyz');assert.match(await page.locator('.rank').innerText(),/Nada encontrado/);await page.locator('#q').fill('');assert.equal(await page.locator('path.sel').count(),0);await page.locator('path[data-comarca="Aracruz"]').dispatchEvent('click');assert.match(await page.locator('.rank').innerText(),/Aracruz/);await shot('mapa-filtro');await page.locator('.rank summary',{hasText:'Serviços do fórum'}).click();assert.ok(await page.locator('.rank .folder[open] .mini-row').count()>0);await overflow();await page.locator('button',{hasText:'Ver todos os contatos'}).click();if(width<800)await page.locator('.hit').first().click();await page.locator('button',{hasText:'Adicionar contato'}).click();await fill([['Unidade','Sala do teste']]);
 assert.match(await page.locator('#view').innerText(),/Sala do teste/);await overflow();await shot('unidades');
 const file=JSON.parse(await download('#editDownload'));assert.deepEqual(Object.keys(file).sort(),['biblioteca','textos','tipo','unidades']);
 assert.ok(file.biblioteca.records.some(r=>r.title==='Título do teste'&&r.guide.steps[0].items[0]==='detalhe'));
 await page.reload();await ready();assert.ok(await page.locator('#editBar').isVisible());assert.match(await page.locator('#view').innerText(),/./);
 await page.locator('#editStop').click();await page.locator('[data-tab=textos]').click();await page.locator('#q').fill('Texto do teste');await page.waitForTimeout(300);assert.equal(await page.locator('.hit').count(),0);
 await page.locator('#editStart').click();await page.locator('#editDiscard').click();await page.waitForTimeout(300);assert.ok(await page.locator('#editDownload').isDisabled());
 await page.locator('#theme').click();assert.equal(await page.evaluate(()=>document.documentElement.dataset.theme),'light');await overflow();
 assert.deepEqual(errors,[]);console.log(width+'x'+height+' ok');await page.close()}
await browser.close()})().catch(e=>{console.error(e);process.exit(1)});
