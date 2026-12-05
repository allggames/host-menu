// HOST | Gestión de banners en el administrador real (Supabase con MFA).
import { db, uid } from '../shared.js';

const dashboard = document.querySelector('#dashboard');
const tabs = dashboard?.querySelector('.tabs');
const ROOT = new URL('../', window.location.href);
const BUCKET = 'host-banner-images';
const MAX_BANNERS = 12;

function bannerImageURL(value) {
  if (!value) return '';
  try {
    const url = new URL(String(value), ROOT);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : '';
  } catch (_) { return ''; }
}
function validatedImage(value) {
  const raw = String(value ?? '').trim();
  if (!raw) return '';
  if (/^\.\/assets\/[a-zA-Z0-9_./-]+$/.test(raw)) return raw;
  try {
    const url = new URL(raw);
    if (url.protocol === 'https:') return url.href;
  } catch (_) {}
  throw Error('Usá una dirección HTTPS para la imagen, o ./assets/archivo.jpg.');
}
function validatedHref(value) {
  const raw = String(value ?? '').trim();
  if (!raw) return '#menu';
  if (/^#[a-zA-Z][a-zA-Z0-9_-]*$/.test(raw)) return raw;
  try {
    const url = new URL(raw);
    if (url.protocol === 'https:') return url.href;
  } catch (_) {}
  throw Error('El botón debe llevar a una sección (#menu) o una dirección HTTPS.');
}
function el(tag, className, text) {
  const n=document.createElement(tag);
  if (className) n.className=className;
  if (text !== undefined) n.textContent=String(text);
  return n;
}

if (dashboard && tabs && db && !document.querySelector('#host-banner-admin-panel')) {
  const tab=el('button','','Banners');
  tab.type='button';
  tab.dataset.tab='banners';
  const productsTab=tabs.querySelector('[data-tab="products"]');
  if (productsTab) productsTab.after(tab);
  else tabs.append(tab);

  const panel=el('section','panel hidden');
  panel.id='host-banner-admin-panel';
  panel.innerHTML=[
    '<div class="host-banner-heading"><div><h2>Banners del menú</h2>',
    '<p class="muted">Agregá, editá, ordená y ocultá banners. Los publicados se ven en el menú real de HOST.</p>',
    '</div><div class="host-banner-header-actions">',
    '<a class="button yellow" href="../" target="_blank" rel="noopener noreferrer">Ver menú público</a>',
    '<button id="host-banner-new" type="button">+ Nuevo banner</button></div></div>',
    '<div class="host-banner-admin-layout">',
    '<section class="host-banner-box"><div class="host-banner-box-head">',
    '<h3>Mis banners <span id="host-banner-count"></span></h3>',
    '<button type="button" class="secondary" id="host-banner-refresh">Actualizar</button></div>',
    '<p class="muted">Las flechas cambian el orden. Ocultar no elimina un banner ni su imagen.</p>',
    '<p id="host-banner-status" role="status" aria-live="polite"></p>',
    '<div id="host-banner-list"></div></section>',
    '<section class="host-banner-box"><h3 id="host-banner-editor-title">Nuevo banner</h3>',
    '<form id="host-banner-form">',
    '<input name="id" type="hidden">',
    '<label>Etiqueta superior<input name="kicker" maxlength="80" placeholder="PROMOCIONES HOST"></label>',
    '<label>Título principal<input name="title" maxlength="90" placeholder="EL SABOR QUE" required></label>',
    '<label>Texto destacado (amarillo)<input name="accent" maxlength="90" placeholder="PRENDE TODO"></label>',
    '<label>Descripción<textarea name="subtitle" rows="2" maxlength="180" placeholder="DESCUBRÍ LAS PROMOS DE HOST"></textarea></label>',
    '<label>Sticker (opcional)<input name="sticker" maxlength="70" placeholder="PROMOS HOST"></label>',
    '<div class="two">',
    '<label>Texto del botón<input name="button_label" maxlength="60" placeholder="VER MENÚ"></label>',
    '<label>Enlace del botón<input name="button_href" maxlength="500" placeholder="#menu"></label>',
    '</div>',
    '<label>Subir imagen de fondo (JPG, PNG o WebP; máximo 5 MB)',
    '<input type="file" name="banner_file" accept="image/jpeg,image/png,image/webp"></label>',
    '<label>O usar el enlace HTTPS de una imagen',
    '<input name="image_url" maxlength="1900" placeholder="https://..."></label>',
    '<div id="host-banner-preview" aria-label="Vista previa de la imagen"></div>',
    '<label class="host-banner-enabled"><input type="checkbox" name="enabled"> Publicar este banner en el menú</label>',
    '<p class="muted">Los banners nuevos comienzan ocultos hasta que elijas publicarlos.</p>',
    '<div class="host-banner-form-buttons">',
    '<button type="submit" id="host-banner-submit">Guardar banner</button>',
    '<button type="button" class="secondary" id="host-banner-clear">Limpiar</button>',
    '</div><p id="host-banner-form-status" role="status" aria-live="polite"></p>',
    '</form></section></div>'
  ].join('');
  dashboard.append(panel);

  const css=el('style');
  css.textContent=[
    '#host-banner-admin-panel .host-banner-heading{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:14px;margin:0 0 22px;}',
    '#host-banner-admin-panel .host-banner-heading h2{margin:0 0 5px;}',
    '#host-banner-admin-panel .host-banner-heading .muted{margin:0;max-width:570px;}',
    '#host-banner-admin-panel .host-banner-header-actions{display:flex;gap:9px;flex-wrap:wrap;align-items:center;}',
    '#host-banner-admin-panel .host-banner-admin-layout{display:grid;grid-template-columns:minmax(0,1.03fr) minmax(290px,.97fr);gap:16px;align-items:start;}',
    '#host-banner-admin-panel .host-banner-box{min-width:0;padding:17px;border:1px solid #594134;border-radius:15px;background:rgba(255,190,50,.025);}',
    '#host-banner-admin-panel .host-banner-box-head{display:flex;justify-content:space-between;align-items:center;gap:8px;}',
    '#host-banner-admin-panel h3{margin:0 0 13px;color:#ffc329;}',
    '#host-banner-admin-panel #host-banner-status,#host-banner-form-status{min-height:21px;font-size:13px;color:#ffc329;}',
    '#host-banner-admin-panel .host-banner-card{display:flex;gap:12px;border:1px solid rgba(255,195,41,.25);border-radius:11px;padding:12px;margin:11px 0;background:rgba(0,0,0,.19);}',
    '#host-banner-admin-panel .host-banner-card.is-hidden{opacity:.67;border-style:dashed;}',
    '#host-banner-admin-panel .host-banner-thumb{height:74px;width:100px;flex:none;border-radius:8px;object-fit:cover;background:#332018;}',
    '#host-banner-admin-panel .host-banner-card-info{min-width:0;flex:1;}',
    '#host-banner-admin-panel .host-banner-card-info strong{display:block;overflow-wrap:anywhere;}',
    '#host-banner-admin-panel .host-banner-card-info small{display:block;color:#c9b6a8;margin:6px 0;font-size:12px;}',
    '#host-banner-admin-panel .host-banner-card-actions{display:flex;gap:6px;flex-wrap:wrap;margin-top:9px;}',
    '#host-banner-admin-panel .host-banner-card-actions button{font-size:12px;min-width:0;padding:8px 10px;}',
    '#host-banner-admin-panel #host-banner-form label{display:block;font-size:13px;font-weight:800;margin:12px 0 0;}',
    '#host-banner-admin-panel #host-banner-form :is(input:not([type="checkbox"]),textarea){display:block;width:100%;box-sizing:border-box;margin-top:6px;}',
    '#host-banner-admin-panel #host-banner-form .host-banner-enabled{display:flex;gap:10px;align-items:center;margin:17px 0 0;}',
    '#host-banner-admin-panel #host-banner-form .host-banner-enabled input{width:auto;margin:0;accent-color:#ffc329;}',
    '#host-banner-admin-panel #host-banner-preview{min-height:125px;border:1px dashed #80604c;border-radius:10px;background:#26160f;display:flex;justify-content:center;align-items:center;overflow:hidden;margin-top:13px;color:#c6ad9d;font-size:13px;}',
    '#host-banner-admin-panel #host-banner-preview img{width:100%;max-height:190px;object-fit:cover;}',
    '#host-banner-admin-panel .host-banner-form-buttons{display:flex;flex-wrap:wrap;gap:9px;margin-top:15px;}',
    '#host-banner-admin-panel .host-banner-form-buttons button{flex:1 1 150px;}',
    '@media(max-width:850px){#host-banner-admin-panel .host-banner-admin-layout{grid-template-columns:1fr;}}',
    '@media(max-width:520px){#host-banner-admin-panel .host-banner-box{padding:12px;}#host-banner-admin-panel .host-banner-card{flex-wrap:wrap;}#host-banner-admin-panel .host-banner-thumb{height:64px;width:70px;}}'
  ].join('');
  document.head.append(css);

  const form=panel.querySelector('#host-banner-form');
  const list=panel.querySelector('#host-banner-list');
  const status=panel.querySelector('#host-banner-status');
  const formStatus=panel.querySelector('#host-banner-form-status');
  const preview=panel.querySelector('#host-banner-preview');
  const submit=panel.querySelector('#host-banner-submit');
  const bannerCount=panel.querySelector('#host-banner-count');
  let banners=[];
  let busy=false;
  let editingId=null;
  let blobURL=null;
  const field=name=>form.elements.namedItem(name);
  const msg=text=>{status.textContent=text||'';};
  const formMsg=text=>{formStatus.textContent=text||'';};

  function releaseBlob() {
    if (blobURL) URL.revokeObjectURL(blobURL);
    blobURL=null;
    preview.replaceChildren();
  }
  function showImage(value,isFile=false) {
    releaseBlob();
    if (!value) {
      preview.textContent='Sin imagen: el banner mostrará un fondo oscuro.';
      return;
    }
    const image=el('img');
    image.alt='Vista previa del banner';
    if (isFile) {
      blobURL=URL.createObjectURL(value);
      image.src=blobURL;
    } else {
      const src=bannerImageURL(value);
      if (!src) {preview.textContent='Enlace de imagen inválido.';return;}
      image.src=src;
    }
    image.addEventListener('error',()=>{
      releaseBlob();
      preview.textContent='No se pudo cargar la imagen seleccionada.';
    },{once:true});
    preview.append(image);
  }
  function clearEditor() {
    form.reset();
    editingId=null;
    field('id').value='';
    field('button_href').value='#menu';
    field('enabled').checked=false;
    panel.querySelector('#host-banner-editor-title').textContent='Nuevo banner';
    showImage('');
    formMsg('');
  }
  function edit(id) {
    const b=banners.find(x=>x.id===id);
    if (!b) return;
    editingId=id;
    for (const name of [
      'id','kicker','title','accent','subtitle','sticker','button_label','button_href','image_url'
    ]) field(name).value=b[name]??'';
    field('enabled').checked=Boolean(b.enabled);
    field('banner_file').value='';
    panel.querySelector('#host-banner-editor-title').textContent='Editar: '+b.title;
    showImage(b.image_url);
    formMsg('');
    form.scrollIntoView({behavior:'smooth',block:'start'});
  }

  function control(label,action,disabled=false,danger=false) {
    const button=el('button',danger?'danger':'secondary',label);
    button.type='button';button.disabled=disabled;
    button.dataset.action=action;
    return button;
  }
  function draw() {
    list.replaceChildren();
    bannerCount.textContent='('+banners.length+'/'+MAX_BANNERS+')';
    if (!banners.length) {
      list.append(el('p','muted','Todavía no se cargaron banners.'));
      return;
    }
    banners.forEach((b,index)=>{
      const card=el('article','host-banner-card'+(b.enabled?'':' is-hidden'));
      card.dataset.id=b.id;
      const photoURL=bannerImageURL(b.image_url);
      if (photoURL) {
        const img=el('img','host-banner-thumb');
        img.src=photoURL;img.alt='';img.loading='lazy';
        img.addEventListener('error',()=>img.remove(),{once:true});
        card.append(img);
      } else card.append(el('div','host-banner-thumb'));
      const information=el('div','host-banner-card-info');
      information.append(el('strong','',String(b.title||'')+' '+String(b.accent||'')));
      information.append(el('small','',(b.enabled?'Publicado':'Oculto')+' · Posición '+(index+1)));
      const actions=el('div','host-banner-card-actions');
      actions.append(
        control('Editar','edit'),
        control(b.enabled?'Ocultar':'Publicar','toggle'),
        control('↑','up',index===0),
        control('↓','down',index===banners.length-1),
        control('Eliminar','delete',false,true)
      );
      information.append(actions);
      card.append(information);
      list.append(card);
    });
  }

  async function reload() {
    if (busy)return;
    busy=true;
    msg('Cargando banners...');
    try {
      const {data,error}=await db.from('host_menu_banners')
        .select('*')
        .order('position',{ascending:true})
        .order('created_at',{ascending:true});
      if(error)throw error;
      banners=data||[];
      draw();
      msg('Los cambios en banners publicados se reflejan en el menú público.');
    }catch(error){
      console.error('HOST banners:',error);
      msg('No se pudieron cargar los banners: '+error.message);
    }finally{busy=false;}
  }

  async function toggle(b) {
    const {data,error}=await db.from('host_menu_banners')
      .update({enabled:!b.enabled,updated_at:new Date().toISOString()})
      .eq('id',b.id).select('id,enabled');
    if(error)throw error;
    if(data?.length!==1)throw Error('No se confirmó el cambio de visibilidad.');
  }
  async function move(b,offset) {
    const next=banners.slice();
    const from=next.findIndex(x=>x.id===b.id);
    const to=from+offset;
    if(to<0||to>=next.length)return;
    const item=next.splice(from,1)[0];
    next.splice(to,0,item);
    const {data,error}=await db.rpc('host_admin_set_banner_order',{p_ids:next.map(x=>x.id)});
    if(error)throw error;
    if(Number(data)!==next.length)throw Error('No se confirmó el orden.');
  }
  async function remove(b) {
    if(!confirm('¿Eliminar definitivamente el banner «'+b.title+'»?'))return false;
    const {data,error}=await db.from('host_menu_banners')
      .delete().eq('id',b.id).select('id');
    if(error)throw error;
    if(data?.length!==1)throw Error('No se confirmó la eliminación.');
    if(editingId===b.id)clearEditor();
    return true;
  }

  list.addEventListener('click',async event=>{
    const button=event.target.closest('button[data-action]');
    if(!button||busy)return;
    const card=button.closest('[data-id]');
    const b=banners.find(x=>x.id===card?.dataset.id);
    if(!b)return;
    const action=button.dataset.action;
    if(action==='edit'){edit(b.id);return;}
    busy=true;
    button.disabled=true;
    let feedback='';
    try{
      if(action==='toggle'){
        await toggle(b);
        feedback=b.enabled?'Banner oculto. Se conserva en el administrador.':'Banner publicado en el menú.';
      }
      if(action==='up'||action==='down'){
        await move(b,action==='up'?-1:1);
        feedback='Orden guardado correctamente.';
      }
      if(action==='delete'){
        const removed=await remove(b);
        if(removed)feedback='Banner eliminado.';
      }
    }catch(error){
      console.error('HOST banners:',error);
      feedback='No se pudo guardar: '+error.message;
    }finally{
      busy=false;
      await reload();
      if(feedback)msg(feedback);
    }
  });

  field('banner_file').addEventListener('change',()=>{
    const file=field('banner_file').files?.[0];
    if(file)showImage(file,true);
    else showImage(field('image_url').value);
  });
  field('image_url').addEventListener('change',()=>{
    if(!field('banner_file').files?.length)showImage(field('image_url').value);
  });

  form.addEventListener('submit',async event=>{
    event.preventDefault();
    if(busy)return;
    const old=editingId?banners.find(x=>x.id===editingId):null;
    if(editingId&&!old){formMsg('El banner cambió. Recargá y volvé a editar.');return;}
    if(!editingId&&banners.length>=MAX_BANNERS){
      formMsg('Se permiten hasta '+MAX_BANNERS+' banners.');return;
    }
    const formData=new FormData(form);
    const file=field('banner_file').files?.[0];
    const title=String(formData.get('title')??'').trim();
    if(!title){formMsg('Ingresá un título.');return;}
    let img,href;
    try{
      img=validatedImage(formData.get('image_url'));
      href=validatedHref(formData.get('button_href'));
      if(file&&(file.size>5242880||!['image/jpeg','image/png','image/webp'].includes(file.type)))
        throw Error('La imagen debe ser JPG, PNG o WebP y pesar hasta 5 MB.');
    }catch(error){formMsg(error.message);return;}
    busy=true;submit.disabled=true;
    formMsg('Guardando banner...');
    let completed=false;
    try{
      if(file){
        const ext={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[file.type];
        const path='banners/'+uid()+'.'+ext;
        const result=await db.storage.from(BUCKET)
          .upload(path,file,{contentType:file.type,upsert:false});
        if(result.error)throw result.error;
        img=db.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
      }
      const payload={
        kicker:String(formData.get('kicker')??'').trim(),
        title,
        accent:String(formData.get('accent')??'').trim(),
        subtitle:String(formData.get('subtitle')??'').trim(),
        sticker:String(formData.get('sticker')??'').trim(),
        button_label:String(formData.get('button_label')??'').trim(),
        button_href:href,
        image_url:img,
        enabled:field('enabled').checked,
        updated_at:new Date().toISOString()
      };
      const query=db.from('host_menu_banners');
      const {data,error}=old
        ? await query.update(payload).eq('id',old.id).select('id')
        : await query.insert({...payload,position:banners.length}).select('id');
      if(error)throw error;
      if(data?.length!==1)throw Error('No se confirmó el guardado.');
      completed=true;
      clearEditor();
    }catch(error){
      console.error('HOST banner guardado:',error);
      formMsg('No se pudo guardar: '+error.message);
    }finally{
      busy=false;submit.disabled=false;
      await reload();
      if(completed)formMsg('Banner guardado correctamente. Si está publicado, se mostrará en el menú.');
    }
  });

  panel.querySelector('#host-banner-new').addEventListener('click',()=>{
    clearEditor();form.scrollIntoView({behavior:'smooth',block:'start'});
    field('title').focus({preventScroll:true});
  });
  panel.querySelector('#host-banner-clear').addEventListener('click',clearEditor);
  panel.querySelector('#host-banner-refresh').addEventListener('click',reload);

  // Integración con las pestañas dinámicas existentes del administrador HOST.
  tabs.addEventListener('click',event=>{
    const target=event.target.closest('button[data-tab]');
    if(target&&target!==tab)panel.classList.add('hidden');
  },true);
  tab.addEventListener('click',()=>{
    const entering=panel.classList.contains('hidden');
    tabs.querySelectorAll('[data-tab]').forEach(button=>{
      button.classList.toggle('active',button===tab);
    });
    dashboard.querySelectorAll(':scope > .panel').forEach(section=>{
      section.classList.toggle('hidden',section!==panel);
    });
    if(entering)reload();
  });

  clearEditor();
}
