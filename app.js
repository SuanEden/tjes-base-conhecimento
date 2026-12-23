
'use strict';
let R=[],original=null,baseSha='',T=null,U=null,published={},editing=false;
const HEADINGS={'PROBLEMA':'❓ Problema','AMBIENTE':'🖥️ Ambiente','CAUSA':'🔎 Causa','SOLUÇÃO':'✅ Solução','PROCEDIMENTO':'🛠️ Procedimento','INFORMAÇÕES GERAIS':'ℹ️ Informações gerais','PÚBLICO-ALVO':'👥 Público-alvo','COMENTÁRIOS DE REVISÃO':'📝 Comentários de revisão'};
const STEP=/^(?:passo\s*)?(\d{1,2})\s*(?:[)ºª°]|\.(?!\d)|[-–](?=\s))\s*(.+)$/i,BULLET=/^(?:[·•▪●*¿]|[-–](?=\s)|o(?=\s{2,}))\s*(.+)$/;
function sections(text){const out=[];let current=null;
 for(const line of String(text||'').split(/\r?\n/)){const key=line.trim().replace(/\s*:$/,'').toUpperCase();
  if(HEADINGS[key]){current={title:HEADINGS[key],lines:[]};out.push(current);continue}
  if(/— Base de Conhecimento\s+Exportado em/.test(line))continue;
  if(current)current.lines.push(line)}
 return out}
function blocks(lines){const out=[];let last=null,width=0,gap=true;
 for(const raw of lines){const line=raw.trim();if(!line){gap=true;continue}
  const step=line.match(STEP),bullet=!step&&line.match(BULLET);
  if(step)out.push(last={type:'step',n:step[1],text:step[2]});
  else if(bullet)out.push(last={type:'bullet',text:bullet[1]});
  else if(last&&width>=55&&!/[.:;!?"”]$/.test(last.text))last.text+=(/(https?:|wp-)\S*[-\/]$/.test(last.text)?'':' ')+line;
  else out.push(last={type:'text',text:line,gap});
  width=raw.trimEnd().length;gap=false}
 return out}
const CLOSING=/((mensagem|texto|modelo|resposta)\b.{0,40}\b(encerr|fechamento|fechar|finaliz)|^(mensagem de |texto de )?(encerramento|fechamento)\s*:|encerr\w*.{0,40}(seguinte (texto|mensagem)|utilizando a mensagem))/i,COLLECT=/(solicitar|coletar|pedir|perguntar|informa[çc][õo]es necess[áa]rias|dados necess[áa]rios|informar os seguintes).*:$/i,FIELD=/^[A-ZÀ-Ú][^:.]{2,40}:\s*[_.\s]*$/;
const quotes=s=>s.split('“').length-s.split('”').length;
const DATA_FIELD=/(^|\s|\/)(nome|cpf|telefone|ramal|contato|e-?mail|matr[íi]cula|lota[çc][ãa]o|unidade|setor|comarca|vara|processo|patrim[ôo]nio|login|usu[áa]rio|perfil|cargo|n[úu]mero|data|hor[áa]rio|ip|modelo|justificativa)(?![\p{L}])/iu,NOT_FIELD=/(passo|seguinte|abaixo|através|exemplo|observa|aten[çc][ãa]o|mensagem|acess|clicar|verifica|procedimento)/i;
// separa o conhecimento em: passos, descrição, informações para coletar e fechamento (só com o que está escrito)
function guide(text){const g={steps:[],description:[],collect:[],closing:[],extra:[]};
 for(const s of sections(text)){const list=blocks(s.lines);
  if(s.title===HEADINGS['PROBLEMA']){g.description.push(...list.map(b=>(b.type==='bullet'?'• ':b.type==='step'?b.n+') ':'')+b.text));continue}
  if(s.title!==HEADINGS['SOLUÇÃO']&&s.title!==HEADINGS['PROCEDIMENTO']){if(list.length)g.extra.push({title:s.title,lines:list.map(b=>b.text)});continue}
  let closing=false,quoted=false,depth=0,collecting=false,parent=null;
  for(const b of list){
   if(!closing&&b.text.length<120&&CLOSING.test(b.text)){closing=true;g.steps.push({text:b.text.includes(':')?b.text.slice(0,b.text.indexOf(':')+1):b.text,items:[]});const rest=b.text.slice(b.text.indexOf(':')+1).trim();if(b.text.includes(':')&&rest){g.closing.push(rest);quoted=rest.startsWith('“');depth=quotes(rest);if(quoted&&depth<=0)closing=false}parent=null;collecting=false;continue}
   if(closing){if(!g.closing.length)quoted=b.text.startsWith('“');depth+=quotes(b.text);g.closing.push((b.type==='bullet'?'• ':b.type==='step'?b.n+') ':'')+b.text);if(quoted&&depth<=0)closing=false;continue}
   if(/^#\s*[A-Z]{3,4}\d{4}$/.test(b.text))continue;
   if(/^<?https?:\/\/\S+$/.test(b.text)&&g.steps.length){g.steps[g.steps.length-1].items.push(b.text);continue}
   if(FIELD.test(b.text)&&DATA_FIELD.test(b.text)&&!NOT_FIELD.test(b.text)&&b.text!==b.text.toUpperCase().replace(/^CPF:?$/,'')&&b.text.split(/\s+/).length<=6){g.collect.push(b.text.replace(/[:_.\s]+$/,''))}else if(collecting&&b.type!=='text')g.collect.push(b.text);else collecting=COLLECT.test(b.text);
   if(b.type==='bullet'&&parent){parent.items.push(b.text);continue}
   const step={text:b.text,items:[]};g.steps.push(step);parent=/:$/.test(b.text)?step:b.type==='bullet'?null:parent&&b.type==='step'?null:null}
 }
 g.collect=[...new Set(g.collect)];return g}
async function gitBlobSha(text){
 if(!globalThis.crypto?.subtle)throw Error('Navegador sem suporte à verificação de integridade');
 const bytes=new TextEncoder().encode(text),header=new TextEncoder().encode('blob '+bytes.length+'\0');
 const full=new Uint8Array(header.length+bytes.length);
 full.set(header);full.set(bytes,header.length);
 const digest=await crypto.subtle.digest('SHA-1',full);
 return [...new Uint8Array(digest)].map(x=>x.toString(16).padStart(2,'0')).join('');
}
const SIGLAS=/^(PJE|PJe|SEI|TJES|IDM|AJG|IRIS|SIEP|STI|CPF|DJE|PDF|VPN|E-JUD|PROJUDI|OAB|CNJ|RH|TI)$/i;
function title(r){if(r.title!==r.title.toUpperCase())return r.title;const w=r.title.toLowerCase().split(' ').map(x=>SIGLAS.test(x)?x.toUpperCase():x).join(' ');return w.charAt(0).toUpperCase()+w.slice(1)}
const $=s=>document.querySelector(s),el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e};
const norm=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
const views=r=>Number((/\bEM\s+(\d+)\s+\d+\s+VISUALIZA/.exec(r.text)||[])[1])||0;
let index=[];
const reindex=()=>{index=R.map(r=>({r,t:norm(r.id+' '+r.title),x:norm(r.group+' '+r.text),v:views(r)})).sort((a,b)=>b.v-a.v)};
const guideOf=r=>r.guide?{...r.guide,extra:guide(r.text).extra}:guide(r.text);
const slug=c=>({faq:'Perguntas frequentes',servicos:'Serviços',grupos:'Grupos',cat0009:'Conhecimento'})[String(c).toLowerCase()]||c||'Sem categoria';
const GROUPS={'Processo judicial':['PJe','Projudi','E-Jud','2ª Instância','SIEP (descontinuado)','Outros sistemas judiciais'],'Sistemas administrativos':['SEI','Sistemas administrativos','Malote Digital','Sistemas conveniados'],'Acesso e segurança':['Senhas e acessos','Certificado digital e token','E-mail'],'Equipamentos e rede':['Computador e programas','Impressora e scanner','Rede e internet','Telefonia e videoconferência'],'Outros':['Atendimento e chamados','Outros (classificar)']};
let tab='base',q='',cat='',open=null,fav=get('tjesFavoritos',[]),recent=get('tjesRecentes',[]);
function toast(m){const t=$('#toast');t.textContent=m;t.className='on';clearTimeout(t.h);t.h=setTimeout(()=>t.className='',1600)}
function copy(text,button){navigator.clipboard?.writeText(text).then(()=>{toast('✓ Copiado');if(button?.classList){button.classList.add('ok');setTimeout(()=>button.classList.remove('ok'),900)}},()=>toast('Não foi possível copiar'))}
const btn=(label,cls,run)=>{const b=el('button',cls,label);b.onclick=e=>{e.preventDefault();e.stopPropagation();run(b)};return b};
function marked(node,text,term=q){const words=norm(term).split(/\s+/).filter(w=>w.length>1),n=norm(text);let at=-1,len=0;for(const w of words){const i=n.indexOf(w);if(i>=0&&n.length===text.length){at=i;len=w.length;break}}if(at<0){node.textContent=text;return node}node.append(text.slice(0,at),el('mark','',text.slice(at,at+len)),text.slice(at+len));return node}
function results(){const words=norm(q).split(/\s+/).filter(Boolean);let list=index.filter(i=>(!cat||(cat==='★'?fav.includes(i.r.id):i.r.category===cat))&&words.every(w=>i.t.includes(w)||i.x.includes(w)));
 if(words.length)list=list.map(i=>({...i,s:words.reduce((n,w)=>n+(i.t.includes(w)?10:1),0)})).sort((a,b)=>b.s-a.s||b.v-a.v);return list.map(i=>i.r)}
function searchBox(value,placeholder,onInput){const box=el('label','search'),input=el('input');box.append(el('span','n','⌕'),input,el('kbd','','/'));input.id='q';input.value=value;input.placeholder=placeholder;input.autocomplete='off';input.oninput=()=>onInput(input.value);return box}
function show(r){open=r.id;tab='base';recent=[r.id,...recent.filter(x=>x!==r.id)].slice(0,20);put('tjesRecentes',recent);render()}
const line=r=>{const b=btn('','line',()=>show(r));b.append(el('code','',r.id),el('span','',title(r)));return b};
function home(){const s=el('div','scroll'),c=el('div','col'),hero=el('div','hero');hero.append(el('h1','','O que você precisa resolver?'),el('p','',R.length+' conhecimentos do Service Desk'),searchBox('','Assunto, sistema, erro ou código',v=>{q=v;render(true)}));c.append(hero);if(editing){const tools=el('div','edit-tools');tools.append(newButton(),categoryButton());c.append(tools)}
 for(const [heading,ids] of [['Vistos por você',recent],['Seus favoritos',fav]]){const found=ids.map(id=>R.find(r=>r.id===id)).filter(Boolean).slice(0,5);if(!found.length)continue;const strip=el('div','strip');for(const r of found){const card=btn('','contact mini',()=>show(r));card.append(el('code','',r.id),el('span','',title(r)));strip.append(card)}c.append(el('h2','',heading),strip)}
 const cols=el('div','home'),left=el('div'),rightCol=el('div');const top=el('div','list');top.append(...index.slice(0,8).map(i=>line(i.r)));left.append(el('h2','','Mais consultados'),top);rightCol.append(el('h2','','Navegar por assunto'));
 const g=el('div','stack0'),known=new Set(Object.values(GROUPS).flat()),others=[...new Set(R.map(r=>r.category))].filter(k=>k&&!known.has(k));Object.entries(others.length?{...GROUPS,'Outros assuntos':others}:GROUPS).forEach(([name,cats],gi)=>{const p=el('div','panel c'+gi),h=el('h3');h.append(el('span','ico',['⚖️','🗂️','🔐','🖨️','💬','📁'][gi]),name);p.append(h);for(const k of cats){const n=R.filter(r=>r.category===k).length;if(!n)continue;const b=btn(k+' ','chip',()=>{cat=k;q='';open=results()[0]?.id;render()});b.append(el('span','',n));p.append(b)}g.append(p)});rightCol.append(g);cols.append(left,rightCol);c.append(cols);s.append(c);return s}
function section(title,action){const s=el('section','sec'),h=el('header');h.append(el('h3','',title));if(action)h.append(btn('Copiar','',b=>copy(action,b)));s.append(h);return s}
function plain(s,x){const d=el('div','step'),i=el('i','',s.querySelectorAll('.step').length+1);d.onclick=()=>d.classList.toggle('done');d.append(i,el('div','',x));s.append(d)}
function article(r){const a=el('article');if(!r){a.append(el('div','empty','Nada encontrado. Tente outra palavra ou outro assunto.'));return a}const g=guideOf(r);
 a.append(el('div','crumb',[slug(r.category),r.group,r.id].filter(Boolean).join(' › ')),el('h1','',title(r)));const bar=el('div','bar');
 bar.append(btn('← Lista','btn back',()=>{open=null;render()}));if(g.steps.length)bar.append(btn('Copiar passo a passo','btn p',()=>copy(g.steps.map((s,i)=>(i+1)+'. '+s.text+s.items.map(x=>'\n   - '+x).join('')).join('\n'))));
 bar.append(btn('Copiar artigo','btn',()=>copy(r.text)),btn(fav.includes(r.id)?'★ Favorito':'☆ Favoritar','btn',()=>{fav=fav.includes(r.id)?fav.filter(x=>x!==r.id):[r.id,...fav];put('tjesFavoritos',fav);render()}));if(editing)bar.append(btn('✏️ Editar','btn',()=>editArticle(r)));a.append(bar);const grid=el('div','grid'),main=el('div','text-col'),aside=el('aside');
 if(g.description.length){const s=section('Quando usar');for(const d of g.description)s.append(el('p','',d));main.append(s)}
 if(g.collect.length){const s=section('Antes de começar, peça',g.collect.map(x=>x+': ').join('\n'));for(const x of g.collect){const l=el('label','check'),i=el('input');i.type='checkbox';l.append(i,el('span','',x));s.append(l)}aside.append(s)}
 if(g.steps.length){const s=section('Passo a passo');let num=0;g.steps.forEach(st=>{const bare=x=>x.replace(/[:_.\s]+$/,'');if(g.collect.includes(bare(st.text))&&!st.items.length)return;if(g.collect.length&&/(coletad|coletar|solicitar).*:$/i.test(st.text)&&st.items.every(x=>g.collect.includes(bare(x))||g.collect.includes(x)))return;if(/:$/.test(st.text)&&st.text.length<90){num=0;s.append(el('h4','sub',st.text.replace(/:$/,'')));for(const x of st.items)plain(s,x);return}const d=el('div','step'),body=el('div','',st.text);d.title='Clique para marcar como feito';d.onclick=()=>d.classList.toggle('done');if(st.items.length){const u=el('ul');u.append(...st.items.map(x=>el('li','',x)));body.append(u)}d.append(el('i','',++num),body);s.append(d)});main.append(s)}
 if(g.closing.length){const s=section('Fechamento do chamado',g.closing.join('\n'));s.append(el('pre','',g.closing.join('\n')));aside.append(s)}
 for(const e of g.extra||[]){const s=section(e.title.replace(/^\S+\s/,''));for(const x of e.lines)s.append(el('p','',x));main.append(s)}
 const d=el('details','sec');d.append(el('summary','','Texto original'),el('pre','',r.text));if(!g.steps.length&&!g.description.length&&!(g.extra||[]).length)d.open=true;main.append(d);grid.append(main);if(aside.childElementCount){grid.classList.add('two');grid.append(aside)}a.append(grid);return a}
function browse(){const list=results();if(open===null&&innerWidth>800)open=list[0]?.id;const wrap=el('div','split'+(open?' reading':'')),side=el('div','side'),top=el('div','top'),sel=el('select');
 sel.append(new Option('Todos os assuntos',''),new Option('★ Favoritos','★'),...[...new Set(R.map(r=>r.category))].sort().map(c=>new Option(slug(c),c)));sel.value=cat;sel.onchange=()=>{cat=sel.value;open=null;render()};
 if(editing)top.append(newButton(),categoryButton());top.append(searchBox(q,'Pesquisar',v=>{q=v;open=innerWidth>800?results()[0]?.id:null;render(true)}),sel,el('div','n',list.length+' resultado(s) · ↑ ↓ para navegar'),btn('⇩ Exportar lista','btn',exportList));const hits=el('div','scroll');
 for(const r of list.slice(0,80)){const b=btn('','hit'+(r.id===open?' on':''),()=>show(r));b.append(marked(el('b'),title(r)),el('small','',r.id+' · '+slug(r.category)));hits.append(b)}if(list.length>80)hits.append(el('div','empty','Refine a busca para ver o restante.'));
 side.append(top,hits);const main=el('div','scroll main');main.append(article(R.find(r=>r.id===open)));wrap.append(side,main);return wrap}
/* Textos e Unidades seguem o mesmo padrão dos Conhecimentos: início com busca, depois lista à esquerda e leitura à direita */
let tq='',tg=0,ts=null,tsplit=false,uq='',uc='',us=null,usplit=false;
function hero(heading,sub,box){const h=el('div','hero');h.append(el('h1','',heading),el('p','',sub),box);return h}
function page(heroBox,newBtn,leftTitle,rows,rightTitle,panels){const s=el('div','scroll'),c=el('div','col'),cols=el('div','home'),left=el('div'),right=el('div'),list=el('div','list'),stack=el('div','stack0');
 c.append(heroBox);if(editing&&newBtn)c.append(newBtn);list.append(...rows);stack.append(...panels);left.append(el('h2','',leftTitle),list);right.append(el('h2','',rightTitle),stack);cols.append(left,right);c.append(cols);s.append(c);return s}
function row(code,name,run){const b=btn('','line',run);b.append(el('code','',code),el('span','',name));return b}
function split(reading,head,hits,content){const wrap=el('div','split'+(reading?' reading':'')),side=el('div','side'),top=el('div','top'),list=el('div','scroll'),main=el('div','scroll main');top.append(...head);list.append(...hits);main.append(content);side.append(top,list);wrap.append(side,main);return wrap}
function hit(on,name,sub,run){const b=btn('','hit'+(on?' on':''),run);b.append(marked(el('b'),name,tab==='textos'?tq:uq),el('small','',sub));return b}
const wide=()=>innerWidth>800;
function withBlanks(text){const pre=el('pre');String(text).split(/(\[[^\]\n]{2,40}\])/).forEach((part,i)=>pre.append(i%2?el('mark','',part):part));return pre}
const groupName=g=>g.titulo.replace(/^\S+\s/,''),groupIcon=g=>g.titulo.split(' ')[0];
function textHits(){const n=norm(tq);return T.grupos.flatMap((g,i)=>(tq||i===tg)?g.itens.map(it=>({it,i})):[]).filter(x=>norm(x.it.nome+' '+x.it.codigo+' '+x.it.texto).includes(n))}
function openText(it,i){ts=it;tg=i;tsplit=true;render()}
function textos(){const total=T.grupos.reduce((n,g)=>n+g.itens.length,0);
 if(!tq&&!tsplit){const panels=T.grupos.map((g,i)=>{const b=btn('','panel card c'+i%5,()=>{tg=i;tsplit=true;ts=null;render()});b.append(el('span','ico',groupIcon(g)),el('h3','',groupName(g)),el('span','n',g.itens.length+' textos'));return b});
  return page(hero('Qual texto você precisa?',total+' textos da extensão, prontos para copiar',searchBox('','Nome, código ou trecho do texto',v=>{tq=v;render(true)})),textTools(btn('＋ Novo grupo','btn',()=>editGroup())),'Favoritos',favTexts().map(({it,i})=>row(it.codigo||'—',it.nome,()=>openText(it,i))),'Grupos',panels)}
 const found=textHits();let cur=found.find(x=>x.it===ts);if(!cur&&wide())cur=found[0];
 const chips=el('div','chips');T.grupos.forEach((g,i)=>chips.append(btn(groupName(g),'chip'+(!tq&&i===tg?' on':''),()=>{tq='';tg=i;ts=null;tsplit=true;render()})));
 const head=[searchBox(tq,'Pesquisar nos textos',v=>{tq=v;ts=null;tsplit=true;render(true)}),chips,el('div','n',found.length+' texto(s) · ↑ ↓ para navegar')];if(editing)head.push(textTools(btn('✏️ Editar grupo','btn',()=>editGroup(T.grupos[tg])),btn('＋ Novo grupo','btn',()=>editGroup())));
 const a=el('article');if(!cur)a.append(el('div','empty','Nenhum texto encontrado.'));else{const it=cur.it,bar=el('div','bar');
  a.append(el('div','crumb',[groupName(T.grupos[cur.i]),it.codigo,it.nota].filter(Boolean).join(' › ')),el('h1','',it.nome),bar);
  bar.append(btn('← Lista','btn back',()=>{ts=null;render()}),btn('Copiar texto','btn p',b=>copy(it.texto,b)));if(editing)bar.append(btn('✏️ Editar','btn',()=>{tg=cur.i;editText(it)}),btn(isFavText(it)?'★ Favorito':'☆ Favoritar','btn',()=>toggleFavText(it)));
  const s=section('Texto');s.append(withBlanks(it.texto));a.append(s,el('p','n note','A extensão usa estes textos. Os campos destacados são para preencher.'))}
 return split(!!ts,head,found.map(x=>hit(cur&&x.it===cur.it,x.it.nome,[x.it.codigo,groupName(T.grupos[x.i])].filter(Boolean).join(' · '),()=>openText(x.it,x.i))),a)}
function placeHits(){const n=norm(uq),out=[];for(const p of U.locais){if(uc&&p.comarca!==uc)continue;const all=norm(p.comarca+' '+p.local+' '+p.endereco).includes(n),units=all?p.unidades:p.unidades.filter(u=>norm(u.join(' ')).includes(n));if(all||units.length)out.push({p,units})}return out}
function openPlace(p){us=p;usplit=true;render()}
const comarcas=()=>[...new Set(U.locais.map(l=>l.comarca))].sort((a,b)=>a.localeCompare(b,'pt-BR'));
/* painel das unidades: mapa das comarcas, números e ranking */
let MAPA=null;
const countyKey=s=>norm(s).trim();
function byCounty(){const m=new Map();for(const l of U.locais){const c=m.get(countyKey(l.comarca))||{name:l.comarca,contacts:0,places:0};c.contacts+=l.unidades.length;c.places++;m.set(countyKey(l.comarca),c)}return m}
const pickCounty=c=>{uc=c;us=null;usplit=true;render()};
const pct=(n,total)=>!n?0:Math.round(n/total*100)||'<1';
function countUp(node,end){if(typeof end!=='number'){node.textContent=end;return}if(matchMedia('(prefers-reduced-motion:reduce)').matches){node.textContent=end;return}const start=performance.now(),step=now=>{const p=Math.min(1,(now-start)/700);node.textContent=Math.round(end*(1-(1-p)**3));if(p<1)requestAnimationFrame(step)};node.textContent=0;requestAnimationFrame(step)}
function svgEl(tag,attrs){const e=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const k in attrs)e.setAttribute(k,attrs[k]);return e}
function mapCard(data,select){const card=el('div','panel mapcard'),tip=el('div','tip'),svg=svgEl('svg',{viewBox:'-4 -4 '+(MAPA.largura+8)+' '+(MAPA.altura+8),role:'img','aria-label':'Mapa das comarcas do Espírito Santo'});tip.hidden=true;
 const sorted=[...data.values()].map(c=>c.contacts).sort((a,b)=>a-b),cuts=[.25,.5,.75,.9].map(p=>sorted[Math.floor(p*(sorted.length-1))]);
 const level=n=>1+cuts.filter(c=>n>c).length;
 for(const [name,d] of MAPA.municipios){const c=data.get(countyKey(name)),path=svgEl('path',{d,class:c?'m l'+level(c.contacts):'m none','data-comarca':c?c.name:name});
  path.onpointermove=e=>{const box=card.getBoundingClientRect();tip.hidden=false;tip.replaceChildren(el('b','',name),el('span','',c?c.contacts+' contatos · '+c.places+' endereço(s)':'Sem fórum nesta lista'));tip.style.left=Math.min(e.clientX-box.left+14,box.width-200)+'px';tip.style.top=(e.clientY-box.top+14)+'px'};
  path.onpointerleave=()=>{tip.hidden=true};if(c){path.setAttribute('tabindex','0');path.onclick=()=>select(c.name);path.onkeydown=e=>{if(e.key==='Enter')select(c.name)}}svg.append(path)}
 const legend=el('div','legend');legend.append(el('span','n','Contatos por comarca:'));
 const edges=[sorted[0],...cuts,sorted[sorted.length-1]];for(let i=0;i<5;i++){const item=el('span','n');item.append(el('i','l'+(i+1)),(i?edges[i]+1:edges[0])+'–'+edges[i+1]);legend.append(item)}
 const none=el('span','n');none.append(el('i','none'),'sem fórum');legend.append(none);card.append(svg,legend,tip);return card}
let chosen=null,mapTerm='';
/* contatos em pastas e subpastas */
const openedFolders=new Set();
const folderKind=n=>/^central|contadoria|cejusc|distribui/i.test(n)?2:/secretaria inteligente/i.test(n)?0:/vara|juizado/i.test(n)?1:3;
const KIND_NAMES=['Secretarias Inteligentes','Varas e Juizados','Centrais e Contadoria','Serviços do fórum'];
function folder(key,name,count,force){const d=el('details','folder'),s=el('summary');s.append(el('span','',name),el('span','badge',count));d.append(s);d.open=force||openedFolders.has(key);d.ontoggle=()=>{if(!force)openedFolders[d.open?'add':'delete'](key)};return d}
const byName=(a,b)=>a.localeCompare(b,'pt-BR',{numeric:true});
// uma linha por contato; o e-mail que se repete aparece uma vez só, no alto da pasta
function fill(box,rows,term,p){const count=new Map();for(const r of rows)if(r.u[3])count.set(r.u[3],(count.get(r.u[3])||0)+1);
 const [mail,times]=[...count].sort((a,b)=>b[1]-a[1])[0]||[],shared=times>1?mail:'';
 if(shared){const top=btn('✉️ '+shared,'copyline shared',b=>copy(shared,b));top.title='E-mail desta pasta (clique para copiar)';box.append(top)}
 for(const {label,u} of rows){const line=el('div','crow'),who=el('div','who'),how=el('div','how'),extra=label.match(/^(.*?)\s*\((Assessoria[^)]*)\)$/);
  const name=el('span');marked(name,extra?extra[1]:label,term);who.append(name);if(extra)who.append(el('small','n',extra[2]));
  if(u[2])how.append(btn(u[2],'phone',b=>copy(u[2],b)));if(u[3]&&u[3]!==shared)how.append(btn(u[3],'copyline mail',b=>copy(u[3],b)));
  if(editing){const b=btn('✏️','iconbtn',()=>editUnit(p,u));b.title='Editar contato';b.setAttribute('aria-label','Editar contato');how.append(b)}line.append(who,how);box.append(line)}}
function folders(p,units,force,term){const out=[];KIND_NAMES.forEach((kind,k)=>{const mine=units.filter(u=>folderKind(u[0])===k);if(!mine.length)return;const key=p.comarca+'|'+p.local+'|'+kind,top=folder(key,kind,mine.length,force);top.classList.add('c'+k);
 if(k<2)for(const name of [...new Set(mine.map(u=>u[0]))].sort(byName)){const inside=mine.filter(u=>u[0]===name),sub=folder(key+'|'+name,name,inside.length,force);fill(sub,inside.map(u=>({label:u[1]||'Geral',u})),term,p);top.append(sub)}
 else fill(top,mine.map(u=>({label:[u[0],u[1]].filter(Boolean).join(' · '),u})),term,p);out.push(top)});return out}
function placeHead(name,address,go,p){const box=el('div','place-head'),text=el('div');text.append(go?btn(name,'place',go):el('b','',name),el('p','n',address));if(editing&&p){const tools=el('div','edit-tools');tools.append(btn('✏️ Editar endereço','btn',()=>editPlace(p)),btn('＋ Contato','btn',()=>editUnit(p)));text.append(tools)}box.append(text,btn('Copiar endereço','btn',b=>copy(address,b)));return box}
function dashboard(){const data=byCounty(),list=[...data.values()].sort((a,b)=>b.contacts-a.contacts),contacts=list.reduce((n,c)=>n+c.contacts,0);
 const s=el('div','scroll'),c=el('div','col'),kpis=el('div','kpis'),grid=el('div','dash'),side=el('div','panel rank');
 const box=searchBox(mapTerm,'Pesquisar no mapa: comarca, vara, telefone ou e-mail',v=>{mapTerm=v;chosen=null;paint()});box.classList.add('mapsearch');
 box.querySelector('input').onkeydown=e=>{if(e.key==='Enter'&&mapTerm.trim()){uq=mapTerm;uc='';us=null;usplit=true;render()}else if(e.key==='Escape'){e.stopPropagation();e.target.value=mapTerm='';paint()}};
 const head=el('div','hero');head.append(el('h1','','Qual unidade você procura?'),el('p','','Digite para acender as comarcas no mapa, ou clique em uma'));c.append(head,box);if(editing)c.append(btn('＋ Novo endereço','btn',()=>editPlace()));
 const select=name=>{chosen=chosen===name?null:name;paint()};
 // todas as palavras precisam aparecer no contato (ou no nome e endereço do fórum)
 function search(){const words=norm(mapTerm).split(/\s+/).filter(Boolean),out=[];if(!words.length)return null;for(const p of U.locais){const head=norm(p.comarca+' '+p.local+' '+p.endereco),all=words.every(w=>head.includes(w)),units=all?p.unidades:p.unidades.filter(u=>{const line=head+' '+norm(u.join(' '));return words.every(w=>line.includes(w))});if(all||units.length)out.push({p,units,all})}return out}
 function paint(){const hits=chosen?null:search(),lit=new Set((hits||[]).map(h=>countyKey(h.p.comarca)));
  const x=chosen?data.get(countyKey(chosen)):lit.size===1&&data.get([...lit][0]);grid.classList.toggle('wide',!!x||!!hits);
  kpis.replaceChildren();(hits?[['Comarcas encontradas',lit.size],['Endereços',hits.length],['Contatos',hits.reduce((n,h)=>n+h.units.length,0)],['% dos contatos',pct(hits.reduce((n,h)=>n+h.units.length,0),contacts)]]:x?[['Posição no estado',list.indexOf(x)+1],['Endereços',x.places],['Contatos',x.contacts],['% dos contatos',pct(x.contacts,contacts)]]:[['Comarcas',list.length],['Endereços',U.locais.length],['Contatos',contacts],['Média por comarca',Math.round(contacts/list.length)]]).forEach(([label,value],i)=>{const k=el('div','panel kpi c'+i),v=el('strong');countUp(v,value);k.append(el('span','n',label),v);kpis.append(k)});
  grid.querySelectorAll('path').forEach(p=>{const key=countyKey(p.dataset.comarca);p.classList.toggle('sel',hits?lit.has(key):!!x&&p.dataset.comarca===x.name)});grid.querySelector('svg')?.classList.toggle('filtered',!!x||!!hits);
  side.replaceChildren();
  if(hits){side.append(el('h3','',hits.length?'Resultados':'Nada encontrado'));
   const town=MAPA&&!hits.length&&MAPA.municipios.find(m=>countyKey(m[0])===countyKey(mapTerm));if(town)side.append(el('p','n',town[0]+' não tem fórum nesta lista.'));
   const found=hits.reduce((n,h)=>n+h.units.length,0);
   for(const h of hits){side.append(placeHead(h.p.comarca+' · '+h.p.local,h.p.endereco,()=>{uc=h.p.comarca;uq='';openPlace(h.p)},h.p),...folders(h.p,h.units,found<=40,mapTerm))}
   if(hits.length)side.append(btn('Ver resultados completos →','btn p',()=>{uq=mapTerm;uc='';us=null;usplit=true;render()}))}
  else if(x){side.append(el('h3','',x.name));for(const p of U.locais.filter(l=>countyKey(l.comarca)===countyKey(x.name)))side.append(placeHead(p.local,p.endereco,null,p),...folders(p,p.unidades,false,''));
   side.append(btn('Ver todos os contatos →','btn p',()=>pickCounty(x.name)),btn('Limpar seleção','btn',()=>select(chosen)));if(editing)side.append(btn('✏️ Renomear ou excluir comarca','btn',()=>editCounty(x.name)))}
  else{side.append(el('h3','','Comarcas com mais contatos'));list.slice(0,10).forEach(y=>{const b=btn('','barrow',()=>select(y.name)),bar=el('i');bar.style.width=Math.round(y.contacts/list[0].contacts*100)+'%';const track=el('span','track');track.append(bar);b.append(el('span','',y.name),track,el('b','',y.contacts));side.append(b)});
   const all=el('select');all.setAttribute('aria-label','Outra comarca');all.append(new Option('Ver outra comarca…',''),...comarcas().map(v=>new Option(v,v)));all.onchange=()=>all.value&&select(all.value);side.append(all)}}
 if(MAPA)grid.append(mapCard(data,select));grid.append(side);c.append(kpis,grid);s.append(c);paint();return s}
function unidades(){
 if(!uq&&!uc&&!usplit)return dashboard();
 const found=placeHits();let cur=found.find(x=>x.p===us);if(!cur&&wide())cur=found[0];
 const sel=el('select');sel.append(new Option('Todas as comarcas',''),...comarcas().map(x=>new Option(x,x)));sel.value=uc;sel.onchange=()=>{uc=sel.value;us=null;usplit=true;render()};
 const head=[searchBox(uq,'Comarca, vara, telefone ou e-mail',v=>{uq=v;us=null;usplit=true;render(true)}),sel,el('div','n',found.length+' endereço(s) · ↑ ↓ para navegar')];if(editing)head.push(btn('＋ Novo endereço','btn',()=>editPlace()));
 const a=el('article');if(!cur)a.append(el('div','empty','Nenhuma unidade encontrada.'));else{const p=cur.p,bar=el('div','bar'),grid=el('div','contacts');
  a.append(el('div','crumb',p.comarca),el('h1','',p.local),bar);bar.append(btn('← Lista','btn back',()=>{us=null;render()}),btn('Copiar endereço','btn p',b=>copy(p.endereco,b)));
  if(editing)bar.append(btn('✏️ Editar endereço','btn',()=>editPlace(p)),btn('＋ Adicionar contato','btn',()=>editUnit(p)));
  const s=section('Endereço');s.append(el('p','',p.endereco));a.append(s,el('h2','',cur.units.length+' contato(s)'),grid);
  for(const u of cur.units){const [name,sector,tel,mail]=u,c=el('div','contact');c.append(el('b','',name));if(sector)c.append(el('small','n',sector));for(const [ico,v] of [['📞',tel],['✉️',mail]])if(v)c.append(btn(ico+' '+v,'copyline',b=>copy(v,b)));if(editing)c.append(btn('✏️ Editar','btn edit-item',()=>editUnit(p,u)));grid.append(c)}}
 return split(!!us,head,found.map(x=>hit(cur&&x.p===cur.p,x.p.local,x.p.comarca+' · '+x.units.length+' contato(s)',()=>openPlace(x.p))),a)}
let last={screen:'',item:''};
// anima só quando a tela ou o item muda, nunca a cada letra digitada
function render(typing){const view=$('#view');if(!original){view.replaceChildren(el('div','empty','Carregando…'));return}
 const keep=[...view.querySelectorAll('.scroll,.rank')].map(x=>x.scrollTop);
 view.replaceChildren(tab==='textos'?(T?textos():el('div','empty','Carregando…')):tab==='unidades'?(U?unidades():el('div','empty','Carregando…')):(q||cat||open)?browse():home());
 const screen=tab+(view.querySelector('.split')?'-split':'-home'),item=screen+(view.querySelector('article h1')?.textContent||'');
 if(screen!==last.screen)view.firstChild.classList.add('enter');else{if(item!==last.item)view.querySelector('article')?.classList.add('enter');view.querySelectorAll('.scroll,.rank').forEach((x,i)=>{if(!x.classList.contains('main')||item===last.item)x.scrollTop=keep[i]||0})}
 last={screen,item};view.querySelectorAll('.line,.hit,.panel,.sec,.contact').forEach((x,i)=>x.style.setProperty('--i',Math.min(i,14)));
 document.querySelectorAll('.tab').forEach(x=>x.classList.toggle('on',x.dataset.tab===tab));slide();
 if(typing){const i=$('#q');i.focus();i.setSelectionRange(i.value.length,i.value.length)}}
// marcador que desliza até a aba escolhida
function slide(){const on=$('.tab.on'),mark=$('#tabmark');if(on&&mark){mark.style.width=on.offsetWidth+'px';mark.style.transform='translateX('+on.offsetLeft+'px)'}}
addEventListener('resize',slide);
function goHome(){if(tab==='base'){q='';cat='';open=null}else if(tab==='textos'){tq='';ts=null;tsplit=false;tg=0}else{uq='';uc='';us=null;usplit=false;chosen=null;mapTerm=''}}
const HASH={base:'#conhecimentos',textos:'#textos',unidades:'#unidades'};
const fromHash=()=>location.hash==='#textos'?'textos':location.hash==='#unidades'?'unidades':'base';
document.querySelectorAll('.tab').forEach(b=>b.onclick=()=>{if(b.dataset.tab===tab)goHome();tab=b.dataset.tab;history.replaceState(null,'',HASH[tab]);render()});
addEventListener('hashchange',()=>{tab=fromHash();render()});
$('#theme').onclick=()=>{const d=document.documentElement;d.dataset.theme=d.dataset.theme==='dark'?'light':'dark';put('tjesTema2',d.dataset.theme)};
document.documentElement.dataset.theme=get('tjesTema2','dark');
addEventListener('keydown',e=>{if($('dialog[open]')||/^(TEXTAREA|SELECT)$/.test(e.target.tagName))return;const input=$('#q');if(e.key==='/'&&document.activeElement!==input){e.preventDefault();input?.focus()}else if(e.key==='Escape'){goHome();render()}else if(tab!=='base'&&(e.key==='ArrowDown'||e.key==='ArrowUp')){const hits=[...document.querySelectorAll('.hit')],i=hits.findIndex(x=>x.classList.contains('on')),n=hits[i+(e.key==='ArrowDown'?1:-1)];if(n){e.preventDefault();const typing=document.activeElement===input;n.click();if(typing)$('#q').focus();$('.hit.on')?.scrollIntoView({block:'nearest'})}}else if(tab==='base'&&(e.key==='ArrowDown'||e.key==='ArrowUp')&&(q||cat||open)){e.preventDefault();const l=results(),i=l.findIndex(r=>r.id===open),n=l[Math.max(0,Math.min(Math.min(l.length,80)-1,i+(e.key==='ArrowDown'?1:-1)))];if(n){open=n.id;render(document.activeElement===input);$('.hit.on')?.scrollIntoView({block:'nearest'})}}});
render();
/* modo de edição: nada é gravado no site; as alterações ficam neste navegador e saem no arquivo baixado */
const KEY='tjes_admin_rascunho_v1',clone=x=>JSON.parse(JSON.stringify(x));
const changed=()=>!!original&&JSON.stringify(R)!==JSON.stringify(original.records);
function download(name,type,content){const a=el('a');a.href=URL.createObjectURL(new Blob([content],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
function exportList(){const rows=[['Código','Título','Assunto','Grupo'],...results().map(r=>[r.id,title(r),slug(r.category),r.group])];
 download('conhecimentos.csv','text/csv;charset=utf-8','\ufeff'+rows.map(row=>row.map(v=>{v=String(v||'');if(/^[=+\-@]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"'}).join(';')).join('\r\n'))}
function drafts(){const out={tipo:'tjes-alteracoes'};if(changed())out.biblioteca={...original,records:R};
 for(const name of TJES.names){const p=published[name],mine=p&&TJES.draft(name,p.base);if(mine&&JSON.stringify(mine)!==JSON.stringify(p.data))out[name]=mine}return out}
function editBar(){$('#editStart').hidden=editing;$('#editBar').hidden=!editing;const has=editing&&Object.keys(drafts()).length>1;$('#editDownload').disabled=$('#editDiscard').disabled=$('#editPublish').disabled=!has||publishing;$('#editPublish').hidden=!publishUrl;$('#editDownload').classList.toggle('p',!publishUrl)}
function loadOthers(){ts=us=null;T=published.textos&&(editing&&TJES.draft('textos',published.textos.base)||clone(published.textos.data));U=published.unidades&&(editing&&TJES.draft('unidades',published.unidades.base)||clone(published.unidades.data))}
function setEditing(on){let draft=null;
 if(on){try{draft=JSON.parse(localStorage.getItem(KEY));if(!Array.isArray(draft.records)||!draft.records.length)draft=null}catch{draft=null}
  if(draft&&draft.base!==baseSha&&!confirm('Há um rascunho feito sobre uma versão antiga da base. Usar mesmo assim? (Cancelar mostra a base atual)'))draft=null}
 editing=on;document.body.classList.toggle('is-editing',on);put('tjesEdicao',on);R=clone(draft?draft.records:original.records);reindex();loadOthers();editBar();render()}
function saveLibrary(){localStorage.setItem(KEY,JSON.stringify({savedAt:new Date().toISOString(),base:baseSha,records:R}));reindex();editBar();render();toast('Alteração salva neste navegador')}
const toFields=g=>[g.steps.flatMap(s=>[s.text,...s.items.map(i=>'- '+i)]).join('\n'),g.description.join('\n'),g.collect.join('\n'),g.closing.join('\n')];
function fromFields([steps,description,collect,closing]){const lines=v=>v.split('\n').map(x=>x.trim()).filter(Boolean),out=[];for(const line of lines(steps)){const sub=line.match(/^-\s*(.+)/);if(sub&&out.length)out[out.length-1].items.push(sub[1]);else out.push({text:line,items:[]})}
 return{steps:out,description:lines(description),collect:lines(collect),closing:lines(closing)}}
function newButton(){return btn('＋ Novo conhecimento','btn',()=>editArticle())}
const categoryButton=()=>btn('✏️ Renomear categoria','btn',renameCategory);
function renameCategory(){const all=[...new Set(R.map(r=>r.category))].filter(Boolean).sort(byName);
 TJES.ask('Renomear categoria',[['Categoria',all.includes(cat)?cat:all[0],0,all.map(c=>[c,slug(c)+' ('+R.filter(r=>r.category===c).length+')'])],['Novo nome','']],([old,name])=>{
  if(!name){alert('Escreva o novo nome.');return false}
  R.forEach((r,i)=>{if(r.category===old)R[i]={...r,category:name}});if(cat===old)cat=name;saveLibrary()})}
function editArticle(r){const isNew=!r,old=r||{id:'',title:'',category:'',group:'',text:''},shown=toFields(guideOf(old));
 TJES.ask(isNew?'Novo conhecimento':'Editar '+old.id,[...(isNew?[['Código (ex.: SATE9999)','']]:[]),['Título',old.title],['Categoria',old.category],['Grupo',old.group],['Conteúdo do conhecimento',old.text,8],['Passo a passo (um por linha; sub-item começa com -)',shown[0],7],['Descrição (quando usar)',shown[1],3],['Informações para coletar (uma por linha)',shown[2],3],['Fechamento',shown[3],3]],values=>{
  const id=isNew?values.shift().toUpperCase():old.id,[name,category,group,text,...typed]=values;
  if(!/^[A-Z0-9_-]{2,32}$/i.test(id)){alert('Código inválido: use letras e números, sem espaços.');return false}
  if(isNew&&R.some(x=>x.id.toUpperCase()===id)){alert('Já existe um conhecimento com esse código.');return false}
  if(!name||!text){alert('Preencha o título e o conteúdo.');return false}
  const next={...old,id,title:name,category,group,text};
  // o passo a passo só é guardado se foi mexido; apagar os quatro campos volta ao automático
  if(typed.every(v=>!v))delete next.guide;else if(typed.some((v,i)=>v!==shown[i].trim()))next.guide=fromFields(typed);
  if(isNew){next.path=next.path||'';next.pages=next.pages||1;R.unshift(next)}else R.splice(R.indexOf(r),1,next);
  open=id;saveLibrary()},
  isNew?null:()=>{if(R.length<2){alert('A base não pode ficar vazia.');return}R.splice(R.indexOf(r),1);open=null;saveLibrary()})}
const saveOther=(name,data)=>TJES.save(name,published[name].base,data);
// sem escolha feita, os favoritos são os 8 primeiros textos do primeiro grupo
const favTexts=()=>T.favoritosDefinidos?T.grupos.flatMap((g,i)=>g.itens.filter(it=>it.favorito).map(it=>({it,i}))):T.grupos[0].itens.slice(0,8).map(it=>({it,i:0}));
const isFavText=it=>favTexts().some(x=>x.it===it);
function toggleFavText(it){if(!T.favoritosDefinidos){favTexts().forEach(x=>x.it.favorito=true);T.favoritosDefinidos=true}it.favorito=!it.favorito;saveOther('textos',T)}
function textTools(...more){const tools=el('div','edit-tools');tools.append(btn('＋ Novo texto','btn',()=>editText()),...more);return tools}
function editGroup(g){const isNew=!g;
 TJES.ask(isNew?'Novo grupo':'Editar grupo',[['Ícone (emoji)',isNew?'📄':groupIcon(g)],['Nome do grupo',isNew?'':groupName(g)]],([icon,name])=>{
  if(!name){alert('Preencha o nome do grupo.');return false}const titulo=(icon.replace(/\s+/g,'')||'📄')+' '+name;
  if(isNew){T.grupos.push({titulo,itens:[]});tg=T.grupos.length-1;ts=null;tq='';tsplit=true}else g.titulo=titulo;saveOther('textos',T)},
  isNew?null:()=>{if(T.grupos.length<2){alert('Precisa existir pelo menos um grupo.');return false}T.grupos.splice(T.grupos.indexOf(g),1);tg=0;ts=null;tq='';tsplit=false;saveOther('textos',T)},
  isNew?'':'Excluir o grupo e os '+g.itens.length+' texto(s) dentro dele?')}
function editText(item){const isNew=!item,from=T.grupos[tg],it=item||{nome:'',codigo:'',texto:'',nota:''};
 TJES.ask(isNew?'Novo texto':'Editar texto',[['Nome',it.nome],['Código do serviço',it.codigo],['Grupo',String(tg),0,T.grupos.map((g,i)=>[String(i),groupName(g)])],['Observação (aparece no alto)',it.nota],['Texto',it.texto,12]],([nome,codigo,group,nota,texto])=>{
  if(!nome||!texto){alert('Preencha o nome e o texto.');return false}const to=T.grupos[+group];Object.assign(it,{nome,codigo,texto,nota});
  if(isNew)to.itens.unshift(it);else if(to!==from){from.itens.splice(from.itens.indexOf(it),1);to.itens.unshift(it)}tg=+group;ts=it;tsplit=true;tq='';saveOther('textos',T)},
  isNew?null:()=>{from.itens.splice(from.itens.indexOf(it),1);ts=null;saveOther('textos',T)})}
function editCounty(name){const mine=U.locais.filter(l=>countyKey(l.comarca)===countyKey(name)),total=mine.reduce((n,l)=>n+l.unidades.length,0);
 TJES.ask('Comarca '+name,[['Nome (igual ao do município, para aparecer no mapa)',name]],([next])=>{
  if(!next){alert('Preencha o nome.');return false}mine.forEach(l=>l.comarca=next);chosen=next;if(uc===name)uc=next;saveOther('unidades',U)},
  ()=>{if(mine.length===U.locais.length){alert('Precisa existir pelo menos uma comarca.');return false}U.locais=U.locais.filter(l=>!mine.includes(l));chosen=null;if(uc===name)uc='';us=null;saveOther('unidades',U)},
  'Excluir a comarca '+name+', com '+mine.length+' endereço(s) e '+total+' contato(s)?')}
function editPlace(place){const isNew=!place,p=place||{comarca:uc,local:'',endereco:'',unidades:[]};
 TJES.ask(isNew?'Novo endereço':'Editar endereço',[['Comarca',p.comarca],['Fórum / local',p.local],['Endereço (com CEP)',p.endereco,3]],([comarca,local,endereco])=>{
  if(!comarca||!local){alert('Preencha a comarca e o local.');return false}Object.assign(p,{comarca,local,endereco});if(isNew){U.locais.unshift(p);uc=comarca;uq=''}else if(uc)uc=comarca;if(isNew||usplit){us=p;usplit=true}saveOther('unidades',U)},
  isNew?null:()=>{U.locais.splice(U.locais.indexOf(p),1);us=null;saveOther('unidades',U)})}
function editUnit(place,unit){const isNew=!unit,u=unit||['','','',''];
 TJES.ask(isNew?'Novo contato':'Editar contato',[['Unidade (vara, secretaria)',u[0]],['Setor',u[1]],['Telefone / ramal',u[2]],['E-mail',u[3]]],values=>{
  if(!values[0]){alert('Preencha a unidade.');return false}if(isNew)place.unidades.push(values);else place.unidades.splice(place.unidades.indexOf(u),1,values);saveOther('unidades',U)},
  isNew?null:()=>{place.unidades.splice(place.unidades.indexOf(u),1);saveOther('unidades',U)})}
document.addEventListener('tjes-saved',()=>{editBar();render();toast('Alteração salva neste navegador')});
/* publicar: envia as alterações ao script do Google, que confere a senha e grava no GitHub */
let publishUrl='',publishing=false;
const SERIAL={biblioteca:d=>JSON.stringify(d),textos:d=>JSON.stringify(d,null,1)+'\n',unidades:d=>JSON.stringify(d)+'\n'};
const stale='A publicação anterior ainda está chegando ao site, ou alguém publicou antes de você. Espere 2 minutos e recarregue a página.';
async function preparePublish(){const mine=drafts(),files={};
 if(mine.biblioteca){let base=baseSha;try{base=JSON.parse(localStorage.getItem(KEY)).base||baseSha}catch{}files.biblioteca={base,conteudo:SERIAL.biblioteca(mine.biblioteca)}}
 for(const name of TJES.names){if(!mine[name])continue;const now=await TJES.published(name);if(now.base!==published[name].base)throw Error(stale);files[name]={base:await gitBlobSha(now.raw),conteudo:SERIAL[name](mine[name])}}
 return files}
async function publish(senha){publishing=true;editBar();toast('Publicando…');
 try{const files=await preparePublish();
  const answer=await fetch(publishUrl,{method:'POST',body:JSON.stringify({senha,arquivos:files})}),result=await answer.json();
  if(!result.ok)throw Error(result.conflito?stale:result.erro||'Não foi possível publicar.');
  for(const [name,file] of Object.entries(files)){const data=JSON.parse(file.conteudo);
   if(name==='biblioteca'){original=data;baseSha=result.arquivos.biblioteca;R=clone(data.records);localStorage.removeItem(KEY);reindex()}
   else{published[name]={data,base:TJES.hash(file.conteudo)};localStorage.removeItem('tjesRascunho-'+name)}}
  loadOthers();render();alert('Publicado! O site e a extensão recebem a mudança em 1 a 3 minutos.')}
 catch(error){alert(error instanceof TypeError?'Não consegui falar com o serviço de publicação. Confira a internet. Suas alterações continuam salvas.':error.message+' Suas alterações continuam salvas neste computador.')}
 publishing=false;editBar()}
$('#editPublish').onclick=()=>TJES.ask('Publicar para todos',[['Senha de publicação','',0,'password']],([senha])=>{if(!senha)return false;publish(senha)},null,'','Publicar');
fetch('publicar.json',{cache:'no-store'}).then(r=>r.json()).then(c=>{if(/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(c.url)){publishUrl=c.url;editBar()}}).catch(()=>{});
$('#editStart').onclick=()=>{if(original)setEditing(true)};
$('#editStop').onclick=()=>setEditing(false);
$('#editDownload').onclick=()=>download('tjes-alteracoes.json','application/json',JSON.stringify(drafts()));
$('#editDiscard').onclick=()=>{if(!confirm('Apagar todas as alterações feitas neste computador?'))return;for(const k of [KEY,...TJES.names.map(n=>'tjesRascunho-'+n)])localStorage.removeItem(k);setEditing(true)};
tab=fromHash();render();
(async()=>{try{const answer=await fetch('biblioteca-tjes.json',{cache:'no-cache'});if(!answer.ok)throw Error();const raw=await answer.text();original=JSON.parse(raw);baseSha=await gitBlobSha(raw);R=clone(original.records);reindex()}
 catch{$('#view').replaceChildren(el('div','empty','Não foi possível carregar a base. Recarregue a página.'));return}
 try{const map=await fetch('mapa-es.json');if(map.ok)MAPA=await map.json()}catch{}
 await Promise.all(TJES.names.map(async name=>{try{published[name]=await TJES.published(name)}catch{}}));
 if(get('tjesEdicao',false))setEditing(true);else{loadOthers();editBar();render()}})();
