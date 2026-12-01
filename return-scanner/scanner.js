'use strict';
const SUPABASE_URL='https://bepeiatxumpovpijmwmc.supabase.co';
const SUPABASE_PUBLISHABLE_KEY='sb_publishable_0wtlABuFC4F1m88EY2Pv3w_9HEHTD0f';
const $=id=>document.getElementById(id), t=v=>String(v??'').trim(), norm=v=>t(v).toUpperCase().replace(/[\s-]/g,'');
const msg=(s,bad=false)=>{$('status').textContent=s;$('status').classList.toggle('warning',bad)};
const productFields=['name','brand','model','manufacturer','weight','features'];
let db, session, busy=false, stream, timer, epoch=0, selected=[], market=null, saved=false, verified=false, realPhoto=null;
const key='locura-return-manifest-v1';
function classify(code){const c=norm(code);if(/^LPN[A-Z0-9]+$/.test(c))return 'LPN';if(/^X0[A-Z0-9]{8}$/.test(c))return 'FNSKU';if(/^(B[A-Z0-9]{9}|[0-9]{9}[0-9X])$/.test(c))return 'ASIN';if(/^(\d{8}|\d{12}|\d{13}|\d{14})$/.test(c)){const d=[...c].map(Number),check=d.pop();return (10-d.reverse().reduce((s,v,i)=>s+v*(i%2?1:3),0)%10)%10===check?'GTIN':'Desconocido';}return 'Desconocido'}
function isDhlTransport(code){const c=norm(code);return /^0034\d{16}$/.test(c)||/^(?:\(Y\)|Y)?AP\d{10,18}$/.test(c)}
function showDhlTransport(){reset();$('kind').textContent='DHL · etiqueta de transporte';msg('Etiqueta DHL leída. El código de envío no identifica el artículo. Escanea el EAN de la caja del producto, fotografía el artículo o utiliza una correspondencia facilitada por el proveedor.');}
function reviewScannedCode(code){reset();$('code').value=code;$('kind').textContent='Tipo: '+classify(code);msg('Código leído. Comprueba que pertenece al producto y no al transporte antes de pulsar Identificar código.',true)}
function manifest(){try{return JSON.parse(localStorage.getItem(key)||'[]')}catch{return []}}
function matchManifest(c){const a=manifest().filter(x=>norm(x.lpn)===norm(c));return a.length===1?a[0]:null}
function stop(){epoch++;clearTimeout(timer);if(stream)stream.getTracks().forEach(x=>x.stop());stream=null;$('video').srcObject=null;$('video').hidden=true;$('stop').hidden=true}
function lock(v){busy=v;['scan','photo','labelPhoto','lookup','next','save','code','name','brand','model','manufacturer','weight','features','price','condition','confirmed','manifest','clearManifest','logout'].forEach(id=>$(id).disabled=v);if(!v)$('save').disabled=saved}
function reset(keep=false){stop();const c=keep?$('code').value:'';productFields.forEach(id=>$(id).value='');$('code').value=c;$('condition').value='Sin comprobar';$('price').value='10';$('confirmed').checked=false;$('market').textContent='—';$('euroNote').textContent='';$('euroOffers').replaceChildren();$('euroDetails').hidden=true;$('photos').replaceChildren();$('sources').replaceChildren();$('photoNote').textContent='';$('saved').textContent='';$('kind').textContent='';selected=[];market=null;saved=false;verified=false;realPhoto=null;$('save').disabled=false}
function fill(p){for(const id of ['name','brand','model','manufacturer','features'])if(t(p?.[id]))$(id).value=t(p[id]);if(Number(p?.weight_kg)>0)$('weight').value=p.weight_kg}
async function invoke(name,body){const {data,error}=await db.functions.invoke(name,{body});if(error){let detail='';if(name==='importar-foto-web'&&error.context instanceof Response){try{const payload=await error.context.clone().json();const allowed=['Servidor no compatible','No se pudo descargar la imagen','Formato no compatible','Imagen demasiado grande','Imagen no válida'];if(allowed.includes(payload?.error))detail=payload.error}catch{}}throw Error(detail||error.message||'Servicio no disponible')}if(data?.error)throw Error(data.error);return data}
function imageType(bytes){if(bytes.length>=3&&bytes[0]===255&&bytes[1]===216&&bytes[2]===255)return 'image/jpeg';if(bytes.length>=8&&[137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v))return 'image/png';if(bytes.length>=12&&String.fromCharCode(...bytes.slice(0,4))==='RIFF'&&String.fromCharCode(...bytes.slice(8,12))==='WEBP')return 'image/webp';return ''}
async function importPhoto(url){const d=await invoke('importar-foto-web',{url});if(!(d instanceof Blob)||d.size===0||d.size>8*1024*1024)throw Error('La foto web no es un archivo de imagen válido.');const mime=imageType(new Uint8Array(await d.slice(0,12).arrayBuffer()));if(!mime||(d.type&&d.type!=='application/octet-stream'&&d.type!==mime))throw Error('Formato de foto web no compatible.');return new Blob([d],{type:mime})}
function sources(data){$('sources').replaceChildren();for(const s of (data.sources||[]).slice(0,6)){if(!/^https:\/\//i.test(t(s.url)))continue;const p=document.createElement('p'),a=document.createElement('a');a.href=s.url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=t(s.title)||'Fuente';p.append(a);$('sources').append(p)}}
function renderPhotos(items){$('photos').replaceChildren();selected=items;for(const f of items){const fig=document.createElement('figure'),im=document.createElement('img'),lab=document.createElement('label'),check=document.createElement('input');im.src=f.preview;im.alt='Foto candidata';im.referrerPolicy='no-referrer';im.loading='lazy';check.type='checkbox';check.checked=f.use;check.onchange=()=>{f.use=check.checked};lab.append(check,document.createTextNode(f.blob?'Foto real':'Confirmar'));fig.append(im,lab);$('photos').append(fig)}}
async function images(q,exact){try{const data=await invoke('buscar-imagenes',{q:q.slice(0,250)});const seen=new Set(),items=realPhoto?[realPhoto]:[];for(const f of data.images||[]){if(!/^https:\/\//i.test(t(f.imageUrl))||seen.has(f.imageUrl))continue;seen.add(f.imageUrl);items.push({url:f.imageUrl,preview:/^https:\/\//i.test(t(f.thumbnailUrl))?f.thumbnailUrl:f.imageUrl,use:false});if(items.length>=5)break}renderPhotos(items);$('photoNote').textContent='Fotos sugeridas: confirma que coinciden con el artículo y tienes derecho a utilizarlas.'}catch(e){$('photoNote').textContent='Fotos web no disponibles: '+e.message}}
async function euroPrices(commercial,exact){
  const name=t($('name').value);if(!name)return;
  try{const data=await invoke('return-scanner-precios-europa',{name,brand:t($('brand').value),model:t($('model').value),commercial,exact});const offers=(data.offers||[]).filter(x=>Number.isFinite(x.price_eur)&&x.price_eur>0&&/^https:\/\//i.test(t(x.url)));if(!offers.length){$('euroNote').textContent='No se encontraron ofertas europeas con fuente.';return}
  const values=offers.map(x=>x.price_eur).sort((a,b)=>a-b),eur=n=>n.toLocaleString('es-ES',{style:'currency',currency:'EUR'});
  const range=values.length===1?eur(values[0]):eur(values[0])+' – '+eur(values[values.length-1]);
  $('euroNote').textContent=(data.kind==='exact'&&exact?'Ofertas del mismo modelo: ':'Productos similares, no precio confirmado: ')+range;
  if(market===null)$('market').textContent=range;
  const box=$('euroOffers');box.replaceChildren();for(const x of offers){const p=document.createElement('p'),a=document.createElement('a');a.href=x.url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=(t(x.shop)||'Tienda')+' · '+t(x.country)+' · '+eur(x.price_eur);p.append(a);box.append(p)}
  $('euroDetails').hidden=false;
  }catch(e){$('euroNote').textContent='Comparación europea no disponible: '+e.message}
}

async function web(p,commercial){const data=await invoke('buscar-producto-web',{name:t(p.name),brand:t(p.brand),model:t(p.model),barcode:commercial});const w=data.product||data.producto||{};const exact=!data.identity_unverified&&((commercial&&norm(w.barcode)===norm(commercial))||(t(p.brand)&&t(p.model)&&norm(p.brand)===norm(w.brand)&&norm(p.model)===norm(w.model)))&&(data.sources||[]).length>0;verified=Boolean(exact);if(exact){fill(w);if(Number(w.market_price_eur)>0){market=Number(w.market_price_eur);$('market').textContent=market.toFixed(2)+' €'}}else{if(!t($('name').value)&&t(w.name))$('name').value=t(w.name);$('features').value=[t($('features').value),'Identidad web no confirmada. Revisar antes de publicar.'].filter(Boolean).join('\n')}
sources(data);if(t($('name').value))await Promise.all([images([$('name').value,$('brand').value,$('model').value,commercial].filter(Boolean).join(' '),exact),euroPrices(commercial,exact)]);msg(exact?'Coincidencia propuesta con fuentes. Comprueba el artículo real.':'Identidad sin confirmar. Revisa el artículo, fotos y ficha.',!exact)}
async function lookup(){if(busy||!session)return;const code=norm($('code').value);if(!code)return msg('Introduce o escanea un código.',true);$('code').value=code;reset(true);lock(true);try{const kind=classify(code);$('kind').textContent='Tipo: '+kind;let p={},commercial=code;if(['LPN','FNSKU','Desconocido'].includes(kind)){const mapped=matchManifest(code);if(!mapped){const {data,error}=await db.from('productos').select('name,brand,model,features,manufacturer,weight,barcode').eq('barcode',code).limit(2);if(error)throw error;if(data?.length===1){fill({...data[0],weight_kg:data[0].weight});msg('Ficha anterior encontrada; comprueba el artículo y su estado.');return}msg('Código interno sin correspondencia. Importa el listado del proveedor o fotografía el producto.',true);return}p=mapped;commercial=t(mapped.ean||mapped.asin);if(!['GTIN','ASIN'].includes(classify(commercial)))commercial='';fill(p);if(!commercial&&!t(p.name))return msg('Listado sin referencia comercial ni nombre.',true)}msg('Buscando producto, precio y fotos…');await web(p,commercial)}catch(e){msg('No se pudo completar: '+e.message,true)}finally{lock(false)}}
async function start(){
  if(busy)return;stop();
  if(!('BarcodeDetector'in window)||!navigator.mediaDevices?.getUserMedia)return msg('Escáner nativo no disponible. Abre en Chrome Android o utiliza Foto etiqueta o el código manual.',true);
  const token=epoch;
  try{
    const available=await BarcodeDetector.getSupportedFormats();
    const formats=['ean_13','ean_8','upc_a','upc_e','code_128','code_39','code_93','itf','qr_code','data_matrix','codabar','pdf417','aztec'].filter(x=>available.includes(x));
    if(!formats.length)throw Error('Formatos no compatibles');
    const detector=new BarcodeDetector({formats});
    const camera=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1080}},audio:false});
    if(token!==epoch){camera.getTracks().forEach(x=>x.stop());return}
    stream=camera;const video=$('video');video.srcObject=camera;video.hidden=false;$('stop').hidden=false;await video.play();
    msg('Apunta al código. Evita reflejos y deja visibles ambos extremos.');
    let errors=0,previous='',repeats=0;
    const tick=async()=>{
      if(token!==epoch)return;
      try{
        if(video.readyState>=2){
          const raw=[...new Set((await detector.detect(video)).map(x=>t(x.rawValue)).filter(x=>x&&x.length<=60))];
          if(token!==epoch)return;errors=0;
          if(raw.some(isDhlTransport)){showDhlTransport();return}
          const product=raw.filter(x=>['GTIN','ASIN','LPN','FNSKU'].includes(classify(x)));
          if(product.length===1&&!/^\d{14}$/.test(norm(product[0]))){$('code').value=product[0];stop();await lookup();return}
          if(raw.length===1){const candidate=raw[0];repeats=candidate===previous?repeats+1:1;previous=candidate;if(repeats>=2){reviewScannedCode(candidate);return}}
          else if(raw.length>1){msg('Varios códigos detectados. Acerca la cámara a uno solo o utiliza Foto etiqueta.',true);previous='';repeats=0}
          else{previous='';repeats=0}
        }
      }catch(e){if(token===epoch&&++errors>=4){stop();msg('No se pudo leer con la cámara: '+(e.message||'error de lectura')+'. Prueba Foto etiqueta o el código manual.',true);return}}
      if(token===epoch)timer=setTimeout(tick,250);
    };tick();
  }catch(e){if(token===epoch){stop();msg('Cámara no disponible: '+e.message,true)}}
}
async function jpeg(blob){if(!blob||blob.size>18*1024*1024)throw Error('Imagen demasiado grande');const bm=await createImageBitmap(blob);try{const s=Math.min(1,1600/Math.max(bm.width,bm.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(bm.width*s));c.height=Math.max(1,Math.round(bm.height*s));const ctx=c.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(bm,0,0,c.width,c.height);return {data:c.toDataURL('image/jpeg',.85),blob:await new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error('No se pudo convertir la foto')),'image/jpeg',.85))}}finally{bm.close()}}
async function analyze(file){if(!file||busy)return;reset(true);lock(true);try{msg('Analizando fotografía…');const j=await jpeg(file);realPhoto={blob:j.blob,preview:j.data,use:true};renderPhotos([realPhoto]);const c=t($('code').value),commercial=['GTIN','ASIN'].includes(classify(c))?c:'';const data=await invoke('analizar-producto',{image:j.data,barcode:commercial});const p=data.product||data.producto||{};if(!t(p.name))throw Error('No se identificó el producto');fill(p);await web(p,commercial)}catch(e){msg('Análisis incompleto: '+e.message,true)}finally{lock(false)}}

function csvRows(input){
  const s=input.replace(/^\uFEFF/,'');
  const first=s.split(/\r?\n/,1)[0]||'';
  const count=sep=>{let q=false,n=0;for(let i=0;i<first.length;i++){if(first[i]==='"'){if(q&&first[i+1]==='"'){i++;continue}q=!q}else if(!q&&first[i]===sep)n++}return n};
  const sep=[',',';','\t'].sort((a,b)=>count(b)-count(a))[0];
  let rows=[],row=[],field='',quoted=false;
  for(let i=0;i<s.length;i++){const c=s[i];if(c==='"'){if(quoted&&s[i+1]==='"'){field+='"';i++}else if(quoted||field==='')quoted=!quoted;else field+=c}else if(!quoted&&c===sep){row.push(field);field=''}else if(!quoted&&(c==='\n'||c==='\r')){if(c==='\r'&&s[i+1]==='\n')i++;row.push(field);if(row.some(x=>x.trim()))rows.push(row);row=[];field=''}else field+=c}
  if(quoted)throw Error('CSV con comillas sin cerrar');row.push(field);if(row.some(x=>x.trim()))rows.push(row);if(rows.length<2)throw Error('CSV sin registros');
  const alias={lpn:'lpn','license plate number':'lpn','return lpn':'lpn',asin:'asin',ean:'ean',gtin:'ean',upc:'ean',barcode:'ean',name:'name',nombre:'name',titulo:'name',title:'name','product name':'name','product title':'name',producto:'name',brand:'brand',marca:'brand',model:'model',modelo:'model'};
  const headers=rows.shift().map(v=>alias[v.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')]||'');
  if(!headers.includes('lpn'))throw Error('Falta la columna LPN');
  return rows.map(r=>Object.fromEntries(headers.map((h,i)=>[h,r[i]||'']).filter(([h])=>h)));
}
async function readLabel(file){
  if(!file||busy||!session)return;
  reset();lock(true);
  try{
    msg('Leyendo etiqueta y traduciendo datos comerciales…');
    const j=await jpeg(file);
    let scanned=[];
    if('BarcodeDetector' in window){try{const bm=await createImageBitmap(j.blob);try{const d=new BarcodeDetector();scanned=(await d.detect(bm)).map(x=>norm(x.rawValue))}finally{bm.close()}}catch{}}
    if(scanned.some(isDhlTransport)){showDhlTransport();return}
    const result=await invoke('leer-etiqueta-devolucion',{image:j.data});
    if(Array.isArray(result.codes)&&result.codes.some(isDhlTransport)){showDhlTransport();return}
    const all=[...new Set((Array.isArray(result.codes)?result.codes:[]).map(norm))].filter(x=>classify(x)!=='Desconocido');
    const native=[...new Set(scanned)].filter(x=>classify(x)!=='Desconocido');
    const commercial=all.filter(x=>['GTIN','ASIN'].includes(classify(x)));
    const internal=all.filter(x=>['LPN','FNSKU'].includes(classify(x)));
    const candidates=native.filter(x=>!all.includes(x));
    $('kind').textContent='Idioma: '+(t(result.language)||'No determinado')+' · '+all.length+' código(s) IA · '+native.length+' cámara';
    let p={name:t(result.name),brand:t(result.brand),model:t(result.model)};
    fill(p);
    if(commercial.length>1||(!commercial.length&&internal.length>1)){msg('Hay varios códigos posibles: '+all.join(', ')+'. Introduce el correcto para continuar.',true);return}
    let c=commercial[0]||internal[0]||'';
    if(!c&&candidates.length===1)c=candidates[0];
    $('code').value=c;
    let id=commercial[0]||'';
    if(!id&&c){const mapped=matchManifest(c);if(mapped){p={...p,...Object.fromEntries(Object.entries(mapped).filter(([,v])=>t(v)))};const test=norm(mapped.ean||mapped.asin);if(['GTIN','ASIN'].includes(classify(test)))id=test}}
    if(!id&&c&&['LPN','FNSKU'].includes(classify(c))&&!p.name&&!p.model&&!p.brand){
      const {data,error}=await db.from('productos').select('name,brand,model,features,manufacturer,weight,barcode').eq('barcode',c).limit(2);
      if(error)throw error;
      if(data?.length===1){fill({...data[0],weight_kg:data[0].weight});msg('Ficha anterior encontrada; comprueba el artículo y su estado.');return}
    }
    if(!id&&!p.name&&!p.model&&!p.brand){
      if(candidates.length>1&&!c){msg('La cámara ha leído varios identificadores posibles. Revisa la etiqueta e introduce el código comercial correcto.',true);return}
      msg(c?'Código leído: '+c+'. Si es comercial, compruébalo y pulsa Identificar código. Para un código interno, importa el listado del proveedor o fotografía el artículo.':'No se ha identificado el producto. Fotografía toda la etiqueta con buena luz o el artículo.',true);return
    }
    fill(p);
    await web(p,id);
  }catch(e){msg('Lectura incompleta: '+e.message,true)}finally{lock(false)}
}

async function save(){if(busy||saved||!session)return;if(!$('confirmed').checked||!t($('name').value))return msg('Revisa y confirma la ficha antes de guardar.',true);const price=Number($('price').value),weight=$('weight').value===''?null:Number($('weight').value);if(!Number.isFinite(price)||price<=0||weight!==null&&(!Number.isFinite(weight)||weight<0))return msg('Revisa precio y peso.',true);lock(true);const paths=[];let inserted=false;try{const code=norm($('code').value);if(['LPN','FNSKU'].includes(classify(code))){const {data,error}=await db.from('productos').select('id').eq('barcode',code).limit(1);if(error)throw error;if(data?.length&&!confirm('Ya existe una ficha con este código interno. ¿Guardar otra?'))return}
for(const f of selected.filter(x=>x.use)){let blob=f.blob;if(!blob){blob=await importPhoto(f.url)}const j=await jpeg(blob);const path=session.user.id+'/return-scanner/'+crypto.randomUUID()+'.jpg';const {error}=await db.storage.from('locura-productos').upload(path,j.blob,{contentType:'image/jpeg',upsert:false});if(error)throw error;paths.push(path)}
const row={name:t($('name').value),brand:t($('brand').value)||null,model:t($('model').value)||null,manufacturer:t($('manufacturer').value)||null,barcode:code||null,weight,price,condition:$('condition').value,auth:'Sin verificar',features:t($('features').value)||null,market_price:market,approved:false,image_urls:paths};const {data,error}=await db.from('productos').insert(row).select('id').single();if(error)throw error;inserted=true;saved=true;$('saved').textContent='Borrador '+data.id+' guardado en Product Check. No publicado.';msg('Guardado correctamente.');}catch(e){if(!inserted&&paths.length)await db.storage.from('locura-productos').remove(paths);msg('No se pudo guardar: '+e.message,true)}finally{lock(false)}}
function show(s){session=s;$('login').hidden=!!s;$('workspace').hidden=!s;$('logout').hidden=!s;if(!s)reset()}
async function init(){if(!window.supabase){$('loginStatus').textContent='No se pudo cargar Supabase.';return}db=window.supabase.createClient(SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY);const {data}=await db.auth.getSession();show(data.session);db.auth.onAuthStateChange((_event,s)=>show(s));
$('loginForm').onsubmit=async e=>{e.preventDefault();$('loginStatus').textContent='Conectando…';const {error}=await db.auth.signInWithPassword({email:$('email').value,password:$('password').value});$('password').value='';$('loginStatus').textContent=error?'No se pudo iniciar sesión. Revisa las credenciales.':''};
$('logout').onclick=async()=>{await db.auth.signOut()};$('scan').onclick=start;$('stop').onclick=stop;$('lookup').onclick=lookup;$('code').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();lookup()}};$('labelPhoto').onclick=()=>{$('labelFile').click()};$('labelFile').onchange=async()=>{const f=$('labelFile').files[0];$('labelFile').value='';await readLabel(f)};$('photo').onclick=()=>{$('file').click()};$('file').onchange=async()=>{const f=$('file').files[0];$('file').value='';await analyze(f)};$('save').onclick=save;$('next').onclick=()=>{reset();msg('Preparado para el siguiente producto.')};
$('manifest').onchange=async()=>{try{const f=$('manifest').files[0];if(!f||f.size>2e6)throw Error('Máximo 2 MB');const raw=await f.text();const a=/\.csv$/i.test(f.name)?csvRows(raw):JSON.parse(raw.replace(/^\uFEFF/,''));if(!Array.isArray(a)||a.length>10000)throw Error('Formato inválido');const rows=a.filter(x=>x&&typeof x==='object'&&t(x.lpn)).map(x=>Object.fromEntries(['lpn','asin','ean','name','brand','model'].map(k=>[k,t(x[k]).slice(0,150)])));if(!rows.length)throw Error('No hay códigos LPN');localStorage.setItem(key,JSON.stringify(rows));$('manifestStatus').textContent=rows.length+' correspondencias locales cargadas.'}catch(e){$('manifestStatus').textContent=e.message}$('manifest').value=''};$('clearManifest').onclick=()=>{localStorage.removeItem(key);$('manifestStatus').textContent='Listado local borrado.'};window.addEventListener('pagehide',stop);
}init();
