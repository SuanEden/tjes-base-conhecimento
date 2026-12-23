/* Aba "Textos da extensão": favoritos e textos padrão do Assistente TJES, somente para consulta. */
(()=>{
 const make=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el};
 const plain=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const tabs=document.getElementById('tabs'),view=document.getElementById('textos'),search=document.getElementById('textQuery'),list=document.getElementById('textList');
 let data=null,group=0;
 async function copy(text,button){try{await navigator.clipboard.writeText(text);button.textContent='✓ Copiado'}catch{button.textContent='Selecione e copie o texto'}setTimeout(()=>{button.textContent='Copiar'},1600)}
 function render(){
  const words=plain(search.value).split(/\s+/).filter(Boolean),nav=document.getElementById('textGroups');nav.replaceChildren();list.replaceChildren();
  const found=data.grupos.map(g=>g.itens.filter(i=>{const all=plain(i.nome+' '+i.codigo+' '+i.texto);return words.every(w=>all.includes(w))}));
  data.grupos.forEach((g,n)=>{const b=make('button','tool',g.titulo+' ('+found[n].length+')');b.type='button';b.setAttribute('aria-pressed',String(n===group));b.onclick=()=>{group=n;render();list.scrollTop=0};nav.append(b)});
  for(const item of found[group]){const box=make('details','text-item'),head=make('summary','',item.nome),body=make('pre','',item.texto),button=make('button','tool quick-copy','Copiar');
   head.append(make('small','',[item.codigo,item.nota].filter(Boolean).join(' · ')));button.type='button';button.onclick=event=>{event.preventDefault();copy(item.texto,button)};head.append(button);box.append(head,body);list.append(box)}
  if(!found[group].length)list.append(make('p','text-empty','Nenhum texto encontrado neste grupo.'));
  document.getElementById('textVersion').textContent='Cópia dos textos da extensão, versão '+data.versaoExtensao+'. Somente consulta.';
 }
 async function show(){
  const on=location.hash==='#textos';document.body.classList.toggle('view-textos',on);view.hidden=!on;
  const current=['#textos','#unidades'].includes(location.hash)?location.hash:'#conhecimentos';for(const a of tabs.querySelectorAll('a'))a.setAttribute('aria-current',String(a.hash===current));
  if(!on||data)return;
  try{const answer=await fetch('textos-extensao.json',{cache:'no-store'});if(!answer.ok)throw Error();data=await answer.json();render()}catch{list.textContent='Não foi possível carregar os textos.'}
 }
 search.addEventListener('input',()=>{if(data)render()});
 addEventListener('hashchange',show);show();
})();
