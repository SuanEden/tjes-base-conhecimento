/* Aba "Unidades": endereços, telefones e e-mails das unidades, somente para consulta. */
(()=>{
 const $=id=>document.getElementById(id);
 const make=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el};
 const plain=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const view=$('unidades'),search=$('unitQuery'),county=$('unitCounty'),list=$('unitList');
 let data=null;
 function copyButton(text,label){const b=make('button','tool',label);b.type='button';b.onclick=async event=>{event.preventDefault();try{await navigator.clipboard.writeText(text);b.textContent='✓ Copiado'}catch{b.textContent='Selecione o texto'}setTimeout(()=>{b.textContent=label},1500)};return b}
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
    for(const [name,sector,phone,email] of units){const row=make('div','unit-row');row.append(make('strong','',[name,sector].filter(Boolean).join(' · ')));
     for(const value of [phone,email])if(value){const line=make('div','unit-line');line.append(make('span','',value),copyButton(value,'Copiar'));row.append(line)}
     body.append(row)}};
   box.addEventListener('toggle',()=>{if(box.open)fill()});if(open){box.open=true;fill()}
   box.append(head,body);list.append(box)}
  if(!found.length)list.append(make('p','text-note','Nenhuma unidade encontrada.'));
  $('unitCount').textContent=found.length+' endereços · '+found.reduce((n,x)=>n+x[1].length,0)+' contatos';
 }
 async function show(){
  const on=location.hash==='#unidades';document.body.classList.toggle('view-unidades',on);view.hidden=!on;
  if(!on||data)return;
  try{const answer=await fetch('unidades.json',{cache:'no-store'});if(!answer.ok)throw Error();data=await answer.json();
   for(const name of [...new Set(data.locais.map(x=>x.comarca))].sort((a,b)=>a.localeCompare(b,'pt-BR'))){const o=make('option','',name);o.value=name;county.append(o)}
   render()}catch{list.textContent='Não foi possível carregar as unidades.'}
 }
 search.addEventListener('input',()=>{if(data){render();list.scrollTop=0}});county.addEventListener('change',()=>{if(data){render();list.scrollTop=0}});
 addEventListener('hashchange',show);show();
})();
