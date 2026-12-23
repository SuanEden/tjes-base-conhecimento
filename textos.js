/* Aba "Textos da extensão": favoritos e textos padrão do Assistente TJES, somente para consulta. */
(()=>{
 const make=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el};
 const plain=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const tabs=document.getElementById('tabs'),view=document.getElementById('textos'),search=document.getElementById('textQuery'),list=document.getElementById('textList');
 let data=null,original=null,base='',group=0;
 const use=()=>{data=TJES.editing()?TJES.draft('textos',base)||structuredClone(original):original};
 function edit(items,item){const isNew=!item;item=item||{nome:'',codigo:'',texto:'',nota:''};
  TJES.ask(isNew?'Novo texto':'Editar texto',[['Nome',item.nome],['Código do serviço',item.codigo],['Texto',item.texto,12]],([nome,codigo,texto])=>{
   if(!nome||!texto){alert('Preencha o nome e o texto.');return false}
   Object.assign(item,{nome,codigo,texto});if(isNew)items.unshift(item);TJES.save('textos',base,data);render()},
   isNew?null:()=>{items.splice(items.indexOf(item),1);TJES.save('textos',base,data);render()})}
 async function copy(text,button){try{await navigator.clipboard.writeText(text);button.textContent='✓ Copiado'}catch{button.textContent='Selecione e copie o texto'}setTimeout(()=>{button.textContent='Copiar'},1600)}
 function render(){
  const words=plain(search.value).split(/\s+/).filter(Boolean),nav=document.getElementById('textGroups');nav.replaceChildren();list.replaceChildren();
  const found=data.grupos.map(g=>g.itens.filter(i=>{const all=plain(i.nome+' '+i.codigo+' '+i.texto);return words.every(w=>all.includes(w))}));
  data.grupos.forEach((g,n)=>{const b=make('button','tool',g.titulo+' ('+found[n].length+')');b.type='button';b.setAttribute('aria-pressed',String(n===group));b.onclick=()=>{group=n;render();list.scrollTop=0};nav.append(b)});
  for(const item of found[group]){const box=make('details','text-item'),head=make('summary','',item.nome),body=make('pre','',item.texto),button=make('button','tool quick-copy','Copiar');
   head.append(make('small','',[item.codigo,item.nota].filter(Boolean).join(' · ')));button.type='button';button.onclick=event=>{event.preventDefault();copy(item.texto,button)};head.append(button);box.append(head,body);if(TJES.editing()){const b=make('button','tool edit-item','✏️ Editar');b.type='button';b.onclick=()=>edit(data.grupos[group].itens,item);box.append(b)}list.append(box)}
  if(TJES.editing()){const add=make('button','tool add-item','＋ Novo texto neste grupo');add.type='button';add.onclick=()=>edit(data.grupos[group].itens);list.prepend(add)}
  if(!found[group].length)list.append(make('p','text-empty','Nenhum texto encontrado neste grupo.'));
  document.getElementById('textVersion').textContent='Cópia dos textos da extensão, versão '+data.versaoExtensao+'. '+(TJES.editing()?'Editando: as mudanças ficam neste computador.':'Somente consulta.');
 }
 async function show(){
  const on=location.hash==='#textos';document.body.classList.toggle('view-textos',on);view.hidden=!on;
  const current=['#textos','#unidades'].includes(location.hash)?location.hash:'#conhecimentos';for(const a of tabs.querySelectorAll('a'))a.setAttribute('aria-current',String(a.hash===current));
  if(!on||data)return;
  try{const file=await TJES.published('textos');original=file.data;base=file.base;use();render()}catch{list.textContent='Não foi possível carregar os textos.'}
 }
 document.addEventListener('tjes-edit',()=>{if(original){use();render()}});
 search.addEventListener('input',()=>{if(data)render()});
 addEventListener('hashchange',show);show();
})();
