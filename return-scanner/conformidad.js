/* Conformidad UE: control auxiliar, no certificación. */
(()=>{
'use strict';
const el=id=>document.getElementById(id);
if(!el('ceStatus'))return;
const clean=v=>String(v??'').trim();
let state={},generation=0;
const empty=()=>({requirement:'unknown',visual:'unknown',note:'',photoNote:'',declaration:'',recall:'',sources:[],searched:false});
function status(s,physical,reviewed,reference){
 if(s.recall)return '🔴 Posible alerta de seguridad · retener y verificar';
 if(s.requirement==='required'&&physical==='missing')return '🔴 CE exigido y no localizado · retener';
 if(s.requirement==='required'&&physical==='visible'&&reviewed&&reference)return '🟢 Declaración revisada por el usuario · no certificación';
 if(physical==='visible'||s.visual==='visible')return '🟡 Posible marcado CE visible · revisión pendiente';
 if(s.requirement==='not_required')return '🔵 CE no exigido según búsqueda · revisar otras normas';
 if(s.requirement==='required')return '🟠 CE probablemente exigido · pendiente de comprobar';
 return '⚪ Sin verificar · revisión pendiente';
}
function render(){
 el('ceStatus').textContent=status(state,el('cePhysical').value,el('ceReviewed').checked,clean(el('ceReference').value));
 el('ceNote').textContent=[state.note,state.photoNote].filter(Boolean).join(' · ');
 el('ceSources').replaceChildren();
 const items=[{url:state.declaration,title:'Posible declaración UE · revisar modelo'},{url:state.recall,title:'Posible alerta · verificar coincidencia'},...(state.sources||[]).slice(0,5)];
 const seen=new Set();for(const item of items){if(!/^https:\/\//i.test(clean(item.url))||seen.has(item.url))continue;seen.add(item.url);const p=document.createElement('p'),a=document.createElement('a');a.href=item.url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=clean(item.title)||'Fuente';p.append(a);el('ceSources').append(p)}
}
function clear(){generation++;state=empty();el('cePhysical').value='unknown';el('ceReviewed').checked=false;el('ceReference').value='';render()}
const originalInvoke=invoke;
async function checkWeb(p={},commercial=''){
 const name=clean(p.name)||clean(el('name').value);if(!name&&!commercial)return;
 const g=generation;state.searched=true;el('ceStatus').textContent='Consultando conformidad UE…';
 try{const d=await originalInvoke('return-scanner-conformidad-ue',{name,brand:clean(p.brand)||clean(el('brand').value),model:clean(p.model)||clean(el('model').value),code:commercial});if(g!==generation)return;state.requirement=['required','not_required'].includes(d.ce_requirement)?d.ce_requirement:'unknown';state.note=clean(d.note);state.declaration=clean(d.declaration_url);state.recall=clean(d.recall_url);state.sources=Array.isArray(d.sources)?d.sources:[];}
 catch(e){if(g!==generation)return;state.requirement='unknown';state.note='Consulta no disponible; revisar manualmente.'}
 if(g===generation)render();
}
async function checkPhoto(image){
 const g=generation;
 try{const d=await originalInvoke('return-scanner-conformidad-ue',{mode:'photo',image});if(g!==generation)return;state.visual=['visible','not_seen','unclear'].includes(d.mark)?d.mark:'unknown';state.photoNote='Foto: '+clean(d.note)+(d.mark==='not_seen'?' No demuestra ausencia en el producto.':'')}
 catch(e){if(g!==generation)return;state.photoNote='No se pudo revisar la imagen.'}
 if(g===generation)render();
}
const originalReset=reset;reset=function(...args){const result=originalReset(...args);clear();return result};
const originalLock=lock;lock=function(v){originalLock(v);for(const id of ['ceCheck','cePhoto','cePhysical','ceReviewed','ceReference'])el(id).disabled=v};
const originalWeb=web;web=async function(p,commercial){const ceTask=checkWeb(p||{},commercial);try{return await originalWeb(p,commercial)}finally{await ceTask}};
invoke=async function(name,body){if((name==='analizar-producto'||name==='leer-etiqueta-devolucion')&&body?.image){const tasks=await Promise.allSettled([originalInvoke(name,body),checkPhoto(body.image)]);if(tasks[0].status==='rejected')throw tasks[0].reason;return tasks[0].value}return originalInvoke(name,body)};
const originalLookup=lookup;lookup=async function(...args){await originalLookup(...args);if(!busy&&clean(el('name').value)&&!state.searched){lock(true);try{await checkWeb()}finally{lock(false)}}};
const originalSave=save;save=async function(...args){
 if(busy||saved||!session||!el('confirmed').checked||!clean(el('name').value))return originalSave(...args);
 const field=el('features'),old=field.value;
 const note=['CONFORMIDAD UE — '+el('ceStatus').textContent,'Marcado (IA): '+state.visual+'; inspección: '+el('cePhysical').value,'Declaración: '+(el('ceReviewed').checked&&clean(el('ceReference').value)?'revisada por usuario — '+clean(el('ceReference').value):'pendiente'),state.note,state.photoNote,state.declaration?'Documento candidato: '+state.declaration:'',state.recall?'Posible alerta: '+state.recall:'',...(state.sources||[]).slice(0,3).map(x=>'Fuente: '+clean(x.url))].filter(Boolean).join('\n');
 field.value=[old,note].filter(Boolean).join('\n');try{return await originalSave(...args)}finally{field.value=old}
};
el('lookup').onclick=lookup;el('save').onclick=save;
el('ceCheck').onclick=async()=>{if(busy||!session)return;lock(true);try{const code=norm(el('code').value);await checkWeb({},['GTIN','ASIN'].includes(classify(code))?code:'')}finally{lock(false)}};
el('cePhoto').onclick=()=>el('ceFile').click();
el('ceFile').onchange=async()=>{const file=el('ceFile').files[0];el('ceFile').value='';if(!file||busy||!session)return;lock(true);try{await checkPhoto((await jpeg(file)).data)}catch(e){state.photoNote='Foto no disponible';render()}finally{lock(false)}};
for(const id of ['cePhysical','ceReviewed','ceReference'])el(id).addEventListener('change',render);
for(const id of ['name','brand','model','code'])el(id).addEventListener('input',clear);
clear();
})();
