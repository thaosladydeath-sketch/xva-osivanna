 const urlXV='https://script.google.com/macros/s/AKfycbzMyxExfvaln2-J-KbbfR-ujrfZVTXiJxa-Dn6VfFXQvqkMCTxETu4BO6ORnujtMAyZGg/exec';
(()=>{
const $=s=>document.getElementById(s),btn=$('publicar-foto'),input=$('foto-fiesta'),wall=$('fotos-muro'),note=$('fotos-estado'),info=$('fotos-horario');
const codigo=(new URLSearchParams(location.search).get('c')||'').trim().toUpperCase();
const make=(tag,text='')=>{const e=document.createElement(tag);e.textContent=text;return e};
btn.textContent='Compárteselo a Ivanna';btn.disabled=true;input.multiple=true;input.accept='image/*,video/*';
info.hidden=false;info.textContent='Verificando tu invitación…';
if(!/^[A-Z0-9-]{3,40}$/.test(codigo)){info.textContent='Abre tu enlace personalizado para ver y compartir recuerdos.';return}
const update=make('button','Reintentar'),more=make('button','Ver más'),msg=make('div'),dlg=make('dialog'),box=make('div'),close=make('button','Cerrar');
update.className=more.className=close.className='btn';more.hidden=true;
update.hidden=true;wall.before(update,msg);wall.after(more);document.body.append(dlg);dlg.append(close,box);
wall.style.cssText='display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin:15px auto';
dlg.style.cssText='max-width:96vw;max-height:93vh;text-align:center;background:#fff8df;color:#554725;padding:10px;border:0;border-radius:15px';
for(const n of [info,msg,note])n.style.cssText='font:15px/1.5 Georgia;margin:12px auto;white-space:pre-line;overflow-wrap:anywhere';
let current='',offset=0,busy=false,seq=0;
close.onclick=()=>dlg.close();dlg.onclose=()=>{seq++;box.replaceChildren();if(current)URL.revokeObjectURL(current);current=''};
async function api(x){
 let data;
 try{const r=await fetch(urlXV,{method:'POST',body:JSON.stringify({...x,codigo}),credentials:'omit',referrerPolicy:'no-referrer'});data=await r.json()}
 catch{throw Error('Sin respuesta de la galería. Revisa tu conexión y vuelve a intentarlo.')}
 if(!data.ok)throw Error(data.error||'Inténtalo otra vez.');
 return data
}
async function open(row){
 const turn=++seq;box.textContent='Abriendo…';dlg.showModal();
 try{
 const r=await api({accion:'abrir',n:row.n});if(turn!==seq)return;
 const raw=atob(r.datos),bytes=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
 const m=make(row.v?'video':'img');current=URL.createObjectURL(new Blob([bytes],{type:r.tipo}));
 m.style.cssText='display:block;max-width:86vw;max-height:72vh;margin:auto';m.controls=true;m.autoplay=true;m.playsInline=true;
 m.onerror=()=>{if(turn===seq)box.textContent='Tu dispositivo no puede mostrar este formato.'};m.src=current;box.replaceChildren(m)
 }catch(e){if(turn===seq)box.textContent=e.message}
}
const miniaturas=new Map(),pendientes=[],locales=new Map();
let activas=0;
function recordar(k,src){
 if(miniaturas.size>=60)miniaturas.delete(miniaturas.keys().next().value);
 miniaturas.set(k,src)
}
function pintar(b,src,fallo){
 const im=make('img');im.alt='';im.style.cssText='display:block;position:absolute;inset:0;width:100%;height:100%;object-fit:cover';
 im.onerror=()=>{im.remove();if(fallo)fallo()};
 im.src=src;b.prepend(im)
}
async function miniatura(row,b){
 if(!b.isConnected)return;
 const key=row.n.slice(7,71);
 let file=locales.get(key);
 if(!file){
   const r=await api({accion:'abrir',n:row.n});
   const raw=atob(r.datos),bytes=new Uint8Array(raw.length);
   for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
   file=new Blob([bytes],{type:r.tipo})
 }
 const url=URL.createObjectURL(file);
 try{
   const img=new Image();
   img.src=url;await img.decode();
   const canvas=make('canvas'),scale=Math.min(1,400/Math.max(img.naturalWidth,img.naturalHeight));
   canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));
   canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
   const ctx=canvas.getContext('2d');ctx.fillStyle='#fff8df';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
   const src=canvas.toDataURL('image/jpeg',.85);recordar(row.n,src);locales.delete(key);
   b.textContent='Ver foto';pintar(b,src)
 }finally{URL.revokeObjectURL(url)}
}
function procesar(){
 while(activas<2&&pendientes.length){
   const [row,b]=pendientes.shift();activas++;
   miniatura(row,b).catch(()=>{b.textContent='Ver foto'}).finally(()=>{activas--;procesar()})
 }
}
function pedir(row,b){
 b.textContent='Cargando…';pendientes.push([row,b]);queueMicrotask(procesar)
}
const visible='IntersectionObserver' in window?new IntersectionObserver(entries=>{
 for(const e of entries)if(e.isIntersecting){visible.unobserve(e.target);pedir(e.target.fotoXV,e.target)}
},{rootMargin:'200px'}):null;
function mostrar(row,b){
 const src=miniaturas.get(row.n)||row.img;
 b.textContent=row.v?'Video':'Ver foto';
 const fallback=()=>{
   if(row.v)return;
   if(visible){b.fotoXV=row;visible.observe(b)}else pedir(row,b)
 };
 if(src)pintar(b,src,fallback);else fallback()
}

function card(row){
 const b=make('button');b.type='button';b.style.cssText='position:relative;aspect-ratio:4/5;width:100%;padding:0;overflow:hidden;border-radius:9px;border:1px solid #d9bd73;background:#f5edce;color:#654519;font:14px Georgia;cursor:pointer';
 b.setAttribute('aria-label',row.v?'Reproducir video':'Abrir foto');
 mostrar(row,b);
 if(row.v){const icon=make('span','▶');icon.style.cssText='position:absolute;bottom:4px;right:4px;color:white;background:#0009;padding:6px 10px;border-radius:50%';b.append(icon)}
 b.onclick=()=>open(row);return b
}
async function load(start=0){
 if(update.disabled)return;
 update.disabled=more.disabled=true;msg.textContent='Cargando recuerdos…';
 try{
 const r=await api({accion:'lista',inicio:start});
 update.hidden=true;if(!busy)btn.disabled=false;
 info.textContent='Elige tus fotos y videos y acompáñalos con unas palabras.';
 if(!start)wall.replaceChildren();
 for(const item of r.page)wall.append(card(item));offset=start+r.page.length;more.hidden=offset>=r.total;
 msg.textContent=r.total?'Nuestra galería · '+r.total:'¡Comparte el primer recuerdo!'
 }catch(e){update.hidden=false;msg.textContent=e.message;if(btn.disabled&&!busy)info.textContent='Pulsa Reintentar para volver a intentar.'}
 finally{update.disabled=more.disabled=false}
}
update.onclick=()=>load();more.onclick=()=>load(offset);
const modal=make('dialog'),pick=make('button','＋ Elegir fotos y videos'),preview=make('div'),nombre=make('input'),texto=make('textarea'),send=make('button','Enviar a Ivanna'),salir=make('button','Cerrar'),estado=make('div'),titulo=make('h2','Para Ivanna'),aviso=make('p','Tu dedicatoria es privada. Los invitados podrán ver y guardar las fotos y videos. Máximo 10 MB por archivo.');
const css=make('style',`
#envioXV{box-sizing:border-box;width:min(440px,94vw);max-height:90vh;max-height:90dvh;overflow:auto;overscroll-behavior:contain;border:1px solid #b3964e;border-radius:22px;background:#fff9e7;color:#594120;padding:20px;text-align:center;font:16px/1.4 Georgia;box-shadow:0 15px 55px #29160542}
#envioXV::backdrop{background:#241b0ca6}
#envioXV h2{font:italic 34px Georgia;margin:0 0 12px}
#envioXV p,#envioXV [role=status]{font:14px/1.45 Georgia;margin:10px 0;overflow-wrap:anywhere}
#envioXV button{font:16px Georgia;padding:12px 16px;border:1px solid #aa894a;background:#fff8e0;color:#6b4e1c;border-radius:30px;cursor:pointer}
#envioXV button:disabled{opacity:.55}
#envioXV .principal{background:#79591e;color:#fff;width:100%}
#envioXV .cerrar{border:0;text-decoration:underline;background:none}
#envioXV input,#envioXV textarea{box-sizing:border-box;width:100%;padding:12px;background:#fffef8;color:#443015;font:16px/1.4 Georgia;border:1px solid #d4bb80;border-radius:10px;margin:5px 0;display:block}
#envioXV .fotos{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:10px 0}
#envioXV figure{position:relative;margin:0;min-width:0;background:#efe3bc;border-radius:10px;overflow:hidden}
#envioXV figure img,#envioXV figure video{display:block;width:100%;height:95px;object-fit:cover}
#envioXV figcaption{font:12px Georgia;padding:4px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#envioXV figure button{position:absolute;top:2px;right:2px;color:white;background:#392b19d9;border:0;padding:0;width:32px;height:32px;font-size:22px}
`);
modal.id='envioXV';titulo.id='tituloXV';modal.setAttribute('aria-labelledby',titulo.id);
nombre.placeholder='Tu nombre';nombre.maxLength=70;nombre.autocomplete='name';
texto.placeholder='Escribe aquí tu dedicatoria…';texto.rows=4;texto.maxLength=1200;
for(const e of [nombre,texto])e.setAttribute('aria-label',e.placeholder);
for(const e of [send,pick,salir])e.type='button';
preview.className='fotos';send.className='principal';salir.className='cerrar';estado.setAttribute('role','status');
modal.append(titulo,pick,preview,nombre,texto,aviso,estado,send,salir);
document.body.append(css,modal);
let lote=[];
btn.onclick=()=>{if(!busy){modal.showModal();modal.scrollTop=0}};
pick.onclick=()=>{if(!busy)input.click()};
salir.onclick=()=>modal.close();
modal.oncancel=e=>{if(busy)e.preventDefault()};
modal.onclose=()=>{if(lote.length||texto.value.trim())btn.textContent='Continuar mi envío'};
function pintarLote(){
 preview.replaceChildren();pick.textContent=lote.length?'＋ Agregar más':'＋ Elegir fotos y videos';
 for(const item of lote){
 const f=item.file,fig=make('figure'),v=f.type.startsWith('video/'),m=make(v?'video':'img'),quitar=make('button','×');
 m.muted=true;m.playsInline=true;m.preload='metadata';m.alt=f.name;m.src=item.url;
 quitar.type='button';quitar.disabled=busy||!!item.hash;quitar.setAttribute('aria-label','Quitar '+f.name);
 quitar.onclick=()=>{if(busy||item.hash)return;lote=lote.filter(a=>a!==item);URL.revokeObjectURL(item.url);pintarLote();estado.textContent=''};
 fig.append(m,make('figcaption',item.hash?'✓ Guardado':(v?'▶ ':'')+f.name));if(!item.hash)fig.append(quitar);preview.append(fig)
 }
}
input.onchange=()=>{
 const files=[...input.files];input.value='';if(busy||!files.length)return;
 let omitidos=0;
 for(const file of files){
 if(!file.size||file.size>10000000||lote.length>=50||!['image/jpeg','image/png','image/webp','image/heic','image/heif','video/mp4','video/quicktime','video/webm'].includes(file.type)){omitidos++;continue}
 lote.push({file,url:URL.createObjectURL(file)})
 }
 pintarLote();estado.textContent=omitidos?'Se omitieron '+omitidos+' archivos. Revisa el formato y el tamaño. Solo se enviarán los de la vista previa.':''
};
function bloquear(v){
 busy=v;for(const e of [btn,pick,send,nombre,texto,salir])e.disabled=v;
 for(const e of preview.querySelectorAll('button'))e.disabled=v
}
send.onclick=async()=>{
 if(busy)return;
 const n=nombre.value.trim(),t=texto.value.trim();
 if(!t&&!lote.length){estado.textContent='Elige una foto o video, o escribe una dedicatoria.';return}
 if((t&&!n)||(n&&!t)){estado.textContent=t?'Escribe tu nombre para firmar.':'Escribe una dedicatoria o borra el nombre para enviar solo archivos.';return}
 bloquear(true);let guardado=false;
 try{
 for(const [i,item] of lote.entries()){
 if(item.hash)continue;
 const f=item.file;
 estado.textContent='Enviando '+(i+1)+' de '+lote.length+'… Mantén abierta la invitación.';
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await f.arrayBuffer())),n=>n.toString(16).padStart(2,'0')).join('');
 if(!lote.some(x=>x.hash===hash)){
 const datos=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);reader.onerror=()=>reject(Error('No se pudo leer '+f.name));reader.readAsDataURL(f)});
 const r=await api({accion:'subir',tipo:f.type,hash,datos});
 if(r.hash!==hash)throw Error('No se verificó la copia.');
 if(f.type.startsWith('image/')){if(locales.size>=9)locales.delete(locales.keys().next().value);locales.set(hash,f)}
 }
 item.hash=hash
 }
 if(t){
 estado.textContent='Guardando tu dedicatoria…';
 await api({accion:'firmar',nombre:n,texto:t,fotos:[...new Set(lote.map(x=>x.hash))]})
 }
 guardado=true;note.textContent=t?(lote.length?'¡Gracias! Tu dedicatoria y tus archivos quedaron juntos en el libro de Ivanna.':'¡Gracias! Ivanna recibió tu dedicatoria.'):'¡Gracias! Tus archivos se guardaron en la galería.';
 lote.forEach(x=>URL.revokeObjectURL(x.url));lote=[];nombre.value=texto.value=estado.textContent='';btn.textContent='Compárteselo a Ivanna';send.textContent='Enviar a Ivanna';modal.close()
 }catch(e){
 const total=new Set(lote.filter(x=>x.hash).map(x=>x.hash)).size;
 estado.textContent=(total?'Archivos ya guardados: '+total+'. ':'')+e.message+' Tu envío quedó pendiente. Intenta de nuevo.';
 send.textContent='Reintentar envío'
 }finally{bloquear(false);pintarLote();if(guardado)await load()}
};
load();
})();
