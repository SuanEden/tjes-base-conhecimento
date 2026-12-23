/* Aba "Unidades": endereços, telefones e e-mails das unidades, somente para consulta. */
(()=>{
 const $=id=>document.getElementById(id);
 const make=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el};
 const plain=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const view=$('unidades'),search=$('unitQuery'),county=$('unitCounty'),list=$('unitList');
 let data=null,original=null,base='';
 const use=()=>{data=TJES.editing()?TJES.draft('unidades',base)||structuredClone(original):original};
 const store=()=>{TJES.save('unidades',base,data);render()};
 function editPlace(place){const isNew=!place;place=place||{comarca:county.value,local:'',endereco:'',unidades:[]};
  TJES.ask(isNew?'Novo endereço':'Editar endereço',[['Comarca',place.comarca],['Fórum / local',place.local],['Endereço (com CEP)',place.endereco,3]],([comarca,local,endereco])=>{
   if(!comarca||!local){alert('Preencha a comarca e o local.');return false}
   Object.assign(place,{comarca,local,endereco});if(isNew)data.locais.unshift(place);if(![...county.options].some(o=>o.value===comarca)){const o=make('option','',comarca);o.value=comarca;county.append(o)}store()},
   isNew?null:()=>{data.locais.splice(data.locais.indexOf(place),1);store()})}
 function editUnit(place,unit){const isNew=!unit;unit=unit||['','','',''];
  TJES.ask(isNew?'Novo contato':'Editar contato',[['Unidade (vara, secretaria)',unit[0]],['Setor',unit[1]],['Telefone / ramal',unit[2]],['E-mail',unit[3]]],values=>{
   if(!values[0]){alert('Preencha a unidade.');return false}
   if(isNew)place.unidades.push(values);else place.unidades.splice(place.unidades.indexOf(unit),1,values);store()},
   isNew?null:()=>{place.unidades.splice(place.unidades.indexOf(unit),1);store()})}
 const action=(label,run)=>{const b=make('button','tool edit-item',label);b.type='button';b.onclick=event=>{event.preventDefault();run()};return b};
 function copyButton(text,label){const b=make('button','tool',label);b.type='button';b.onclick=async event=>{event.preventDefault();try{await navigator.clipboard.writeText(text);b.textContent='✓ Copiado'}catch{b.textContent='Selecione o texto'}setTimeout(()=>{b.textContent=label},1500)};return b}
 const opened=new Set();
 function render(){
  const words=plain(search.value).split(/\s+/).filter(Boolean),has=text=>{const all=plain(text);return words.every(w=>all.includes(w))};
  const found=[];for(const place of data.locais){if(county.value&&place.comarca!==county.value)continue;
   const head=place.comarca+' '+place.local+' '+place.endereco,units=place.unidades.filter(u=>has(head+' '+u.join(' ')));
   if(units.length||(!place.unidades.length&&has(head)))found.push([place,units])}
  list.replaceChildren();
  const open=found.length<=4||(words.length&&found.length<=12);
  for(const [place,units] of found){
   const box=make('details','text-item'),head=make('summary','',place.local),body=make('div','unit-body');
   head.append(make('small','',place.comarca+' · '+units.length+(units.length===1?' contato':' contatos')),make('span','unit-address',place.endereco));
   const fill=()=>{if(body.childElementCount)return;body.append(copyButton(place.endereco,'Copiar endereço'));
    if(TJES.editing())body.append(action('✏️ Editar endereço',()=>editPlace(place)),action('＋ Adicionar contato',()=>editUnit(place)));
    for(const unit of units){const [name,sector,phone,email]=unit,row=make('div','unit-row');row.append(make('strong','',[name,sector].filter(Boolean).join(' · ')));
     for(const value of [phone,email])if(value){const line=make('div','unit-line');line.append(make('span','',value),copyButton(value,'Copiar'));row.append(line)}
     if(TJES.editing())row.append(action('✏️ Editar',()=>editUnit(place,unit)));
     body.append(row)}};
   box.addEventListener('toggle',()=>{if(box.open){opened.add(place);fill()}else opened.delete(place)});if(open||opened.has(place)){box.open=true;fill()}
   box.append(head,body);list.append(box)}
  if(TJES.editing())list.prepend(action('＋ Novo endereço',()=>editPlace()));
  if(!found.length)list.append(make('p','text-note','Nenhuma unidade encontrada.'));
  $('unitCount').textContent=found.length+' endereços · '+found.reduce((n,x)=>n+x[1].length,0)+' contatos';
 }
 async function show(){
  const on=location.hash==='#unidades';document.body.classList.toggle('view-unidades',on);view.hidden=!on;
  if(!on||data)return;
  try{const file=await TJES.published('unidades');original=file.data;base=file.base;use();
   for(const name of [...new Set(data.locais.map(x=>x.comarca))].sort((a,b)=>a.localeCompare(b,'pt-BR'))){const o=make('option','',name);o.value=name;county.append(o)}
   render()}catch{list.textContent='Não foi possível carregar as unidades.'}
 }
 document.addEventListener('tjes-edit',()=>{if(original){opened.clear();use();render()}});
 search.addEventListener('input',()=>{if(data){render();list.scrollTop=0}});county.addEventListener('change',()=>{if(data){render();list.scrollTop=0}});
 addEventListener('hashchange',show);show();
})();
