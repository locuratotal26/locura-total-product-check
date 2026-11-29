'use strict';
let installPrompt=null;
const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const panel=document.getElementById('installPanel'),button=document.getElementById('installApp'),hint=document.getElementById('installHint');
function refresh(){panel.hidden=standalone();if(!standalone())hint.textContent=installPrompt?'Pulsa para instalar la aplicación en tu móvil.':'Si no aparece la instalación, abre esta página en Chrome y usa ⋮ → Añadir a pantalla de inicio.';}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;refresh()});
window.addEventListener('appinstalled',()=>{installPrompt=null;panel.hidden=true});
button.addEventListener('click',async()=>{if(!installPrompt){hint.textContent='En Chrome, pulsa ⋮ → Añadir a pantalla de inicio → Instalar. Si estás en un navegador interno, copia el enlace y ábrelo en Chrome.';return}const p=installPrompt;installPrompt=null;try{await p.prompt();const choice=await p.userChoice;if(choice.outcome==='accepted'){hint.textContent='Instalación solicitada.';return}}catch{}refresh()});
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js',{scope:'./'}).catch(()=>{hint.textContent='No se pudo preparar la instalación. Recarga en Chrome.'});
refresh();
