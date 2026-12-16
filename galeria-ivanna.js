import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getFirestore, collection, doc, getDoc, getDocs, writeBatch, onSnapshot, query, orderBy, limit, serverTimestamp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import { getAuth, GoogleAuthProvider, signInWithPopup } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';

const app = initializeApp({
  apiKey: 'AIzaSyBy_FGpgaOn5PmR6qkBuFTJj-Wg_GQcEH4',
  authDomain: 'xv-ivanna-aa920.firebaseapp.com',
  projectId: 'xv-ivanna-aa920',
  appId: '1:347193806636:web:5774f4a26c42300929a689'
}, 'galeria-ivanna');
const db = getFirestore(app);
const photos = collection(db, 'fotosFiesta');
const code = (new URLSearchParams(location.search).get('c') || '').trim().toUpperCase();
const input = document.querySelector('#foto-fiesta');
const status = document.querySelector('#fotos-estado');
const wall = document.querySelector('#fotos-muro');

function photoCard(snapshot, download = false) {
  const url = snapshot.data().jpeg;
  if (!url?.startsWith('data:image/jpeg;base64,')) return document.createTextNode('');
  const image = document.createElement('img');
  image.src = url;
  image.loading = 'lazy';
  image.alt = 'Foto de la fiesta de Ivanna';
  if (!download) return image;
  const link = document.createElement('a');
  link.href = url;
  link.download = 'XV-Ivanna-' + snapshot.id + '.jpg';
  link.append(image, document.createTextNode('Descargar'));
  const card = document.createElement('div');
  const remove = document.createElement('button');
  remove.type = 'button';
  remove.className = 'btn';
  remove.textContent = 'Eliminar foto';
  remove.onclick = async () => {
    if (!window.confirm('¿Eliminar esta foto de la galería?')) return;
    remove.disabled = true;
    try {
      const batch = writeBatch(db);
      batch.delete(snapshot.ref);
      batch.delete(doc(db, 'permisosFotosFiesta', snapshot.id));
      await batch.commit();
      card.remove();
    } catch {
      remove.textContent = 'Error al eliminar. Reintentar';
      remove.disabled = false;
    }
  };
  card.append(link, remove);
  return card;
}

onSnapshot(query(photos, orderBy('fecha', 'desc'), limit(24)), snapshot => {
  wall.replaceChildren(...snapshot.docs.map(photo => photoCard(photo)));
}, () => { status.textContent = 'La galería todavía no está disponible.'; });

const uploadOpens = Date.parse('2026-12-18T19:00:00-06:00');
const adminOpens = Date.parse('2026-12-19T00:00:00-06:00');
const uploadButton = document.querySelector('#publicar-foto');
const adminButton = document.querySelector('#descargar-fotos');
const schedule = document.querySelector('#fotos-horario');
let validInvitation = false;
let uploading = false;

function updateAvailability() {
  const open = Date.now() >= uploadOpens;
  uploadButton.disabled = !open || !validInvitation || uploading;
  schedule.textContent = open
    ? (validInvitation ? '' : 'Abre tu liga personalizada para subir fotos.')
    : 'Podrás subir fotos el 18 de diciembre a partir de las 7:00 p. m.';
  schedule.hidden = !schedule.textContent;
  adminButton.hidden = Date.now() < adminOpens;
}
updateAvailability();
setInterval(updateAvailability, 1000);

if (/^[A-Z0-9-]{3,40}$/.test(code)) {
  getDoc(doc(db, 'invitados', code)).then(snapshot => {
    validInvitation = snapshot.exists();
    updateAvailability();
  }).catch(() => { status.textContent = 'No se pudo verificar tu invitación.'; });
}

async function compress(file) {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const scale = Math.min(1, 900 / Math.max(image.width, image.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const ctx = canvas.getContext('2d', { alpha: false });
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    for (const quality of [.75, .6, .45, .3]) {
      const jpeg = canvas.toDataURL('image/jpeg', quality);
      if (jpeg.length <= 350000) return jpeg;
    }
    throw new Error('Imagen demasiado grande');
  } finally {
    URL.revokeObjectURL(url);
  }
}

input.addEventListener('change', async () => {
  const file = input.files[0];
  if (!file || uploadButton.disabled) return;
  uploading = true;
  updateAvailability();
  status.textContent = 'Subiendo tu foto…';
  try {
    if (file.size > 20000000) throw new Error('Archivo demasiado grande');
    const jpeg = await compress(file);
    const photo = doc(photos);
    const batch = writeBatch(db);
    batch.set(photo, { jpeg, fecha: serverTimestamp() });
    batch.set(doc(db, 'permisosFotosFiesta', photo.id), { codigo: code });
    await batch.commit();
    status.textContent = '¡Tu foto ya se publicó!';
  } catch {
    status.textContent = 'No se pudo publicar. Prueba con una foto JPG o PNG de hasta 20 MB.';
  } finally {
    input.value = '';
    uploading = false;
    updateAvailability();
  }
});

uploadButton.onclick = () => input.click();
adminButton.onclick = async () => {
  if (Date.now() < adminOpens) return;
  const adminWall = document.querySelector('#fotos-descargas');
  try {
    await signInWithPopup(getAuth(app), new GoogleAuthProvider());
    const snapshot = await getDocs(query(photos, orderBy('fecha', 'desc')));
    adminWall.replaceChildren(...snapshot.docs.map(photo => photoCard(photo, true)));
    if (snapshot.empty) adminWall.textContent = 'Todavía no hay fotos para descargar.';
  } catch {
    adminWall.textContent = 'Ingresa con la cuenta de administración autorizada.';
  }
};

// Prueba privada de almacenamiento, sin modificar el horario normal
{
 const urlXV='https://script.google.com/macros/s/AKfycbzMyxExfvaln2-J-KbbfR-ujrfZVTXiJxa-Dn6VfFXQvqkMCTxETu4BO6ORnujtMAyZGg/exec';
 const icon=uploadButton.parentElement.querySelector('.symbol');
 let taps=0,last=0,clave='',busy=false;
 const picker=document.createElement('input');
 picker.type='file'; picker.accept='image/*,video/*'; picker.multiple=true; picker.hidden=true;
 const button=document.createElement('button');button.type='button';button.className='btn';button.hidden=true;
 button.textContent='Subir fotos y videos';
 const note=document.createElement('div');note.style.cssText='white-space:pre-line;font:15px/1.5 Georgia;margin:12px 0;overflow-wrap:anywhere';
 note.setAttribute('role','status');
 const tiles=document.createElement('div');tiles.style.cssText='display:grid;grid-template-columns:repeat(2,1fr);gap:8px';
 uploadButton.after(picker,button,note,tiles);
 async function postXV(payload){
   const r=await fetch(urlXV,{method:'POST',credentials:'omit',body:JSON.stringify({...payload,clave}),referrerPolicy:'no-referrer'});
   if(!r.ok)throw Error('No se confirmó la conexión con Drive.');
   const data=await r.json();
   if(!data.ok)throw Error(data.error||'Drive no confirmó la subida.');
   return data;
 }
 icon.style.touchAction='manipulation';
 icon.addEventListener('click',async()=>{
   if(busy)return;
   const now=Date.now();if(now-last>2000)taps=0;last=now;
   if(++taps<3)return;taps=0;
   if(!validInvitation){note.textContent='Abre el enlace personalizado de un invitado válido.';return}
   const key=prompt('Clave privada de la prueba de Drive');if(!key)return;
   clave=key.trim();busy=true;note.textContent='Comprobando conexión…';
   try{
     await postXV({accion:'verificar'});
     button.hidden=false;uploadButton.hidden=true;schedule.style.display='none';
     note.textContent='Prueba real en Drive · Hasta 10 MB por archivo. Solo tú ves estas vistas previas.';
   }catch(err){note.textContent='Sin conexión confirmada. Revisa la implementación y la clave. '+err.message}
   finally{busy=false}
 });
 button.onclick=()=>{if(!busy)picker.click()};
 picker.onchange=async()=>{
   if(busy)return;
   const list=[...picker.files];picker.value='';busy=button.disabled=true;
   const log=[];
   try{
    for(const [i,f] of list.entries()){
     note.textContent=log.join('\n')+'\nEnviando '+(i+1)+' de '+list.length+'…';
     try{
       if(f.size>10000000||!f.size)throw Error('Elige un archivo de hasta 10 MB.');
       const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await f.arrayBuffer())),n=>n.toString(16).padStart(2,'0')).join('');
       const datos=await new Promise((ok,fail)=>{const reader=new FileReader();reader.onload=()=>ok(reader.result.split(',')[1]);reader.onerror=()=>fail(Error('No se pudo leer.'));reader.readAsDataURL(f)});
       const r=await postXV({tipo:f.type,hash,datos});
       if(r.hash!==hash)throw Error('No se confirmó el original.');
       log.push(f.name+(r.repetido?' · Ya estaba en Drive':' · Original verificado en Drive'));
       if(!tiles.querySelector('[data-hash="'+hash+'"]')){
         const m=document.createElement(f.type.startsWith('video/')?'video':'img');
         m.dataset.hash=hash;m.src=URL.createObjectURL(f);m.controls=true;m.playsInline=true;m.style.cssText='width:100%;max-height:220px;object-fit:contain;border-radius:8px';tiles.prepend(m)
       }
     }catch(err){log.push(f.name+' · Sin confirmar. '+err.message)}
    }
   }finally{note.textContent=log.join('\n');busy=button.disabled=false}
 };
}

