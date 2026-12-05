/* HOST — DEMO aislada de banners. No conecta con Supabase ni con el menú real. */
(function () {
  'use strict';

  const KEY = 'HOST_CARRUSEL_BANNERS_DEMO_V1';
  const MAX_BANNERS = 8;
  const DEFAULT_IMAGE = '../assets/banner-host.jpg';
  const EXAMPLES = [
    {id:'demo-original',kicker:'HOST · POLLO FRITO',title:'EL SABOR QUE',
     accent:'PRENDE TODO',subtitle:'BURGERS · BUCKETS · COMBOS',
     button:'VER NUESTRO MENÚ',href:'#demo-menu',sticker:'PEDÍ POR WHATSAPP',
     image:DEFAULT_IMAGE,enabled:true},
    {id:'demo-promos',kicker:'PROMOCIONES HOST',title:'DESCUENTOS',
     accent:'TODOS LOS DÍAS',subtitle:'DESCUBRÍ LAS PROMOS DISPONIBLES PARA VOS',
     button:'VER PROMOCIONES',href:'#demo-menu',sticker:'PROMOS HOST',
     image:DEFAULT_IMAGE,enabled:true},
    {id:'demo-puntos',kicker:'BENEFICIOS HOST',title:'PEDÍ, SUMÁ',
     accent:'Y CANJEÁ PUNTOS',subtitle:'REGISTRATE EN EL MENÚ Y ACUMULÁ PUNTOS CON TUS PEDIDOS',
     button:'CONOCÉ EL MENÚ',href:'#demo-menu',sticker:'SUMÁ PUNTOS',
     image:DEFAULT_IMAGE,enabled:true}
  ];

  function byId(id) { return document.getElementById(id); }
  function cloneExamples() { return EXAMPLES.map(function (s) { return Object.assign({},s); }); }

  function safeImage(source) {
    const value = String(source || '').trim();
    if (!value) return DEFAULT_IMAGE;
    if (/^data:image\/(?:webp|jpeg|png);base64,[a-zA-Z0-9+/=]+$/.test(value)) return value;
    try {
      const url = new URL(value,window.location.href);
      if (url.protocol === 'https:' || url.protocol === 'http:') return url.href;
    } catch (_) {}
    return DEFAULT_IMAGE;
  }

  function safeLink(source) {
    const value = String(source || '').trim();
    if (!value || value[0] === '#') return value || '#demo-menu';
    try {
      const url = new URL(value,window.location.href);
      if (url.protocol === 'https:' || url.protocol === 'http:') return url.href;
    } catch (_) {}
    return '#demo-menu';
  }

  function read() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw === null) return cloneExamples();
      const list = JSON.parse(raw);
      if (!Array.isArray(list)) return cloneExamples();
      return list.filter(function (b) { return b && typeof b.id === 'string'; }).slice(0,MAX_BANNERS);
    } catch (_) { return cloneExamples(); }
  }

  function persist(list) {
    try {
      localStorage.setItem(KEY,JSON.stringify(list));
      window.dispatchEvent(new Event('host-demo-banners-updated'));
      return true;
    } catch (_) {
      alert('No se pudo guardar en este navegador. Puede que esté lleno el almacenamiento; probá una imagen más liviana.');
      return false;
    }
  }

  function element(tag,classes,text) {
    const n=document.createElement(tag);
    if (classes) n.className=classes;
    if (text !== undefined) n.textContent=String(text);
    return n;
  }

  function initPreview() {
    const viewport=byId('carousel-window');
    const track=byId('carousel-track');
    const dots=byId('banner-dots');
    const next=byId('banner-next');
    const prev=byId('banner-prev');
    const pause=byId('banner-pause');
    const prefersReduced=window.matchMedia('(prefers-reduced-motion: reduce)');
    let current=0;
    let visible=[];
    let paused=prefersReduced.matches;
    let pointerX=null;
    let hover=false;

    function setSlide(index) {
      if (!visible.length) return;
      current=(index+visible.length)%visible.length;
      track.style.transform='translateX(-'+(current*100)+'%)';
      dots.querySelectorAll('button').forEach(function (btn,i) {
        btn.setAttribute('aria-current',i===current?'true':'false');
        btn.setAttribute('aria-label','Ir al banner '+(i+1)+' de '+visible.length);
      });
      viewport.setAttribute('aria-label','Banner '+(current+1)+' de '+visible.length);
    }

    function buildSlide(slide,index) {
      const article=element('article','banner-slide');
      article.setAttribute('role','group');
      article.setAttribute('aria-roledescription','diapositiva');
      article.setAttribute('aria-label',(index+1)+' de '+visible.length+': '+String(slide.title||''));
      const photo=element('img','banner-image');
      photo.src=safeImage(slide.image);
      photo.alt='';
      photo.loading=index===0?'eager':'lazy';
      photo.onerror=function(){this.style.display='none';};
      article.append(photo,element('div','banner-shade'));
      const content=element('div','banner-content');
      if (slide.kicker) content.append(element('span','banner-kicker',slide.kicker));
      const title=element('h2');
      title.append(document.createTextNode(slide.title||'HOST'));
      if (slide.accent) title.append(element('span','',slide.accent));
      content.append(title);
      if (slide.subtitle)content.append(element('p','banner-subtitle',slide.subtitle));
      if (slide.button) {
        const button=element('a','banner-cta',slide.button+'  ›');
        button.href=safeLink(slide.href);
        if (/^https?:\/\//.test(String(slide.href||'')) &&
            new URL(button.href).origin!==location.origin) {
          button.target='_blank';button.rel='noopener noreferrer';
        }
        content.append(button);
      }
      article.append(content);
      if (slide.sticker) article.append(element('span','banner-sticker',slide.sticker));
      return article;
    }

    function render() {
      const all=read();
      visible=all.filter(function (slide) {return slide.enabled !== false;});
      track.replaceChildren();
      dots.replaceChildren();
      visible.forEach(function (slide,i) {
        track.append(buildSlide(slide,i));
        const dot=element('button');
        dot.type='button';
        dot.addEventListener('click',function(){setSlide(i);});
        dots.append(dot);
      });
      if (!visible.length) {
        const empty=element('div','carousel-empty');
        const wrapper=element('div');
        wrapper.append(element('strong','','No hay banners visibles'),
                       element('p','','Activá al menos uno desde el administrador de prueba.'));
        empty.append(wrapper);
        track.append(empty);
        track.style.transform='';
      }
      const multiple=visible.length>1;
      next.hidden=prev.hidden=pause.hidden=!multiple;
      dots.hidden=!multiple;
      current=Math.min(current,Math.max(0,visible.length-1));
      setSlide(current);
    }

    prev.addEventListener('click',function(){setSlide(current-1);});
    next.addEventListener('click',function(){setSlide(current+1);});
    viewport.addEventListener('keydown',function(e){
      if(e.key==='ArrowLeft'){e.preventDefault();setSlide(current-1);}
      if(e.key==='ArrowRight'){e.preventDefault();setSlide(current+1);}
    });
    viewport.addEventListener('mouseenter',function(){hover=true;});
    viewport.addEventListener('mouseleave',function(){hover=false;});
    viewport.addEventListener('focusin',function(){hover=true;});
    viewport.addEventListener('focusout',function(e){
      if (!viewport.contains(e.relatedTarget)) hover=false;
    });
    viewport.addEventListener('touchstart',function(e){
      if(e.touches.length===1) pointerX=e.touches[0].clientX;
    },{passive:true});
    viewport.addEventListener('touchend',function(e){
      if(pointerX===null||!e.changedTouches.length)return;
      const distance=e.changedTouches[0].clientX-pointerX;
      pointerX=null;
      if(Math.abs(distance)>45)setSlide(current+(distance<0?1:-1));
    },{passive:true});
    pause.addEventListener('click',function(){
      paused=!paused;
      pause.textContent=paused?'Reanudar rotación':'Pausar rotación';
      pause.setAttribute('aria-label',pause.textContent);
    });
    if (prefersReduced.matches) {
      pause.textContent='Iniciar rotación';
      pause.setAttribute('aria-label','Iniciar rotación');
    }
    window.setInterval(function(){
      if(visible.length>1 && !paused && !hover && !document.hidden)setSlide(current+1);
    },5200);
    window.addEventListener('storage',function(e){
      if(e.key===KEY)render();
    });
    window.addEventListener('host-demo-banners-updated',render);
    render();
  }

  function shrinkImage(file) {
    return new Promise(function(resolve,reject){
      if (!file || !/^image\/(jpeg|png|webp)$/.test(file.type)) {
        reject(Error('Elegí una imagen JPG, PNG o WebP.'));return;
      }
      if (file.size>9*1024*1024) {
        reject(Error('La imagen es muy grande. Elegí una de menos de 9 MB.'));return;
      }
      const objectURL=URL.createObjectURL(file);
      const img=new Image();
      img.onload=function(){
        URL.revokeObjectURL(objectURL);
        try {
          const ratio=Math.min(1,1500/img.naturalWidth,850/img.naturalHeight);
          const canvas=document.createElement('canvas');
          canvas.width=Math.max(1,Math.round(img.naturalWidth*ratio));
          canvas.height=Math.max(1,Math.round(img.naturalHeight*ratio));
          canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
          const data=canvas.toDataURL('image/webp',.67);
          if(!/^data:image\/webp;base64,/.test(data) || data.length>1100000)
            throw Error('No se pudo comprimir lo suficiente. Probá una imagen más liviana.');
          resolve(data);
        }catch(e){reject(e);}
      };
      img.onerror=function(){URL.revokeObjectURL(objectURL);reject(Error('No se pudo leer la imagen.'));};
      img.src=objectURL;
    });
  }

  function initAdmin() {
    const form=byId('banner-form');
    const list=byId('banner-admin-list');
    const counter=byId('count-banners');
    const status=byId('editor-status');
    const title=byId('editor-title');
    const preview=byId('editor-image-preview');
    let banners=read();
    let editingId=null;
    let uploadedImage=null;

    function field(name){return form.elements.namedItem(name);}
    function message(value){status.textContent=value;}
    function imagePreview(source) {
      preview.replaceChildren();
      if(!source){preview.append(element('span','','Sin imagen seleccionada'));return;}
      const img=element('img');
      img.src=safeImage(source);
      img.alt='Vista previa de banner';
      img.onerror=function(){preview.replaceChildren(element('span','','No se pudo cargar la imagen.'));};
      preview.append(img);
    }

    function resetEditor() {
      form.reset();
      field('id').value='';
      field('image').value=DEFAULT_IMAGE;
      field('enabled').checked=true;
      editingId=null;
      uploadedImage=null;
      title.textContent='Agregar banner';
      imagePreview(DEFAULT_IMAGE);
      message('');
    }

    function edit(id) {
      const banner=banners.find(function(x){return x.id===id;});
      if(!banner)return;
      editingId=id;uploadedImage=null;
      ['id','kicker','title','accent','subtitle','sticker','button','href','image'].forEach(function(name){
        field(name).value=banner[name]||'';
      });
      field('upload').value='';
      field('enabled').checked=banner.enabled!==false;
      title.textContent='Editar: '+String(banner.title||'Banner');
      imagePreview(banner.image);
      message('');
      form.scrollIntoView({behavior:'smooth',block:'start'});
    }

    function store(next,successText){
      if (!persist(next))return false;
      banners=next;
      renderList();
      message(successText||'Guardado en esta demo.');
      return true;
    }

    function renderList() {
      list.replaceChildren();
      counter.textContent='('+banners.length+'/'+MAX_BANNERS+')';
      if (!banners.length) {
        list.append(element('p','muted','No tenés banners. Creá uno desde el formulario.'));
        return;
      }
      banners.forEach(function(banner,index){
        const card=element('article','banner-admin-card'+(banner.enabled===false?' is-hidden':''));
        const thumb=element('img','banner-admin-thumb');
        thumb.src=safeImage(banner.image);thumb.alt='';
        thumb.onerror=function(){this.style.display='none';};
        const body=element('div','banner-admin-card-content');
        body.append(element('strong','',String(banner.title||'')+' '+String(banner.accent||'')));
        body.append(element('small','',banner.enabled!==false
          ? 'Activo · Posición '+(index+1) : 'Oculto · Posición '+(index+1)));
        const actions=element('div','banner-admin-actions');

        function action(label,callback,disabled,destructive) {
          const btn=element('button',destructive?'danger':'',label);
          btn.type='button';btn.disabled=!!disabled;
          btn.addEventListener('click',callback);
          actions.append(btn);
        }
        action('Editar',function(){edit(banner.id);});
        action(banner.enabled===false?'Mostrar':'Ocultar',function(){
          const next=banners.map(function(x){return Object.assign({},x);});
          next[index].enabled=next[index].enabled===false;
          store(next,'Visibilidad guardada. Mirá el carrusel para comprobarlo.');
        });
        action('↑',function(){
          const next=banners.slice();
          const item=next.splice(index,1)[0];
          next.splice(index-1,0,item);
          store(next,'Nuevo orden guardado.');
        },index===0);
        action('↓',function(){
          const next=banners.slice();
          const item=next.splice(index,1)[0];
          next.splice(index+1,0,item);
          store(next,'Nuevo orden guardado.');
        },index===banners.length-1);
        action('Eliminar',function(){
          if(!confirm('¿Eliminar este banner de la demo?'))return;
          if(store(banners.filter(function(x){return x.id!==banner.id;}),'Banner eliminado de la demo.')){
            if(editingId===banner.id)resetEditor();
          }
        },false,true);
        body.append(actions);
        card.append(thumb,body);
        list.append(card);
      });
    }

    form.addEventListener('submit',async function(event){
      event.preventDefault();
      const save=byId('save-banner');
      const formData=new FormData(form);
      if(!String(formData.get('title')||'').trim()||!String(formData.get('accent')||'').trim()){
        message('Escribí el título y el texto destacado.');return;
      }
      if(!editingId && banners.length>=MAX_BANNERS){
        message('Esta demo admite hasta '+MAX_BANNERS+' banners.');return;
      }
      save.disabled=true;
      message('Guardando banner...');
      try {
        const file=field('upload').files[0];
        let image=uploadedImage||String(formData.get('image')||'').trim()||DEFAULT_IMAGE;
        if(file) image=await shrinkImage(file);
        const id=editingId||('demo-'+Date.now()+'-'+Math.random().toString(36).slice(2,8));
        const nextBanner={
          id:id,
          kicker:String(formData.get('kicker')||'').trim(),
          title:String(formData.get('title')||'').trim(),
          accent:String(formData.get('accent')||'').trim(),
          subtitle:String(formData.get('subtitle')||'').trim(),
          sticker:String(formData.get('sticker')||'').trim(),
          button:String(formData.get('button')||'').trim(),
          href:safeLink(formData.get('href')),
          image:safeImage(image),
          enabled:field('enabled').checked
        };
        const next=editingId
          ? banners.map(function(x){return x.id===id?nextBanner:x;})
          : banners.concat(nextBanner);
        if(store(next,'Banner guardado. Abrí «Ver carrusel de prueba» para verlo.')){
          resetEditor();
          message('Banner guardado correctamente en esta demo. No se publicó en el menú real.');
        }
      }catch(error){
        message('Error: '+error.message);
      }finally{save.disabled=false;}
    });
    field('upload').addEventListener('change',async function(){
      const file=field('upload').files[0];
      if (!file)return;
      message('Preparando imagen...');
      try {
        uploadedImage=await shrinkImage(file);
        imagePreview(uploadedImage);
        message('Imagen preparada. Tocá «Guardar banner» para aplicarla.');
      }catch(e){uploadedImage=null;message('Error: '+e.message);}
    });
    field('image').addEventListener('change',function(){
      uploadedImage=null;
      field('upload').value='';
      imagePreview(field('image').value);
    });
    byId('new-banner').addEventListener('click',function(){
      resetEditor();
      form.scrollIntoView({behavior:'smooth',block:'start'});
      field('title').focus({preventScroll:true});
    });
    byId('cancel-banner').addEventListener('click',resetEditor);
    byId('reset-banners').addEventListener('click',function(){
      if(!confirm('¿Volver a los tres banners de ejemplo? Se perderán tus ediciones de prueba.'))return;
      if(store(cloneExamples(),'Ejemplos restaurados.'))resetEditor();
    });
    window.addEventListener('storage',function(e){
      if(e.key===KEY){banners=read();renderList();}
    });
    renderList();
    resetEditor();
  }

  if (document.body.dataset.page==='preview')initPreview();
  if (document.body.dataset.page==='admin')initAdmin();
})();