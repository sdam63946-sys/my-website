// Public site: loads the content from /api/data and renders every section.
import { state, esc, nl2br, img, icon, brandIcon, formatDate, safeHref, normUrl, tiktokUrl, facebookUrl, whatsappUrl, videoEmbed, toast, api } from './util.js';
import { DEFAULT_SITE } from './defaults.js';
import { renderEmblem, startHeroSlides, renderStore } from './ahmad.js';
import { resetGalleries, sliderHTML, mountSliders, mountReveal, attachTilt, attachCardTilt, typeLoop, openMedia } from './ui.js';

const CACHE_KEY = 'ahmad-site-cache-v1';

// Anything saved under the previous name is removed, and legacy text is rewritten, so the old name can never flash.
const LEGACY_CACHE_KEY = 's' + 'haheen-site-cache-v1';
const legacyClean = (site) =>
  site
    ? JSON.parse(
        JSON.stringify(site)
          .replaceAll('\u0634\u0627\u0647\u064a\u0646', '\u0623\u062d\u0645\u062f')
          .replaceAll('S' + 'haheen', 'Ahmad')
          .replaceAll('s' + 'haheen-emblem', 'ahmad-emblem'),
      )
    : site;
const $ = (sel, root = document) => root.querySelector(sel);
/** Interface text from the dashboard, falling back to the built-in default. */
const tx = (site, key) => site.texts?.[key] || DEFAULT_SITE.texts[key];

/* ================================================================ helpers */

function sectionMeta(site, key) {
  return site.sections?.[key] || {};
}

function header(site, key, num) {
  const m = sectionMeta(site, key);
  return `
  <div class="reveal flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-12 sm:mb-16">
    <div class="relative">
      <span class="absolute -top-10 sm:-top-14 -right-1 font-display font-black text-[5.5rem] sm:text-[8rem] leading-none text-white/[.03] select-none pointer-events-none" aria-hidden="true">${String(num).padStart(2, '0')}</span>
      <span class="section-kicker">${esc(m.kicker)}</span>
      <h2 class="section-title mt-3 text-4xl sm:text-5xl md:text-6xl text-cream">${esc(m.title)}</h2>
      ${m.intro ? `<p class="mt-4 max-w-xl text-cream/55 leading-8">${esc(m.intro)}</p>` : ''}
    </div>
  </div>`;
}

const wrap = (inner) => `<div class="mx-auto max-w-7xl px-4 sm:px-6">${inner}</div>`;

const emptyState = (text) => `
  <div class="reveal glass gold-border rounded-3xl p-10 text-center text-cream/50">
    <div class="mx-auto mb-4 w-14 h-14 rounded-2xl grid place-items-center bg-gold-400/10 text-gold-300">${icon('feather', 'w-7 h-7')}</div>
    ${esc(text)}
  </div>`;

const dateChip = (d, extra = '') =>
  d || extra
    ? `<span class="inline-flex items-center gap-1.5 rounded-full bg-gold-400/10 border border-gold-400/20 px-3 py-1 text-xs text-gold-200">
        ${icon('cal', 'w-3.5 h-3.5')} ${d ? formatDate(d) : ''}${d && extra ? ' · ' : ''}${esc(extra)}</span>`
    : '';

function socialList(site) {
  const s = site.social || {};
  const email = String(site.contact?.email || '').trim();
  return [
    { key: 'tiktok', label: 'تيك توك', href: tiktokUrl(s.tiktok), bg: 'linear-gradient(145deg,#17171c,#0c0c10)', glow: '#FF4058' },
    { key: 'facebook', label: 'فيسبوك', href: facebookUrl(s.facebook), bg: 'linear-gradient(145deg,#2d8bff,#1460d8)', glow: '#1877F2' },
    { key: 'whatsapp', label: 'واتساب', href: whatsappUrl(s.whatsapp, s.whatsappMessage), bg: 'linear-gradient(145deg,#3ee07a,#14a84a)', glow: '#25D366' },
    { key: 'website', label: 'الموقع الإلكتروني', href: normUrl(s.website), bg: 'linear-gradient(145deg,#4cc9f0,#4361ee 55%,#7209b7)', glow: '#4cc9f0' },
    {
      key: 'mail',
      label: 'البريد الإلكتروني',
      href: email ? `mailto:${email}` : '#',
      empty: !email,
      always: true,
      bg: 'linear-gradient(145deg,#ffb347,#ff4d6d 55%,#8a4dff)',
      glow: '#ff4d6d',
    },
  ].filter((x) => x.always || safeHref(x.href));
}

const socialPill = (x, size = '', iconCls) => `
  <a class="social-pill social-pill--${x.key} ${size}" href="${esc(x.href)}" ${/^https?:/i.test(x.href) ? 'target="_blank" rel="noopener"' : ''} ${x.empty ? 'data-empty="سيتم إضافة البريد الإلكتروني قريباً"' : ''} aria-label="${x.label}" title="${x.label}"
     style="background:${x.bg};--glow:${x.glow};box-shadow:0 10px 26px -10px ${x.glow}99, inset 0 1px 0 rgb(255 255 255 / .25)">
    <span class="ring-pulse" aria-hidden="true"></span>${brandIcon(x.key, iconCls)}
  </a>`;

/* ================================================================== hero */

function renderHero(site) {
  const p = site.profile;
  document.title = `${p.name} | الموقع الشخصي`;
  $('#hero-name').textContent = p.name;
  const en = $('#brand-name-en');
  en.textContent = p.nameEn || '';
  en.hidden = !p.nameEn;
  $('#hero-role').textContent = p.role || '';
  $('#hero-role').hidden = !p.role;
  $('#hero-welcome').textContent = p.welcome || '';
  $('#brand-name').textContent = p.name;
  $('#footer-name').textContent = p.name;

  renderEmblem($('#emblem-slot'), p);

  const logo = img(p.logo, 128) || '/img/logo.jpg';
  const mark = $('#brand-inner');
  if (mark.getAttribute('src') !== logo) mark.src = logo;

  startHeroSlides($('#hero-bg'), [p.heroImage, p.heroImage2, p.heroImage3].filter(Boolean).map((u) => img(u, 1600)));

  const socials = socialList(site);

  // Floating round buttons on the side of the screen (real links, open in a new tab).
  const floating = $('#floating-social');
  floating.innerHTML = socials.map((x) => socialPill(x, '', '')).join('');
  floating.hidden = !socials.length;

  // Interface texts
  $('#hero-badge').textContent = tx(site, 'badge');
  $('#scroll-hint').textContent = tx(site, 'scrollHint');
  $('#copyright-text').textContent = tx(site, 'copyright');

  typeLoop($('#hero-typing'), p.typing);
  attachTilt($('#tilt-stage'), $('#tilt-card'), { max: 14 });
  renderStore($('#store-zone'), site);
}

/* ================================================================= about */

function renderAbout(site, n, key = 'about') {
  const a = site.about;
  const paragraphs = String(a.bio || '')
    .split(/\n{2,}/)
    .filter(Boolean)
    .map((t, i) => `<p class="${i === 0 ? 'text-lg sm:text-xl text-cream/90' : 'text-cream/65'} leading-9">${nl2br(t)}</p>`)
    .join('');
  const milestones = (a.milestones || []).filter((m) => m.title || m.text);
  return wrap(`
    ${header(site, key, n)}
    <div class="grid lg:grid-cols-12 gap-10 lg:gap-14 items-start">
      <div class="lg:col-span-7 space-y-6 reveal">
        ${paragraphs}
        ${
          a.vision
            ? `<blockquote class="relative glass gold-border rounded-3xl p-7 sm:p-8 mt-8">
                <span class="absolute -top-6 right-6 font-display text-7xl leading-none text-gold-400/70">”</span>
                <p class="text-xs font-bold text-azure-300 mb-2">${esc(tx(site, 'visionLabel'))}</p>
                <p class="font-display font-bold text-xl sm:text-2xl leading-[1.8] text-gold-200">${esc(a.vision)}</p>
              </blockquote>`
            : ''
        }
      </div>
      <div class="lg:col-span-5 reveal" style="transition-delay:.12s">
        <div class="relative">
          <div class="absolute -inset-3 rounded-[2rem] border border-gold-400/20 rotate-[-3deg]"></div>
          <div class="absolute -inset-3 rounded-[2rem] border border-azure-400/15 rotate-[2deg]"></div>
          ${sliderHTML(a.images, { ratio: 'aspect-[4/5]', meta: { title: sectionMeta(site, key).title }, rounded: 'glass !rounded-[1.75rem]' })}
        </div>
      </div>
    </div>
    ${
      milestones.length
        ? `<div class="mt-20">
            <h3 class="reveal font-display font-extrabold text-2xl text-cream mb-8 flex items-center gap-3">${icon('star', 'w-5 h-5 text-gold-300')} ${esc(tx(site, 'milestonesTitle'))}</h3>
            <ol class="relative grid gap-6 md:grid-cols-2 xl:grid-cols-4">
              <span class="hidden xl:block absolute top-[7px] inset-x-6 h-px bg-gradient-to-l from-gold-400/60 via-azure-400/30 to-transparent"></span>
              ${milestones
                .map(
                  (m, i) => `
                <li class="reveal relative xl:pt-8" style="transition-delay:${i * 0.08}s">
                  <span class="timeline-dot hidden xl:block absolute top-0 right-6"></span>
                  <div class="glass card-hover rounded-2xl p-6 h-full">
                    <span class="text-xs font-bold text-azure-300">${esc(m.year)}</span>
                    <h4 class="mt-1 font-display font-extrabold text-lg text-gold-200">${esc(m.title)}</h4>
                    <p class="mt-2 text-sm text-cream/60 leading-7">${esc(m.text)}</p>
                  </div>
                </li>`,
                )
                .join('')}
            </ol>
          </div>`
        : ''
    }
  `);
}

/* =============================================================== diaries */

function renderDiaries(site, n, key) {
  const list = site[key] || [];
  const body = list.length
    ? `<div class="relative space-y-10 sm:space-y-14">
        <span class="hidden md:block absolute top-0 bottom-0 right-1/2 w-px bg-gradient-to-b from-gold-400/40 via-white/10 to-transparent"></span>
        ${list
          .map((d, i) => {
            const flip = i % 2 === 1;
            return `
          <article class="reveal relative grid md:grid-cols-2 gap-6 md:gap-14 items-center">
            <span class="timeline-dot hidden md:block absolute top-1/2 right-1/2 translate-x-1/2 -translate-y-1/2"></span>
            <div class="${flip ? 'md:order-2' : ''}">
              ${sliderHTML(d.images, { ratio: 'ar-tall', meta: d, rounded: 'glass' })}
            </div>
            <div class="${flip ? 'md:order-1 md:text-start' : ''} glass rounded-3xl p-6 sm:p-8 card-hover">
              ${dateChip(d.date)}
              <h3 class="mt-4 font-display font-extrabold text-2xl sm:text-3xl text-cream">${esc(d.title)}</h3>
              <p class="mt-3 text-cream/65 leading-8">${nl2br(d.text)}</p>
            </div>
          </article>`;
          })
          .join('')}
      </div>`
    : emptyState('لم تُضف يوميات بعد.');
  return wrap(header(site, key, n) + body);
}

/* ============================================================== memories */

function renderMemories(site, n, key) {
  const list = site[key] || [];
  const body = list.length
    ? `<div class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        ${list
          .map((m, i) => {
            const big = i === 0 && list.length > 2;
            return `
          <article class="reveal group glass card-hover rounded-[1.75rem] p-3 ${big ? 'lg:col-span-2 lg:row-span-2' : ''}" style="transition-delay:${(i % 3) * 0.08}s">
            ${sliderHTML(m.images, { ratio: big ? 'aspect-[4/5] lg:aspect-auto lg:h-[34rem]' : 'aspect-[4/5]', meta: m, sizes: big ? 1200 : 800 })}
            <div class="px-3 pt-5 pb-3">
              ${dateChip(m.date, m.place)}
              <h3 class="mt-3 font-display font-extrabold ${big ? 'text-3xl' : 'text-xl'} text-cream group-hover:text-gold-200 transition">${esc(m.title)}</h3>
              ${m.text ? `<p class="mt-2 text-sm text-cream/60 leading-7">${nl2br(m.text)}</p>` : ''}
            </div>
          </article>`;
          })
          .join('')}
      </div>`
    : emptyState('لا توجد ذكريات بعد.');
  return wrap(header(site, key, n) + body);
}

/* =============================================================== hobbies */

function renderHobbies(site, n, key) {
  const list = site[key] || [];
  const body = list.length
    ? `<div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        ${list
          .map(
            (h, i) => `
          <article data-tilt class="reveal relative overflow-hidden glass rounded-[1.75rem] p-3 transition-transform duration-300 group"
                   style="transition-delay:${(i % 4) * 0.07}s;background-image:radial-gradient(22rem circle at var(--mx,50%) var(--my,0%),rgb(217 178 111 / .14),transparent 45%)">
            ${
              h.images?.length
                ? sliderHTML(h.images, { ratio: 'ar-tall', meta: h, sizes: 700 })
                : `<div class="aspect-[4/3] rounded-[1.25rem] grid place-items-center bg-gradient-to-br from-gold-400/10 via-transparent to-azure-400/10 border border-white/5">
                     <span class="text-gold-300/80 group-hover:scale-110 transition duration-500">${icon(h.icon, 'w-16 h-16')}</span></div>`
            }
            <div class="px-3 pt-5 pb-3">
              <div class="flex items-center gap-3">
                <span class="w-11 h-11 shrink-0 rounded-2xl grid place-items-center text-gold-200 bg-gradient-to-br from-gold-400/25 to-gold-600/10 border border-gold-400/30 shadow-[0_0_24px_-6px_rgb(217_178_111/.6)]">${icon(h.icon, 'w-5 h-5')}</span>
                <h3 class="font-display font-extrabold text-lg text-cream">${esc(h.title)}</h3>
              </div>
              ${h.text ? `<p class="mt-3 text-sm text-cream/60 leading-7">${nl2br(h.text)}</p>` : ''}
            </div>
          </article>`,
          )
          .join('')}
      </div>`
    : emptyState('لم تُضف هوايات بعد.');
  return wrap(header(site, key, n) + body);
}

/* ================================================================= works */

function renderWorks(site, n, key) {
  const list = site[key] || [];
  const body = list.length
    ? `<div class="space-y-8 sm:space-y-12">
        ${list
          .map((w, i) => {
            const flip = i % 2 === 1;
            const href = safeHref(w.link);
            return `
          <article class="reveal glass gold-border rounded-[2rem] p-3 sm:p-4 grid md:grid-cols-12 gap-6 items-center">
            <div class="md:col-span-5 ${flip ? 'md:order-2' : ''}">
              ${sliderHTML(w.images, { ratio: 'ar-tall', meta: w })}
            </div>
            <div class="md:col-span-7 p-3 sm:p-6 ${flip ? 'md:order-1' : ''}">
              <div class="flex flex-wrap items-center gap-2 text-xs">
                <span class="font-display font-black text-3xl text-gold-400/30 me-2">${String(i + 1).padStart(2, '0')}</span>
                ${w.period ? `<span class="rounded-full bg-azure-400/10 border border-azure-400/25 text-azure-300 px-3 py-1">${esc(w.period)}</span>` : ''}
                ${w.role ? `<span class="rounded-full bg-white/5 border border-white/10 text-cream/70 px-3 py-1">${esc(w.role)}</span>` : ''}
              </div>
              <h3 class="mt-4 font-display font-extrabold text-2xl sm:text-3xl text-cream">${esc(w.title)}</h3>
              <p class="mt-3 text-cream/65 leading-8">${nl2br(w.text)}</p>
              ${href ? `<a href="${esc(href)}" target="_blank" rel="noopener" class="mt-6 btn-ghost text-sm">${icon('external', 'w-4 h-4')} عرض المشروع</a>` : ''}
            </div>
          </article>`;
          })
          .join('')}
      </div>`
    : emptyState('لم تُضف أعمال بعد.');
  return wrap(header(site, key, n) + body);
}

/* ================================================================ videos */

function renderVideos(site, n, key) {
  const list = site[key] || [];
  const body = list.length
    ? `<div class="-mx-4 sm:-mx-6 px-4 sm:px-6 flex gap-5 overflow-x-auto snap-x snap-mandatory pb-6 [scrollbar-width:thin]">
        ${list
          .map(
            (v, i) => `
          <button type="button" data-video="${key}:${i}" class="reveal snap-start shrink-0 w-[68vw] sm:w-[17rem] text-start group" style="transition-delay:${Math.min(i, 4) * 0.07}s">
            <div class="relative aspect-[9/16] rounded-[1.75rem] overflow-hidden glass gold-border">
              ${
                v.cover
                  ? `<img src="${esc(img(v.cover, 600))}" alt="${esc(v.title)}" loading="lazy" class="absolute inset-0 w-full h-full object-cover transition duration-700 group-hover:scale-105">`
                  : `<div class="absolute inset-0 bg-gradient-to-br from-ink-700 to-ink-900"></div>`
              }
              <div class="absolute inset-0 bg-gradient-to-t from-ink-950/95 via-ink-950/10 to-transparent"></div>
              <span class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-16 h-16 rounded-full grid place-items-center bg-white/15 backdrop-blur-md border border-white/30 text-white group-hover:bg-gold-400 group-hover:text-ink-900 group-hover:scale-110 transition duration-300">
                ${icon('play', 'w-6 h-6 -translate-x-[2px]')}
              </span>
              <div class="absolute bottom-0 inset-x-0 p-5">
                <span class="block font-display font-extrabold text-lg text-white leading-snug">${esc(v.title)}</span>
                ${v.text ? `<span class="mt-1 block text-xs text-white/60 line-clamp-2">${esc(v.text)}</span>` : ''}
              </div>
            </div>
          </button>`,
          )
          .join('')}
      </div>`
    : emptyState('لا توجد مقاطع فيديو بعد.');
  return wrap(header(site, key, n) + body);
}

function bindVideos(site) {
  document.querySelectorAll('[data-video]').forEach((btn) =>
    btn.addEventListener('click', () => {
      const [k, i] = btn.dataset.video.split(':');
      const v = site[k]?.[Number(i)];
      if (!v) return;
      const embed = videoEmbed(v.url);
      if (!embed) {
        const t = tiktokUrl(site.social?.tiktok);
        if (t) window.open(t, '_blank', 'noopener');
        else toast('سيتم إضافة هذا المقطع قريباً');
        return;
      }
      if (embed.type === 'link') {
        const href = safeHref(embed.src);
        if (href) window.open(href, '_blank', 'noopener');
        return;
      }
      openMedia([{ embed, title: v.title, text: v.text }], 0);
    }),
  );
}

/* ================================================================== nav */

function renderNav(site) {
  const items = [['home', tx(site, 'homeLabel')]].concat(
    orderOf(site).filter((k) => !sectionMeta(site, k).hidden).map((k) => [k, sectionMeta(site, k).title || k]),
  );
  $('#nav').innerHTML = items.map(([k, l]) => `<a class="nav-link" href="#${k}" data-nav="${k}">${esc(l)}</a>`).join('');
  $('#mobile-nav').innerHTML = items
    .map(([k, l]) => `<a class="rounded-xl px-4 py-3 text-cream/80 hover:bg-white/5 hover:text-gold-200 transition" href="#${k}" data-nav="${k}">${esc(l)}</a>`)
    .join('');
}

let navObserver;
function trackActiveSection() {
  navObserver?.disconnect();
  navObserver = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        document.querySelectorAll('[data-nav]').forEach((a) => a.classList.toggle('active', a.dataset.nav === e.target.id));
      }),
    { rootMargin: '-45% 0px -50% 0px' },
  );
  document.querySelectorAll('main > section, #contact').forEach((s) => navObserver.observe(s));
}

/* ================================================================ render */

const TYPES = { about: renderAbout, diaries: renderDiaries, memories: renderMemories, hobbies: renderHobbies, works: renderWorks, videos: renderVideos };
const typeOf = (site, k) => site.sections?.[k]?.type || (TYPES[k] ? k : null);
/** Sections shown on the site, in the order chosen in the dashboard. */
function orderOf(site) {
  const list = Array.isArray(site.order) ? site.order : DEFAULT_SITE.order;
  return list.filter((k) => TYPES[typeOf(site, k)]);
}

function mountSections(site, builder) {
  const main = $('#main');
  [...main.children].forEach((c) => c.id !== 'home' && c.remove());
  let n = 0;
  for (const key of orderOf(site)) {
    const hidden = Boolean(sectionMeta(site, key).hidden);
    const el = document.createElement('section');
    el.id = key;
    el.className = 'relative py-20 sm:py-28';
    el.hidden = hidden;
    if (!hidden) el.innerHTML = builder(key, ++n);
    main.appendChild(el);
  }
}

export function render(site) {
  state.site = site;
  resetGalleries();
  renderHero(site);
  renderNav(site);
  mountSections(site, (key, n) => TYPES[typeOf(site, key)](site, n, key));
  bindVideos(site);
  mountSliders();
  mountReveal();
  attachCardTilt();
  trackActiveSection();
}

function renderSkeleton() {
  mountSections(DEFAULT_SITE, () =>
    wrap(`
      <div class="space-y-4 mb-12"><div class="skeleton h-4 w-28"></div><div class="skeleton h-12 w-72 max-w-full"></div><div class="skeleton h-4 w-96 max-w-full"></div></div>
      <div class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">${'<div class="skeleton aspect-[4/5]"></div>'.repeat(3)}</div>`),
  );
}

/* ================================================================== boot */

async function boot() {
  $('#year').textContent = new Date().getFullYear();
  let cached = null;
  try {
    localStorage.removeItem(LEGACY_CACHE_KEY);
    cached = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
    if (cached?.site) cached.site = legacyClean(cached.site);
  } catch {
    /* ignore */
  }
  if (cached?.site) {
    state.platform = cached.platform || 'static';
    render(cached.site);
  } else {
    renderSkeleton();
  }

  try {
    const data = await api('/api/data');
    data.site = legacyClean(data.site);
    const changed = !cached || cached.site?.updatedAt !== data.site.updatedAt || cached.platform !== data.platform;
    state.platform = data.platform;
    if (changed) render(data.site);
    saveCache(data.site);
  } catch (e) {
    console.warn('Using bundled content:', e.message);
    if (!cached) {
      render(DEFAULT_SITE);
    }
  }
}

export function saveCache(site) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ site, platform: state.platform }));
  } catch {
    /* storage full — not critical */
  }
}

/* ===================================================== top bar behaviour */

function initChrome() {
  const menuBtn = $('#menu-btn');
  const mobile = $('#mobile-nav');
  menuBtn.addEventListener('click', () => {
    const open = mobile.classList.toggle('hidden') === false;
    menuBtn.setAttribute('aria-expanded', String(open));
  });
  mobile.addEventListener('click', (e) => {
    if (e.target.closest('a')) {
      mobile.classList.add('hidden');
      menuBtn.setAttribute('aria-expanded', 'false');
    }
  });

  // Hidden dashboard: triple-click / triple-tap the small top-right logo.
  const brand = $('#brand');
  let taps = [];
  brand.addEventListener('click', () => {
    const now = performance.now();
    taps = taps.filter((t) => now - t < 800);
    taps.push(now);
    brand.classList.add('pulse');
    setTimeout(() => brand.classList.remove('pulse'), 180);
    if (taps.length >= 3) {
      taps = [];
      import('./admin.js').then((m) => m.openAdmin({ render, saveCache })).catch(() => toast('تعذر فتح اللوحة', 'error'));
    }
  });
  brand.addEventListener('dblclick', (e) => e.preventDefault());
}

initChrome();
boot();
