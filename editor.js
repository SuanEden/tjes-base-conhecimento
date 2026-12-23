/* Edição local das abas: as alterações ficam neste navegador e saem no arquivo baixado. */
window.TJES=(()=>{
 const make=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el};
 const hash=text=>{let h=5381;for(let i=0;i<text.length;i++)h=(h*33^text.charCodeAt(i))>>>0;return text.length+'-'+h};
 const files={textos:'textos-extensao.json',unidades:'unidades.json'},key=name=>'tjesRascunho-'+name;
 async function published(name){const answer=await fetch(files[name],{cache:'no-store'});if(!answer.ok)throw Error();const raw=await answer.text();return{data:JSON.parse(raw),base:hash(raw),raw}}
 function draft(name,base){try{const saved=JSON.parse(localStorage.getItem(key(name)));return saved&&saved.base===base?saved.data:null}catch{return null}}
 function save(name,base,data){localStorage.setItem(key(name),JSON.stringify({base,data}));document.dispatchEvent(new Event('tjes-saved'))}
 const editing=()=>document.body.classList.contains('is-editing');
 /* janela de edição: campos = [rótulo, valor, várias linhas?] */
 function ask(title,fields,onSave,onDelete,warning,saveLabel){
  const dialog=make('dialog','edit-dialog'),form=make('form');form.method='dialog';form.append(make('h3','',title));
  const inputs=fields.map(([label,value,long,options])=>{const wrap=make('label','',label),input=make(Array.isArray(options)?'select':long?'textarea':'input');if(options==='password'){input.type='password';input.autocomplete='current-password'}if(Array.isArray(options))input.append(...options.map(([v,text])=>new Option(text,v)));input.value=value||'';if(long)input.rows=long;wrap.append(input);form.append(wrap);return input});
  const row=make('div','edit-actions'),button=(text,style,action)=>{const b=make('button','btn '+style,text);b.type='button';b.onclick=action;row.append(b)};
  button(saveLabel||'Salvar','primary',()=>{if(onSave(inputs.map(i=>i.value.trim()))!==false)dialog.close()});
  button('Cancelar','',()=>dialog.close());
  if(onDelete)button('Excluir','danger',()=>{if(confirm(warning||'Excluir este item?')&&onDelete()!==false)dialog.close()});
  form.append(row);dialog.append(form);dialog.addEventListener('close',()=>dialog.remove());document.body.append(dialog);dialog.showModal();
 }
 return{make,hash,published,draft,save,editing,ask,names:Object.keys(files)};
})();
