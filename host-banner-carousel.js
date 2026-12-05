// HOST | Banner deslizable del menú público.
// Carga únicamente banners publicados. Si Supabase falla, conserva el banner original.
import { db } from './shared.js';

const originalBanner = document.querySelector('.host-main > .host-hero');

function bannerElement(tag, cssClass, text) {
  const element = document.createElement(tag);
  if (cssClass) element.className = cssClass;
  if (text !== undefined) element.textContent = String(text ?? '');
  return element;
}

function bannerUrl(value, fallback = '') {
  const raw = String(value ?? '').trim();
  if (!raw) return fallback;
  try {
    const url = new URL(raw, window.location.href);
    return url.protocol === 'https:' || url.protocol === 'http:'
      ? url.href
      : fallback;
  } catch (_error) {
    return fallback;
  }
}

function bannerHref(value) {
  const raw = String(value ?? '').trim();
  if (!raw) return '#menu';
  return bannerUrl(raw, '#menu');
}

function createSlide(banner, index, total) {
  const slide = bannerElement(
    'section',
    'host-hero host-banner-slide host-banner-variant-' + (index % 3)
  );
  slide.setAttribute('role', 'group');
  slide.setAttribute('aria-roledescription', 'diapositiva');
  slide.setAttribute('aria-label',
    (index + 1) + ' de ' + total + ': ' + String(banner.title || 'HOST')
  );
  const imageSource = bannerUrl(banner.image_url);
  if (imageSource) {
    const image = bannerElement('img', 'host-banner-image');
    image.src = imageSource;
    image.alt = '';
    image.loading = index === 0 ? 'eager' : 'lazy';
    image.decoding = 'async';
    image.addEventListener('error', () => image.remove(), { once: true });
    slide.append(image);
  }
  slide.append(bannerElement('div', 'host-banner-shade'));

  const content = bannerElement('div', 'hero-content');
  if (banner.kicker) {
    content.append(bannerElement('span', 'hero-kicker', banner.kicker));
  }
  const title = bannerElement('h1');
  title.append(document.createTextNode(String(banner.title || 'HOST')));
  if (banner.accent) title.append(bannerElement('span', '', banner.accent));
  content.append(title);
  if (banner.subtitle) content.append(bannerElement('p', '', banner.subtitle));
  if (banner.button_label) {
    const button = bannerElement('a', 'hero-button');
    button.href = bannerHref(banner.button_href);
    button.append(document.createTextNode(banner.button_label));
    button.append(bannerElement('span', '', '›'));
    const destination = new URL(button.href);
    if (destination.origin !== window.location.origin) {
      button.target = '_blank';
      button.rel = 'noopener noreferrer';
    }
    content.append(button);
  }
  slide.append(content);
  if (banner.sticker) {
    slide.append(bannerElement('div', 'hero-sticker', banner.sticker));
  }
  return slide;
}

function mountCarousel(banners) {
  if (!originalBanner || !originalBanner.isConnected) return;
  if (!banners.length) {
    // Desactivar todos los banners desde el admin oculta la sección completa.
    originalBanner.remove();
    return;
  }

  const carousel = bannerElement('section', 'host-banner-carousel');
  carousel.setAttribute('aria-label', 'Promociones y novedades de HOST');
  carousel.setAttribute('aria-roledescription', 'carrusel');

  const viewport = bannerElement('div', 'host-banner-viewport');
  viewport.tabIndex = 0;
  viewport.setAttribute('aria-label', 'Banner promocional. Usá las flechas para cambiar.');
  const track = bannerElement('div', 'host-banner-track');
  track.setAttribute('aria-live', 'off');
  const slides = banners.map((banner, index) =>
    createSlide(banner, index, banners.length)
  );
  track.append(...slides);
  viewport.append(track);
  carousel.append(viewport);

  const previous = bannerElement('button', 'host-banner-arrow host-banner-arrow-prev', '‹');
  const next = bannerElement('button', 'host-banner-arrow host-banner-arrow-next', '›');
  const dots = bannerElement('div', 'host-banner-controls');
  const pause = bannerElement('button', 'host-banner-pause', 'Pausar');
  previous.type = next.type = pause.type = 'button';
  previous.setAttribute('aria-label', 'Banner anterior');
  next.setAttribute('aria-label', 'Banner siguiente');
  pause.setAttribute('aria-label', 'Pausar avance automático');
  const dotButtons = banners.map((_banner, index) => {
    const dot = bannerElement('button');
    dot.type = 'button';
    dot.setAttribute('aria-label', 'Ver banner ' + (index + 1));
    dot.addEventListener('click', () => setSlide(index));
    dots.append(dot);
    return dot;
  });

  if (banners.length > 1) carousel.append(previous, next, dots, pause);
  let active = 0;
  let fingerStartX = null;
  let hovering = false;
  let paused = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function setSlide(index) {
    active = (index + banners.length) % banners.length;
    track.style.transform = 'translate3d(-' + active * 100 + '%,0,0)';
    slides.forEach((slide, position) => {
      const selected = position === active;
      slide.inert = !selected;
      slide.setAttribute('aria-hidden', selected ? 'false' : 'true');
    });
    dotButtons.forEach((dot, position) => {
      dot.setAttribute('aria-current', position === active ? 'true' : 'false');
    });
    viewport.setAttribute(
      'aria-label',
      'Banner ' + (active + 1) + ' de ' + banners.length + '. Usá las flechas para cambiar.'
    );
  }

  previous.addEventListener('click', () => setSlide(active - 1));
  next.addEventListener('click', () => setSlide(active + 1));
  viewport.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      setSlide(active - 1);
    }
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      setSlide(active + 1);
    }
  });
  viewport.addEventListener('touchstart', (event) => {
    if (event.touches.length === 1) fingerStartX = event.touches[0].clientX;
  }, { passive: true });
  viewport.addEventListener('touchend', (event) => {
    if (fingerStartX === null || !event.changedTouches.length) return;
    const delta = event.changedTouches[0].clientX - fingerStartX;
    fingerStartX = null;
    if (Math.abs(delta) > 45) setSlide(active + (delta < 0 ? 1 : -1));
  }, { passive: true });
  viewport.addEventListener('mouseenter', () => { hovering = true; });
  viewport.addEventListener('mouseleave', () => { hovering = false; });
  viewport.addEventListener('focusin', () => { hovering = true; });
  viewport.addEventListener('focusout', event => {
    if (!viewport.contains(event.relatedTarget)) hovering = false;
  });
  if (paused) {
    pause.textContent = 'Reanudar';
    pause.setAttribute('aria-label', 'Reanudar avance automático');
  }
  pause.addEventListener('click', () => {
    paused = !paused;
    pause.textContent = paused ? 'Reanudar' : 'Pausar';
    pause.setAttribute('aria-label', paused
      ? 'Reanudar avance automático' : 'Pausar avance automático');
  });

  setSlide(0);
  originalBanner.replaceWith(carousel);

  if (banners.length > 1) {
    window.setInterval(() => {
      if (!paused && !hovering && !document.hidden) setSlide(active + 1);
    }, 5200);
  }
}

async function loadHostBanners() {
  if (!db || !originalBanner) return;
  try {
    const { data, error } = await db
      .from('host_menu_banners')
      .select('id,kicker,title,accent,subtitle,sticker,button_label,button_href,image_url,position')
      .eq('enabled', true)
      .order('position', { ascending: true })
      .order('created_at', { ascending: true });
    if (error) throw error;
    if (!Array.isArray(data)) throw Error('El servidor no devolvió una lista de banners.');
    mountCarousel(data);
  } catch (error) {
    // Ante un error no se bloquean el carrito ni los pedidos: sigue el banner anterior.
    console.warn('HOST banners: conservando banner principal:', error?.message || error);
  }
}

loadHostBanners();
