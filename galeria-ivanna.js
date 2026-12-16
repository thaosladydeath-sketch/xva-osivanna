 const urlXV='https://script.google.com/macros/s/AKfycbzMyxExfvaln2-J-KbbfR-ujrfZVTXiJxa-Dn6VfFXQvqkMCTxETu4BO6ORnujtMAyZGg/exec';
(()=>{
const $=s=>document.getElementById(s),btn=$('publicar-foto'),input=$('foto-fiesta'),wall=$('fotos-muro'),note=$('fotos-estado'),info=$('fotos-horario');
const codigo=(new URLSearchParams(location.search).get('c')||'').trim().toUpperCase();
const make=(tag,text='')=>{const e=document.createElement(tag);e.textContent=text;return e};
btn.textContent='Subir fotos y videos';btn.disabled=true;input.multiple=true;input.accept='image/*,video/*';
info.hidden=false;info.textContent='Verificando tu invitación…';
if(!/^[A-Z0-9-]{3,40}$/.test(codigo)){info.textContent='Abre tu enlace personalizado para ver y compartir recuerdos.';return}
const update=make('button','Actualizar galería'),more=make('button','Ver más'),msg=make('div'),dlg=make('dialog'),box=make('div'),close=make('button','Cerrar');
update.className=more.className=close.className='btn';more.hidden=true;
wall.before(update,msg);wall.after(more);document.body.append(dlg);dlg.append(close,box);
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
function card(row){
 const b=make('button');b.type='button';b.style.cssText='position:relative;aspect-ratio:4/5;width:100%;padding:0;overflow:hidden;border-radius:9px;border:1px solid #d9bd73;background:#f5edce;color:#654519;font:14px Georgia;cursor:pointer';
 b.setAttribute('aria-label',row.v?'Reproducir video':'Abrir foto');
 if(row.img){const im=make('img');im.src=row.img;im.alt='';im.style.cssText='width:100%;height:100%;object-fit:cover';b.append(im)}
 else b.textContent=row.v?'Video':'Ver foto';
 if(row.v){const icon=make('span','▶');icon.style.cssText='position:absolute;bottom:4px;right:4px;color:white;background:#0009;padding:6px 10px;border-radius:50%';b.append(icon)}
 b.onclick=()=>open(row);return b
}
async function load(start=0){
 if(update.disabled)return;
 update.disabled=more.disabled=true;msg.textContent='Cargando recuerdos…';
 try{
 const r=await api({accion:'lista',inicio:start});
 if(!busy)btn.disabled=false;
 info.textContent='Hasta 10 MB por archivo. Los demás invitados podrán ver y guardar lo que compartas.';
 if(!start)wall.replaceChildren();
 for(const item of r.page)wall.append(card(item));offset=start+r.page.length;more.hidden=offset>=r.total;
 msg.textContent=r.total?'Nuestra galería · '+r.total:'¡Comparte el primer recuerdo!'
 }catch(e){msg.textContent=e.message;if(btn.disabled&&!busy)info.textContent='Pulsa Actualizar galería para volver a intentar.'}
 finally{update.disabled=more.disabled=false}
}
update.onclick=()=>load();more.onclick=()=>load(offset);btn.onclick=()=>{if(!busy)input.click()};
input.onchange=async()=>{
 const files=Array.from(input.files);input.value='';if(!files.length||busy)return;
 busy=btn.disabled=true;const log=[];
 try{
 for(const [i,f] of files.entries()){
 note.textContent=[...log,'Subiendo '+(i+1)+' de '+files.length+'… Mantén abierta la invitación.'].join('\n');
 try{
 if(!f.size||f.size>10000000)throw Error('Elige un archivo de hasta 10 MB.');
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await f.arrayBuffer())),n=>n.toString(16).padStart(2,'0')).join('');
 const datos=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);reader.onerror=()=>reject(Error('No se pudo leer.'));reader.readAsDataURL(f)});
 const r=await api({accion:'subir',tipo:f.type,hash,datos});
 if(r.hash!==hash)throw Error('No se verificó la copia.');
 log.push(f.name+(r.repetido?' · Ya estaba en la galería':' · Guardado y verificado'))
 }catch(e){log.push(f.name+' · '+e.message)}
 }
 }finally{busy=btn.disabled=false;note.textContent=log.join('\n');await load()}
};
load();
})();
