// Interactive building blocks: image slider, lightbox, 3D tilt, typing effect, scroll reveal.
import { esc, img, icon, formatDate } from './util.js';

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ============================================================ galleries */
// Every slider registers its images (with captions + post details) so the
// lightbox can browse the same set at full size.
const galleries = new Map();
let galleryCounter = 0;

export function resetGalleries() {
  galleries.clear();
  stopAllSliders();
}

export function registerGallery(images, meta = {}) {
  const id = `g${++galleryCounter}`;
  galleries.set(
    id,
    images.map((im) => ({ src: im.src, caption: im.caption || '', title: meta.title || '', date: meta.date || '', text: meta.text || '' })),
  );
  return id;
}

/* =============================================================== slider */

export function sliderHTML(images, { ratio = 'aspect-[4/5]', meta = {}, sizes = 900, rounded = '' } = {}) {
  const list = (images || []).filter((i) => i && i.src);
  if (!list.length) {
    return `<div class="slider ${ratio} ${rounded}"><div class="empty-media">${icon('image', 'w-10 h-10')}</div></div>`;
  }
  const gid = registerGallery(list, meta);
  const multi = list.length > 1;
  return `
  <div class="slider ${ratio} ${rounded}" data-gallery="${gid}" tabindex="0" role="region" aria-roledescription="carousel" aria-label="${esc(meta.title || 'معرض صور')}">
    <div class="slider-track">
      ${list
        .map(
          (im, i) => `
        <figure class="slide${i === 0 ? ' is-active' : ''}" data-index="${i}" aria-label="${i + 1} / ${list.length}">
          <img class="bg" src="${esc(img(im.src, 160))}" alt="" aria-hidden="true" loading="lazy" decoding="async">
          <img class="fg" src="${esc(img(im.src, sizes))}" alt="${esc(im.caption || meta.title || '')}" ${i === 0 ? '' : 'loading="lazy"'} decoding="async" draggable="false">
          ${im.caption ? `<figcaption class="cap">${esc(im.caption)}</figcaption>` : ''}
        </figure>`,
        )
        .join('')}
    </div>
    ${
      multi
        ? `<button type="button" class="slider-btn prev right-3" aria-label="السابق">${icon('chevR')}</button>
           <button type="button" class="slider-btn next left-3" aria-label="التالي">${icon('chevL')}</button>
           <div class="slider-dots">${list.map((_, i) => `<button type="button" aria-label="صورة ${i + 1}" class="${i === 0 ? 'on' : ''}"></button>`).join('')}</div>
           <div class="slider-progress"></div>`
        : ''
    }
  </div>`;
}

const sliders = new Set();
const visibility = new IntersectionObserver(
  (entries) => entries.forEach((e) => e.target._slider?.setVisible(e.isIntersecting)),
  { threshold: 0.35 },
);

function stopAllSliders() {
  sliders.forEach((s) => s.destroy());
  sliders.clear();
}

document.addEventListener('visibilitychange', () => sliders.forEach((s) => s.schedule()));

export function mountSliders(root = document, interval = 4800) {
  root.querySelectorAll('.slider[data-gallery]').forEach((el) => {
    if (el._slider) return;
    const track = el.querySelector('.slider-track');
    const slides = [...el.querySelectorAll('.slide')];
    const dots = [...el.querySelectorAll('.slider-dots button')];
    const progress = el.querySelector('.slider-progress');
    const n = slides.length;
    let index = 0;
    let timer = null;
    let visible = false;
    let hovered = false;
    let drag = null;
    let moved = false;

    const go = (i) => {
      index = (i + n) % n;
      track.style.transform = `translateX(${index * 100}%)`;
      slides.forEach((s, k) => s.classList.toggle('is-active', k === index));
      dots.forEach((d, k) => d.classList.toggle('on', k === index));
      schedule();
    };

    const schedule = () => {
      clearTimeout(timer);
      if (progress) {
        progress.style.transition = 'none';
        progress.style.width = '0';
      }
      if (n < 2 || reduceMotion || !visible || hovered || document.hidden) return;
      if (progress) {
        void progress.offsetWidth;
        progress.style.transition = `width ${interval}ms linear`;
        progress.style.width = '100%';
      }
      timer = setTimeout(() => go(index + 1), interval);
    };

    const api = {
      setVisible(v) {
        visible = v;
        schedule();
      },
      schedule,
      destroy() {
        clearTimeout(timer);
        visibility.unobserve(el);
      },
    };
    el._slider = api;
    sliders.add(api);
    visibility.observe(el);

    if (n > 1) {
      el.querySelector('.prev').addEventListener('click', (e) => {
        e.stopPropagation();
        go(index - 1);
      });
      el.querySelector('.next').addEventListener('click', (e) => {
        e.stopPropagation();
        go(index + 1);
      });
      dots.forEach((d, k) =>
        d.addEventListener('click', (e) => {
          e.stopPropagation();
          go(k);
        }),
      );
      el.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowLeft') go(index + 1);
        if (e.key === 'ArrowRight') go(index - 1);
      });
      el.addEventListener('pointerenter', (e) => {
        if (e.pointerType === 'mouse') {
          hovered = true;
          schedule();
        }
      });
      el.addEventListener('pointerleave', () => {
        hovered = false;
        schedule();
      });

      // swipe (RTL: dragging to the right reveals the next slide)
      el.addEventListener('pointerdown', (e) => {
        if (e.button !== 0 || e.target.closest('button')) return;
        drag = { x: e.clientX, y: e.clientY, w: el.clientWidth, id: e.pointerId, active: false };
        moved = false;
      });
      el.addEventListener('pointermove', (e) => {
        if (!drag || e.pointerId !== drag.id) return;
        const dx = e.clientX - drag.x;
        const dy = e.clientY - drag.y;
        if (!drag.active) {
          if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy)) return;
          drag.active = true;
          el.setPointerCapture(e.pointerId);
          track.classList.add('dragging');
          clearTimeout(timer);
        }
        moved = true;
        track.style.transform = `translateX(calc(${index * 100}% + ${dx}px))`;
      });
      const end = (e) => {
        if (!drag) return;
        const dx = e.clientX - drag.x;
        const wasActive = drag.active;
        drag = null;
        track.classList.remove('dragging');
        if (!wasActive) return;
        const threshold = Math.min(80, el.clientWidth * 0.18);
        if (dx > threshold) go(index + 1);
        else if (dx < -threshold) go(index - 1);
        else go(index);
      };
      el.addEventListener('pointerup', end);
      el.addEventListener('pointercancel', end);
    }

    el.addEventListener('click', (e) => {
      if (moved) {
        moved = false;
        return;
      }
      if (e.target.closest('button')) return;
      const slide = e.target.closest('.slide');
      if (slide) openLightbox(el.dataset.gallery, Number(slide.dataset.index));
    });
  });
}

/* ============================================================= lightbox */

let lb = null;

function buildLightbox() {
  const el = document.createElement('div');
  el.className = 'lightbox';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.innerHTML = `
    <div class="absolute top-0 inset-x-0 z-10 flex items-center justify-between p-4">
      <span class="lb-count text-sm text-cream/70 font-semibold tabular-nums"></span>
      <button type="button" class="lb-close btn-ghost !p-2.5 !rounded-full" aria-label="إغلاق">${icon('x')}</button>
    </div>
    <div class="stage"></div>
    <button type="button" class="lb-prev slider-btn !opacity-100 right-3 md:right-6 !w-12 !h-12" aria-label="السابق">${icon('chevR', 'w-6 h-6')}</button>
    <button type="button" class="lb-next slider-btn !opacity-100 left-3 md:left-6 !w-12 !h-12" aria-label="التالي">${icon('chevL', 'w-6 h-6')}</button>
    <div class="lb-info px-5 pb-6 pt-2 max-w-3xl mx-auto w-full text-center"></div>`;
  document.body.appendChild(el);

  const state = { list: [], index: 0, x: null };
  const stage = el.querySelector('.stage');
  const info = el.querySelector('.lb-info');
  const count = el.querySelector('.lb-count');
  const prev = el.querySelector('.lb-prev');
  const next = el.querySelector('.lb-next');

  const show = () => {
    const item = state.list[state.index];
    if (!item) return;
    const multi = state.list.length > 1;
    prev.hidden = next.hidden = !multi;
    count.textContent = multi ? `${state.index + 1} / ${state.list.length}` : '';
    if (item.embed) {
      const e = item.embed;
      const cls = e.vertical ? '' : 'wide';
      stage.innerHTML =
        e.type === 'video'
          ? `<video class="${cls}" src="${esc(e.src)}" controls autoplay playsinline></video>`
          : `<iframe class="${cls}" src="${esc(e.src)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen loading="lazy" title="${esc(item.title)}"></iframe>`;
    } else {
      stage.innerHTML = `<img src="${esc(img(item.src, 1800))}" alt="${esc(item.caption || item.title)}" draggable="false">`;
    }
    info.innerHTML = `
      ${item.title ? `<h3 class="font-display font-extrabold text-xl text-gold-200">${esc(item.title)}</h3>` : ''}
      ${item.date ? `<p class="text-xs text-cream/50 mt-1 inline-flex items-center gap-1">${icon('cal', 'w-3.5 h-3.5')} ${formatDate(item.date)}</p>` : ''}
      ${item.caption ? `<p class="mt-2 text-cream/90">${esc(item.caption)}</p>` : ''}
      ${item.text ? `<p class="mt-2 text-sm text-cream/60 leading-7 line-clamp-3">${esc(item.text)}</p>` : ''}`;
  };

  const go = (d) => {
    state.index = (state.index + d + state.list.length) % state.list.length;
    show();
  };

  const close = () => {
    el.classList.remove('open');
    document.documentElement.style.overflow = '';
    setTimeout(() => {
      el.hidden = true;
      stage.innerHTML = '';
    }, 300);
    state.lastFocus?.focus?.();
  };

  prev.addEventListener('click', () => go(-1));
  next.addEventListener('click', () => go(1));
  el.querySelector('.lb-close').addEventListener('click', close);
  stage.addEventListener('click', (e) => {
    if (e.target === stage) close();
  });
  document.addEventListener('keydown', (e) => {
    if (el.hidden) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') go(1);
    if (e.key === 'ArrowRight') go(-1);
  });
  stage.addEventListener('pointerdown', (e) => (state.x = e.clientX));
  stage.addEventListener('pointerup', (e) => {
    if (state.x === null || state.list.length < 2) return;
    const dx = e.clientX - state.x;
    state.x = null;
    if (Math.abs(dx) > 50) go(dx > 0 ? 1 : -1);
  });

  return {
    open(list, index) {
      state.list = list;
      state.index = index || 0;
      state.lastFocus = document.activeElement;
      el.hidden = false;
      document.documentElement.style.overflow = 'hidden';
      show();
      requestAnimationFrame(() => el.classList.add('open'));
      el.querySelector('.lb-close').focus();
    },
  };
}

export function openLightbox(galleryId, index = 0) {
  const list = galleries.get(galleryId);
  if (!list) return;
  lb ||= buildLightbox();
  lb.open(list, index);
}

export function openMedia(items, index = 0) {
  lb ||= buildLightbox();
  lb.open(items, index);
}

/* ================================================================= tilt */

export function attachTilt(stage, card, { max = 16 } = {}) {
  if (!stage || !card || stage._tilt) return;
  stage._tilt = true;
  let target = { x: 0, y: 0 };
  let current = { x: 0, y: 0 };
  let active = false;
  let running = true;
  let t0 = performance.now();

  const onMove = (e) => {
    const r = stage.getBoundingClientRect();
    target.x = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
    target.y = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
    active = true;
  };
  const onLeave = () => (active = false);

  // Listen on the whole hero for a wider, more natural interaction area.
  const area = stage.closest('section') || stage;
  area.addEventListener('pointermove', onMove);
  area.addEventListener('pointerdown', onMove);
  area.addEventListener('pointerleave', onLeave);
  area.addEventListener('pointerup', (e) => e.pointerType !== 'mouse' && setTimeout(onLeave, 900));

  new IntersectionObserver(([e]) => {
    running = e.isIntersecting;
    if (running) requestAnimationFrame(loop);
  }).observe(stage);

  function loop(now) {
    if (!running) return;
    if (!active) {
      const t = (now - t0) / 1000;
      target.x = reduceMotion ? 0 : Math.sin(t * 0.6) * 0.35;
      target.y = reduceMotion ? 0 : Math.cos(t * 0.45) * 0.25;
    }
    current.x += (target.x - current.x) * 0.08;
    current.y += (target.y - current.y) * 0.08;
    card.style.transform = `rotateY(${current.x * max}deg) rotateX(${-current.y * max}deg)`;
    card.style.setProperty('--gx', `${50 + current.x * 30}%`);
    card.style.setProperty('--gy', `${50 + current.y * 30}%`);
    card.style.setProperty('--px', current.x.toFixed(3));
    card.style.setProperty('--py', current.y.toFixed(3));
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}

/** Small hover tilt for cards (desktop pointers only). */
export function attachCardTilt(root = document) {
  if (reduceMotion || !window.matchMedia('(hover: hover)').matches) return;
  root.querySelectorAll('[data-tilt]').forEach((el) => {
    if (el._tilt) return;
    el._tilt = true;
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      el.style.transform = `perspective(900px) rotateY(${x * 8}deg) rotateX(${-y * 8}deg) translateY(-4px)`;
      el.style.setProperty('--mx', `${(x + 0.5) * 100}%`);
      el.style.setProperty('--my', `${(y + 0.5) * 100}%`);
    });
    el.addEventListener('pointerleave', () => (el.style.transform = ''));
  });
}

/* =============================================================== typing */

let typingRun = 0;
export function typeLoop(el, phrases) {
  const run = ++typingRun;
  const list = (phrases || []).filter(Boolean);
  if (!el || !list.length) return;
  if (reduceMotion) {
    el.textContent = list[0];
    return;
  }
  let p = 0;
  let i = 0;
  let deleting = false;
  const tick = () => {
    if (run !== typingRun) return;
    const word = [...list[p]];
    i += deleting ? -1 : 1;
    el.textContent = word.slice(0, i).join('');
    let delay = deleting ? 35 : 75;
    if (!deleting && i >= word.length) {
      deleting = true;
      delay = 2200;
    } else if (deleting && i <= 0) {
      deleting = false;
      p = (p + 1) % list.length;
      delay = 450;
    }
    setTimeout(tick, delay);
  };
  tick();
}

/* =============================================================== reveal */

const revealer = new IntersectionObserver(
  (entries) =>
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add('in');
        revealer.unobserve(e.target);
      }
    }),
  { threshold: 0.12, rootMargin: '0px 0px -40px 0px' },
);

export function mountReveal(root = document) {
  root.querySelectorAll('.reveal:not(.in)').forEach((el) => revealer.observe(el));
}
