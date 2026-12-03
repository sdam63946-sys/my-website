// Hidden admin dashboard. Loaded on demand after a triple-click on the top-right logo.
import { state, esc, img, icon, toast, api, HOBBY_ICONS, formatDate } from './util.js';

const TOKEN_KEY = 'ahmad-admin-token';
let appCtx = null;
let root = null;
let draft = null;
let dirty = false;
let tab = 'profile';
let messages = null;
const openItems = new Set();

const token = () => sessionStorage.getItem(TOKEN_KEY);
const clone = (v) => JSON.parse(JSON.stringify(v));
const uid = () => Math.random().toString(36).slice(2, 10);
const today = () => new Date().toISOString().slice(0, 10);

/* ================================================================= entry */

export async function openAdmin(ctx) {
  appCtx = ctx;
  if (root) return;
  if (token()) {
    try {
      await api('/api/session', { token: token() });
      return openDashboard();
    } catch {
      sessionStorage.removeItem(TOKEN_KEY);
    }
  }
  showLogin();
}

/* ================================================================= login */

function showLogin(message = '', onSuccess = openDashboard) {
  const overlay = document.createElement('div');
  overlay.className = 'fixed inset-0 z-[95] grid place-items-center p-4 bg-ink-950/70 backdrop-blur-xl opacity-0 transition-opacity duration-300';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.innerHTML = `
    <form class="relative w-full max-w-sm glass-strong gold-border rounded-[2rem] p-8 text-center shadow-2xl" autocomplete="off">
      <button type="button" data-x class="absolute top-4 left-4 btn-ghost !p-2 !rounded-full" aria-label="إغلاق">${icon('x', 'w-4 h-4')}</button>
      <div class="mx-auto w-16 h-16 rounded-2xl grid place-items-center bg-gradient-to-br from-gold-300 to-gold-600 text-ink-900 shadow-[0_10px_40px_-10px_rgb(217_178_111/.8)]">${icon('lock', 'w-7 h-7')}</div>
      <h2 class="mt-5 font-display font-black text-2xl text-cream">لوحة التحكم</h2>
      <p class="mt-1 text-sm text-cream/55">أدخل الرقم السري للمتابعة</p>
      <div class="mt-6 relative">
        <input name="pin" type="password" inputmode="numeric" maxlength="64" required autofocus
          class="field text-center !text-2xl !py-4 font-bold tracking-[.6em] placeholder:tracking-normal placeholder:text-base" placeholder="• • • • • •" aria-label="الرقم السري">
      </div>
      <p data-msg class="mt-3 min-h-[1.25rem] text-sm text-red-300">${esc(message)}</p>
      <button class="btn-gold w-full mt-2" type="submit">${icon('check', 'w-4 h-4')} دخول</button>
      <p class="mt-4 text-[11px] text-cream/35">يتم التحقق من الرقم السري على الخادم بشكل آمن.</p>
    </form>`;
  document.body.appendChild(overlay);
  requestAnimationFrame(() => overlay.classList.remove('opacity-0'));
  const form = overlay.querySelector('form');
  const input = form.pin;
  const msg = form.querySelector('[data-msg]');
  setTimeout(() => input.focus(), 50);

  const close = () => {
    overlay.classList.add('opacity-0');
    setTimeout(() => overlay.remove(), 300);
    document.removeEventListener('keydown', onKey);
  };
  const onKey = (e) => e.key === 'Escape' && close();
  document.addEventListener('keydown', onKey);
  overlay.querySelector('[data-x]').addEventListener('click', close);
  overlay.addEventListener('click', (e) => e.target === overlay && close());

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = form.querySelector('button[type=submit]');
    btn.disabled = true;
    msg.textContent = '';
    try {
      const res = await api('/api/login', { method: 'POST', body: { password: input.value } });
      sessionStorage.setItem(TOKEN_KEY, res.token);
      close();
      onSuccess();
    } catch (err) {
      msg.textContent = err.message;
      form.classList.remove('shake');
      void form.offsetWidth;
      form.classList.add('shake');
      input.select();
    } finally {
      btn.disabled = false;
    }
  });
}

/* ============================================================= dashboard */

const TYPE_LABELS = {
  about: ['نبذة (نص + صور + محطات)', 'book'],
  diaries: ['منشورات / يوميات (مخطط زمني)', 'feather'],
  memories: ['ألبوم / ذكريات (شبكة صور)', 'heart'],
  hobbies: ['بطاقات بأيقونات (هوايات / خدمات)', 'star'],
  works: ['أعمال ومشاريع', 'briefcase'],
  videos: ['معرض فيديو', 'video'],
};
const typeOf = (key) => draft.sections?.[key]?.type || (COLLECTIONS[key] || key === 'about' ? key : 'diaries');

function getTabs() {
  const secs = (draft?.order || []).filter((k) => draft.sections?.[k]).map((k) => [k, draft.sections[k].title || 'قسم بلا اسم', TYPE_LABELS[typeOf(k)]?.[1] || 'layout']);
  return [
    ['profile', 'الهوية والواجهة', 'user'],
    ['social', 'التواصل والمتجر', 'share'],
    ['sections', 'إدارة الأقسام', 'layout'],
    ['texts', 'نصوص الواجهة', 'feather'],
    ...secs,
    ['messages', 'رسائل الزوار', 'inbox'],
    ['security', 'الأمان', 'shield'],
  ];
}

const COLLECTIONS = {
  diaries: {
    noun: 'منشور',
    blank: () => ({ id: uid(), title: 'منشور جديد', date: today(), text: '', images: [] }),
    fields: [['title', 'العنوان'], ['date', 'التاريخ', 'date'], ['text', 'النص / الخاطرة', 'textarea'], ['images', 'الصور', 'images']],
  },
  memories: {
    noun: 'ذكرى',
    blank: () => ({ id: uid(), title: 'ذكرى جديدة', date: today(), place: '', text: '', images: [] }),
    fields: [['title', 'العنوان'], ['date', 'التاريخ', 'date'], ['place', 'المكان / المناسبة'], ['text', 'القصة', 'textarea'], ['images', 'الصور', 'images']],
  },
  hobbies: {
    noun: 'هواية',
    blank: () => ({ id: uid(), title: 'هواية جديدة', icon: 'star', text: '', images: [] }),
    fields: [['title', 'اسم الهواية'], ['icon', 'الأيقونة', 'icon'], ['text', 'الوصف', 'textarea'], ['images', 'الصور', 'images']],
  },
  works: {
    noun: 'عمل / مشروع',
    blank: () => ({ id: uid(), title: 'مشروع جديد', role: '', period: '', text: '', link: '', images: [] }),
    fields: [['title', 'العنوان'], ['role', 'الدور / الجهة'], ['period', 'الفترة'], ['link', 'رابط (اختياري)', 'url'], ['text', 'الوصف والإنجازات', 'textarea'], ['images', 'الصور', 'images']],
  },
  videos: {
    noun: 'فيديو',
    blank: () => ({ id: uid(), title: 'مقطع جديد', url: '', cover: '', text: '' }),
    fields: [
      ['title', 'العنوان'],
      ['url', 'رابط الفيديو (تيك توك / يوتيوب / فيسبوك / MP4)', 'url'],
      ['cover', 'صورة الغلاف', 'image'],
      ['text', 'وصف قصير', 'textarea'],
    ],
  },
};

function openDashboard() {
  draft = clone(state.site);
  dirty = false;
  messages = null;
  root = document.createElement('div');
  root.className = 'fixed inset-0 z-[90] flex flex-col bg-ink-950/92 backdrop-blur-2xl opacity-0 transition-opacity duration-300';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-label', 'لوحة التحكم');
  root.innerHTML = `
    <header class="shrink-0 border-b border-white/5 glass-strong !border-x-0 !border-t-0">
      <div class="flex items-center gap-3 px-4 sm:px-6 h-16">
        <span class="w-10 h-10 rounded-xl grid place-items-center bg-gradient-to-br from-gold-300 to-gold-600 text-ink-900">${icon('layout', 'w-5 h-5')}</span>
        <div class="leading-tight">
          <p class="font-display font-black text-cream">لوحة التحكم</p>
          <p data-status class="text-[11px] text-cream/45">كل التغييرات محفوظة</p>
        </div>
        <div class="ms-auto flex items-center gap-2">
          <button type="button" data-action="close" class="btn-ghost text-sm !px-3">${icon('eye', 'w-4 h-4')}<span class="hidden sm:inline">عرض الموقع</span></button>
          <button type="button" data-action="save" class="btn-gold text-sm !py-2.5">${icon('save', 'w-4 h-4')} حفظ ونشر</button>
        </div>
      </div>
    </header>
    <div class="flex-1 min-h-0 flex flex-col lg:flex-row">
      <nav data-tabs class="shrink-0 lg:w-64 border-b lg:border-b-0 lg:border-l border-white/5 flex lg:flex-col gap-1 p-2 lg:p-3 overflow-x-auto lg:overflow-y-auto"></nav>
      <div data-content class="flex-1 min-h-0 overflow-y-auto"></div>
    </div>
    <input type="file" data-file accept="image/png,image/jpeg,image/webp,image/gif,image/avif" class="hidden">`;
  document.body.appendChild(root);
  document.documentElement.style.overflow = 'hidden';
  requestAnimationFrame(() => root.classList.remove('opacity-0'));

  root.addEventListener('input', onInput);
  root.addEventListener('change', onInput);
  root.addEventListener('click', onClick);
  root.addEventListener('submit', onSubmit);
  document.addEventListener('keydown', onKey);
  window.addEventListener('beforeunload', onBeforeUnload);
  renderTabs();
  renderTab();
}

function onKey(e) {
  if (e.key === 'Escape' && root && !document.querySelector('.lightbox:not([hidden])')) closeDashboard();
}
function onBeforeUnload(e) {
  if (dirty) {
    e.preventDefault();
    e.returnValue = '';
  }
}

function closeDashboard(force = false) {
  if (!root) return;
  if (dirty && !force && !confirm('لديك تغييرات غير محفوظة. هل تريد الخروج دون حفظ؟')) return;
  const el = root;
  root = null;
  el.classList.add('opacity-0');
  setTimeout(() => el.remove(), 300);
  document.documentElement.style.overflow = '';
  document.removeEventListener('keydown', onKey);
  window.removeEventListener('beforeunload', onBeforeUnload);
}

function setDirty(v = true) {
  dirty = v;
  const s = root?.querySelector('[data-status]');
  if (!s) return;
  s.textContent = v ? 'تغييرات غير محفوظة' : 'كل التغييرات محفوظة';
  s.className = v ? 'text-[11px] text-gold-300' : 'text-[11px] text-cream/45';
}

function renderTabs() {
  root.querySelector('[data-tabs]').innerHTML = getTabs().map(
    ([key, label, ic]) => `
    <button type="button" data-action="tab" data-tab="${key}"
      class="shrink-0 flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition whitespace-nowrap ${
        key === tab ? 'bg-gold-400/15 text-gold-200 border border-gold-400/25' : 'text-cream/60 hover:bg-white/5 hover:text-cream border border-transparent'
      }">
      ${icon(ic, 'w-[18px] h-[18px]')} ${label}
    </button>`,
  ).join('');
}

/* ============================================================== helpers */

function getPath(obj, path) {
  return path.split('.').reduce((o, k) => (o == null ? o : o[k]), obj);
}
function setPath(obj, path, value) {
  const keys = path.split('.');
  const last = keys.pop();
  const target = keys.reduce((o, k) => (o[k] ??= {}), obj);
  target[last] = value;
}

const card = (title, body, desc = '') => `
  <section class="glass rounded-3xl p-5 sm:p-7">
    <h3 class="font-display font-extrabold text-lg text-cream">${title}</h3>
    ${desc ? `<p class="text-sm text-cream/45 mt-1">${desc}</p>` : ''}
    <div class="mt-5 grid gap-5">${body}</div>
  </section>`;

function text(path, label, { type = 'text', placeholder = '', dir = '', hint = '' } = {}) {
  const v = getPath(draft, path) ?? '';
  return `<label class="block"><span class="label">${label}</span>
    <input class="field" type="${type}" data-bind="${path}" value="${esc(v)}" placeholder="${esc(placeholder)}" ${dir ? `dir="${dir}"` : ''}>
    ${hint ? `<span class="block text-xs text-cream/40 mt-1.5">${hint}</span>` : ''}</label>`;
}

function area(path, label, rows = 4, hint = '') {
  const v = getPath(draft, path) ?? '';
  return `<label class="block"><span class="label">${label}</span>
    <textarea class="field" rows="${rows}" data-bind="${path}">${esc(v)}</textarea>
    ${hint ? `<span class="block text-xs text-cream/40 mt-1.5">${hint}</span>` : ''}</label>`;
}

function lines(path, label, hint) {
  const v = (getPath(draft, path) || []).join('\n');
  return `<label class="block"><span class="label">${label}</span>
    <textarea class="field" rows="4" data-lines="${path}">${esc(v)}</textarea>
    <span class="block text-xs text-cream/40 mt-1.5">${hint}</span></label>`;
}

function toggle(path, label) {
  const v = Boolean(getPath(draft, path));
  return `<label class="inline-flex items-center gap-3 cursor-pointer select-none">
    <input type="checkbox" class="peer sr-only" data-bind="${path}" ${v ? 'checked' : ''}>
    <span class="relative w-11 h-6 rounded-full bg-white/10 border border-white/10 transition peer-checked:bg-gold-400/80 after:absolute after:top-0.5 after:right-0.5 after:w-[18px] after:h-[18px] after:rounded-full after:bg-cream after:transition peer-checked:after:-translate-x-5"></span>
    <span class="text-sm text-cream/75">${label}</span></label>`;
}

function iconPicker(path, label) {
  const v = getPath(draft, path) || 'star';
  return `<div><span class="label">${label}</span><div class="flex flex-wrap gap-2">
    ${HOBBY_ICONS.map(
      (ic) => `<button type="button" data-action="pick-icon" data-path="${path}" data-icon="${ic}" aria-label="${ic}"
        class="w-11 h-11 rounded-xl grid place-items-center border transition ${ic === v ? 'bg-gold-400/20 border-gold-400/60 text-gold-200' : 'border-white/10 text-cream/55 hover:border-gold-400/40'}">${icon(ic, 'w-5 h-5')}</button>`,
    ).join('')}</div></div>`;
}

function imageSingle(path, label, hint = '') {
  const v = getPath(draft, path) || '';
  return `<div><span class="label">${label}</span>
    <div class="flex flex-col sm:flex-row gap-4 items-start">
      <div class="w-28 h-28 shrink-0 rounded-2xl overflow-hidden border border-white/10 grid place-items-center bg-[conic-gradient(#ffffff08_25%,transparent_0_50%,#ffffff08_0_75%,transparent_0)] bg-[length:16px_16px]">
        ${v ? `<img src="${esc(img(v, 300))}" alt="" class="w-full h-full object-contain">` : `<span class="text-cream/25">${icon('image', 'w-8 h-8')}</span>`}
      </div>
      <div class="flex-1 w-full space-y-2">
        <input class="field text-sm" dir="ltr" data-bind="${path}" data-rerender value="${esc(v.startsWith('data:') ? '' : v)}" placeholder="https://… أو /img/…">
        <div class="flex flex-wrap gap-2">
          <button type="button" class="btn-ghost text-sm" data-action="upload" data-path="${path}">${icon('upload', 'w-4 h-4')} رفع صورة</button>
          ${v ? `<button type="button" class="btn-ghost btn-danger text-sm" data-action="img-clear" data-path="${path}">${icon('trash', 'w-4 h-4')} إزالة</button>` : ''}
        </div>
        ${hint ? `<p class="text-xs text-cream/40">${hint}</p>` : ''}
      </div>
    </div></div>`;
}

function imageList(path, label) {
  const list = getPath(draft, path) || [];
  return `<div><div class="flex items-center justify-between gap-3 mb-2"><span class="label !mb-0">${label} <span class="text-cream/35">(${list.length})</span></span>
      <div class="flex gap-2">
        <button type="button" class="btn-ghost text-xs !px-3 !py-2" data-action="add-url" data-path="${path}">${icon('link', 'w-4 h-4')} رابط</button>
        <button type="button" class="btn-ghost text-xs !px-3 !py-2" data-action="upload" data-path="${path}" data-multi="1">${icon('upload', 'w-4 h-4')} رفع صور</button>
      </div></div>
    ${
      list.length
        ? `<div class="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
        ${list
          .map(
            (im, i) => `
          <div class="rounded-2xl overflow-hidden border border-white/10 bg-white/[.03]">
            <div class="relative aspect-square bg-[conic-gradient(#ffffff08_25%,transparent_0_50%,#ffffff08_0_75%,transparent_0)] bg-[length:16px_16px]">
              <img src="${esc(img(im.src, 360))}" alt="" class="absolute inset-0 w-full h-full object-contain" loading="lazy">
              <div class="absolute top-1.5 inset-x-1.5 flex justify-between">
                <span class="flex gap-1">
                  <button type="button" data-action="img-move" data-path="${path}" data-idx="${i}" data-dir="-1" class="w-7 h-7 rounded-lg grid place-items-center bg-ink-950/70 text-cream/80 hover:text-gold-200" aria-label="تقديم">${icon('chevR', 'w-4 h-4')}</button>
                  <button type="button" data-action="img-move" data-path="${path}" data-idx="${i}" data-dir="1" class="w-7 h-7 rounded-lg grid place-items-center bg-ink-950/70 text-cream/80 hover:text-gold-200" aria-label="تأخير">${icon('chevL', 'w-4 h-4')}</button>
                </span>
                <button type="button" data-action="img-del" data-path="${path}" data-idx="${i}" class="w-7 h-7 rounded-lg grid place-items-center bg-ink-950/70 text-red-300 hover:bg-red-500/30" aria-label="حذف">${icon('trash', 'w-4 h-4')}</button>
              </div>
            </div>
            <input class="w-full bg-transparent px-3 py-2 text-xs text-cream/80 placeholder:text-cream/30 outline-none border-t border-white/5 focus:bg-white/5" data-bind="${path}.${i}.caption" value="${esc(im.caption)}" placeholder="وصف الصورة…">
          </div>`,
          )
          .join('')}
        </div>`
        : `<button type="button" data-action="upload" data-path="${path}" data-multi="1" class="w-full rounded-2xl border border-dashed border-white/15 py-8 text-sm text-cream/45 hover:border-gold-400/50 hover:text-gold-200 transition flex flex-col items-center gap-2">${icon('upload', 'w-6 h-6')} اضغط لرفع الصور (PNG شفافة، JPG، WebP)</button>`
    }</div>`;
}

const page = (title, desc, body) => `
  <div class="max-w-5xl mx-auto p-4 sm:p-8 space-y-6">
    <div><h2 class="font-display font-black text-2xl sm:text-3xl text-cream">${title}</h2>${desc ? `<p class="text-cream/50 mt-1 text-sm">${desc}</p>` : ''}</div>
    ${body}
  </div>`;

/* ================================================================= tabs */

function tabProfile() {
  return page(
    'الهوية والواجهة الرئيسية',
    'الاسم، النبذة الترحيبية، الصورة الشخصية والشعار.',
    card(
      'البيانات الأساسية',
      `${text('profile.name', 'الاسم (بالعربي) — يظهر في الشريط العلوي بجانب الشعار')}
       ${text('profile.nameEn', 'الاسم بالإنجليزي (صغير تحت الاسم في الشريط العلوي)', { dir: 'ltr', hint: 'اتركه فارغاً لإخفائه.' })}
       ${text('profile.role', 'الجملة تحت الصقر (عدّلها أو امسحها لإخفائها)')}
       ${area('profile.welcome', 'النبذة الترحيبية', 3)}
       ${lines('profile.typing', 'العبارات المتحركة (Typing)', 'اكتب كل عبارة في سطر مستقل.')}`,
    ) +
      card(
        'الصور',
        `${imageSingle('profile.avatar', 'الصقر العائم في الواجهة', 'اتركه كما هو لإبقاء الصقر المتحرك، أو ارفع صورة أخرى لاستبداله بصورة ثابتة.')}
         ${imageSingle('profile.logo', 'صورة الشعار (أعلى الموقع — ثلاث نقرات عليها تفتح اللوحة)', 'اتركه فارغاً لاستخدام شعار الصقر الافتراضي.')}
         ${imageSingle('profile.heroImage', 'خلفية الواجهة (1)', 'الخلفيات الثلاث تتبدّل تلقائياً وتندمج بشفافية مع الواجهة.')}
         ${imageSingle('profile.heroImage2', 'خلفية الواجهة (2)')}
         ${imageSingle('profile.heroImage3', 'خلفية الواجهة (3)')}`,
      ),
  );
}

function tabSocial() {
  return page(
    'التواصل الاجتماعي',
    'تظهر الحسابات في الأزرار العائمة جانب الشاشة. احذف أي حقل ليختفي زره.',
    card(
      'الحسابات',
      `${text('social.tiktok', 'اسم مستخدم تيك توك', { placeholder: 'username', dir: 'ltr', hint: 'اكتب اسم المستخدم بدون @.' })}
       ${text('social.facebook', 'رابط فيسبوك', { placeholder: 'https://www.facebook.com/…', dir: 'ltr' })}
       ${text('social.whatsapp', 'رقم واتساب (مع رمز الدولة)', { placeholder: '218910000000', dir: 'ltr', type: 'tel', hint: 'أرقام فقط مع رمز الدولة، بدون + أو أصفار في البداية. يفتح محادثة مباشرة.' })}
       ${area('social.whatsappMessage', 'رسالة واتساب الافتراضية', 2)}
       ${text('social.store', 'رابط المتجر', { placeholder: 'https://…', dir: 'ltr', hint: 'أي شخص يضغط على أيقونة المتجر في أسفل الموقع يُحوَّل مباشرة لهذا الرابط. اتركه فارغاً لعرض رسالة «سيتم إضافة رابط المتجر قريباً».' })}`,
    ) +
      card(
        'البريد والموقع (أيقونات تفاعلية)',
        `${text('contact.email', 'البريد الإلكتروني', { dir: 'ltr', type: 'email', hint: 'يظهر على أيقونة البريد الملوّنة بين الأزرار العائمة.' })}
         ${text('social.website', 'رابط الموقع الإلكتروني', { placeholder: 'https://…', dir: 'ltr', hint: 'اتركه فارغاً لإخفاء أيقونة الموقع. عند إضافته تظهر أيقونة قابلة للضغط.' })}`,
      ),
  );
}

function sectionMetaCard(key) {
  return card(
    'تفاصيل القسم',
    `<div class="grid sm:grid-cols-2 gap-5">${text(`sections.${key}.title`, 'اسم القسم (العنوان الرئيسي)')}${text(`sections.${key}.kicker`, 'العنوان الصغير فوق الاسم')}</div>
     ${text(`sections.${key}.intro`, 'نص تعريفي تحت العنوان')}
     <div class="flex flex-wrap items-center justify-between gap-4">${toggle(`sections.${key}.hidden`, 'إخفاء هذا القسم من الموقع')}
       <button type="button" class="btn-ghost btn-danger text-sm" data-action="sec-del" data-key="${key}">${icon('trash', 'w-4 h-4')} حذف القسم نهائياً</button></div>`,
  );
}

function tabSections() {
  const order = draft.order || [];
  const rows = order
    .filter((k) => draft.sections?.[k])
    .map((k, i) => {
      const m = draft.sections[k];
      return `<div class="rounded-2xl border border-white/10 p-4 flex flex-wrap items-center gap-3">
        <span class="w-10 h-10 shrink-0 rounded-xl grid place-items-center bg-gold-400/10 text-gold-300">${icon(TYPE_LABELS[typeOf(k)]?.[1] || 'layout', 'w-5 h-5')}</span>
        <div class="flex-1 min-w-[10rem]"><input class="field !py-2.5 font-bold" data-bind="sections.${k}.title" value="${esc(m.title)}" aria-label="اسم القسم">
          <span class="block text-xs text-cream/40 mt-1">${esc(TYPE_LABELS[typeOf(k)]?.[0] || '')}${m.hidden ? ' · مخفي' : ''}</span></div>
        <span class="flex items-center gap-1">
          <button type="button" class="btn-ghost !p-2" data-action="sec-move" data-key="${k}" data-dir="-1" ${i === 0 ? 'disabled' : ''} aria-label="أعلى">${icon('up', 'w-4 h-4')}</button>
          <button type="button" class="btn-ghost !p-2" data-action="sec-move" data-key="${k}" data-dir="1" ${i === order.length - 1 ? 'disabled' : ''} aria-label="أسفل">${icon('down', 'w-4 h-4')}</button>
          <button type="button" class="btn-ghost !p-2" data-action="tab" data-tab="${k}" aria-label="فتح">${icon('chevL', 'w-4 h-4')}</button>
          <button type="button" class="btn-ghost btn-danger !p-2" data-action="sec-del" data-key="${k}" aria-label="حذف">${icon('trash', 'w-4 h-4')}</button>
        </span></div>`;
    })
    .join('');
  const hasAbout = order.includes('about');
  const options = Object.entries(TYPE_LABELS)
    .filter(([t]) => t !== 'about' || !hasAbout)
    .map(([t, [label]]) => `<option value="${t}">${label}</option>`)
    .join('');
  return page(
    'إدارة الأقسام',
    'أضف أي قسم بالاسم الذي تريده، غيّر اسم أي قسم، رتّبها، أخفِها أو احذفها نهائياً. اضغط «حفظ ونشر» بعد التعديل.',
    card('أقسام الموقع (بالترتيب)', rows || '<p class="text-cream/45">لا توجد أقسام.</p>') +
      card(
        'إضافة قسم جديد',
        `<div class="grid sm:grid-cols-2 gap-5">
           <label class="block"><span class="label">اسم القسم</span><input class="field" id="new-sec-name" placeholder="مثال: خدماتي، معرض صوري، شركائي…"></label>
           <label class="block"><span class="label">شكل القسم</span><select class="field" id="new-sec-type">${options}</select></label>
         </div>
         <button type="button" class="btn-gold justify-self-start" data-action="sec-add">${icon('plus', 'w-4 h-4')} إضافة القسم</button>`,
        'بعد الإضافة يظهر القسم في القائمة وتجد له تبويباً خاصاً لإضافة محتواه.',
      ),
  );
}

function tabTexts() {
  return page(
    'نصوص الواجهة',
    'كل النصوص الثابتة في الموقع يمكن تغييرها من هنا.',
    card(
      'الواجهة الرئيسية والقائمة',
      `<div class="grid sm:grid-cols-2 gap-5">
         ${text('texts.badge', 'شارة الترحيب فوق الصورة')}
         ${text('texts.brandTag', 'النص الصغير بجانب الشعار')}
         ${text('texts.homeLabel', 'اسم رابط «الرئيسية»')}
         ${text('texts.contactButton', 'نص زر التواصل في الأعلى')}
         ${text('texts.scrollHint', 'نص «اكتشف المزيد»')}
       </div>`,
    ) +
      card(
        'قسم نبذة عني وأسفل الموقع',
        `<div class="grid sm:grid-cols-2 gap-5">
           ${text('texts.visionLabel', 'عنوان الرؤية')}
           ${text('texts.milestonesTitle', 'عنوان قسم المحطات')}
         </div>
         ${text('texts.copyright', 'نص حقوق النشر')}
         ${text('texts.storeBanner', 'النص فوق المتجر (أسفل الموقع)')}`,
      ),
  );
}

function tabAbout() {
  const ms = draft.about.milestones || [];
  return page(
    'نبذة عني',
    'السيرة الذاتية، الرؤية الشخصية، الصور وأبرز المحطات.',
    sectionMetaCard('about') + card('السيرة والرؤية', `${area('about.bio', 'السيرة الذاتية', 9, 'اترك سطراً فارغاً بين الفقرات.')}${area('about.vision', 'الرؤية الشخصية', 3)}`) +
      card('صور القسم', imageList('about.images', 'الصور (تُعرض في سلايدر تلقائي)')) +
      card(
        'أبرز المحطات',
        `${ms
          .map(
            (m, i) => `
          <div class="rounded-2xl border border-white/10 p-4 grid gap-4">
            <div class="flex items-center justify-between gap-2"><span class="text-sm font-bold text-gold-200">المحطة ${i + 1}</span>${itemButtons('about.milestones', i, ms.length)}</div>
            <div class="grid sm:grid-cols-3 gap-4">${text(`about.milestones.${i}.year`, 'السنة / المرحلة')}<div class="sm:col-span-2">${text(`about.milestones.${i}.title`, 'العنوان')}</div></div>
            ${area(`about.milestones.${i}.text`, 'الوصف', 2)}
          </div>`,
          )
          .join('')}
         <button type="button" class="btn-ghost justify-self-start" data-action="add-milestone">${icon('plus', 'w-4 h-4')} إضافة محطة</button>`,
      ),
  );
}

function itemButtons(coll, i, len) {
  return `<span class="flex items-center gap-1">
    <button type="button" class="btn-ghost !p-2" data-action="move" data-coll="${coll}" data-idx="${i}" data-dir="-1" ${i === 0 ? 'disabled' : ''} aria-label="أعلى">${icon('up', 'w-4 h-4')}</button>
    <button type="button" class="btn-ghost !p-2" data-action="move" data-coll="${coll}" data-idx="${i}" data-dir="1" ${i === len - 1 ? 'disabled' : ''} aria-label="أسفل">${icon('down', 'w-4 h-4')}</button>
    <button type="button" class="btn-ghost btn-danger !p-2" data-action="delete" data-coll="${coll}" data-idx="${i}" aria-label="حذف">${icon('trash', 'w-4 h-4')}</button>
  </span>`;
}

function tabCollection(key) {
  const type = typeOf(key);
  const schema = COLLECTIONS[type];
  const list = (draft[key] ||= []);
  const meta = draft.sections?.[key] || {};
  const items = list
    .map((item, i) => {
      const open = openItems.has(item.id);
      const thumb = item.images?.[0]?.src || item.cover;
      const fields = schema.fields
        .map(([f, label, type]) => {
          const p = `${key}.${i}.${f}`;
          if (type === 'textarea') return area(p, label, 5);
          if (type === 'images') return imageList(p, label);
          if (type === 'image') return imageSingle(p, label);
          if (type === 'icon') return iconPicker(p, label);
          if (type === 'date') return text(p, label, { type: 'date', dir: 'ltr' });
          if (type === 'url') return text(p, label, { dir: 'ltr', placeholder: 'https://…' });
          return text(p, label);
        })
        .join('');
      return `
      <article class="glass rounded-3xl overflow-hidden">
        <div class="flex items-center gap-3 p-3 sm:p-4">
          <button type="button" data-action="toggle-item" data-id="${esc(item.id)}" class="flex-1 min-w-0 flex items-center gap-3 text-start">
            <span class="w-14 h-14 shrink-0 rounded-xl overflow-hidden bg-white/5 grid place-items-center text-cream/30">${thumb ? `<img src="${esc(img(thumb, 160))}" alt="" class="w-full h-full object-cover">` : icon(type === 'hobbies' ? item.icon : 'image', 'w-6 h-6')}</span>
            <span class="min-w-0"><span class="block font-bold text-cream truncate">${esc(item.title || 'بدون عنوان')}</span>
              <span class="block text-xs text-cream/45">${item.date ? formatDate(item.date) : esc(item.period || item.place || '')} ${item.images ? `· ${item.images.length} صورة` : ''}</span></span>
            <span class="ms-auto text-cream/40 transition ${open ? 'rotate-90' : ''}">${icon('chevL', 'w-5 h-5')}</span>
          </button>
          ${itemButtons(key, i, list.length)}
        </div>
        ${open ? `<div class="border-t border-white/5 p-4 sm:p-6 grid gap-5">${fields}</div>` : ''}
      </article>`;
    })
    .join('');
  return page(
    meta.title || 'قسم',
    `إضافة وتعديل وحذف ${schema.noun}. اضغط على أي عنصر لفتحه.`,
    sectionMetaCard(key) + `<div class="flex justify-between items-center gap-3"><span class="text-sm text-cream/50">${list.length} عنصر</span>
       <button type="button" class="btn-gold text-sm" data-action="add" data-coll="${key}">${icon('plus', 'w-4 h-4')} إضافة ${schema.noun}</button></div>
     <div class="space-y-4">${items || `<div class="glass rounded-3xl p-10 text-center text-cream/45">لا توجد عناصر بعد — أضف أول ${schema.noun}.</div>`}</div>`,
  );
}

function tabMessages() {
  if (messages === null) {
    loadMessages();
    return page('رسائل الزوار', '', `<div class="space-y-3">${'<div class="skeleton h-28"></div>'.repeat(3)}</div>`);
  }
  const body = messages.length
    ? messages
        .map((m) => {
          const phone = /^[+\d][\d\s-]{6,}$/.test(m.reply || '') ? m.reply.replace(/[^\d]/g, '') : '';
          const email = /@/.test(m.reply || '') ? m.reply : '';
          return `
        <article class="glass rounded-3xl p-5 sm:p-6">
          <div class="flex flex-wrap items-center gap-3">
            <span class="w-10 h-10 rounded-full grid place-items-center bg-gold-400/15 text-gold-200 font-bold">${esc((m.name || '?')[0])}</span>
            <div class="min-w-0"><p class="font-bold text-cream">${esc(m.name)}</p><p class="text-xs text-cream/45" dir="auto">${esc(m.reply || 'بدون وسيلة رد')} · ${new Date(m.createdAt).toLocaleString('ar-LY')}</p></div>
            <div class="ms-auto flex gap-2">
              ${phone ? `<a class="btn-ghost !p-2.5" target="_blank" rel="noopener" href="https://wa.me/${phone}" aria-label="رد عبر واتساب">${icon('phone', 'w-4 h-4')}</a>` : ''}
              ${email ? `<a class="btn-ghost !p-2.5" href="mailto:${esc(email)}" aria-label="رد عبر البريد">${icon('mail', 'w-4 h-4')}</a>` : ''}
              <button type="button" class="btn-ghost btn-danger !p-2.5" data-action="del-msg" data-id="${esc(m.id)}" aria-label="حذف">${icon('trash', 'w-4 h-4')}</button>
            </div>
          </div>
          <p class="mt-4 text-cream/75 leading-8 whitespace-pre-line">${esc(m.message)}</p>
        </article>`;
        })
        .join('')
    : `<div class="glass rounded-3xl p-10 text-center text-cream/45">${icon('inbox', 'w-8 h-8 mx-auto mb-3')} لا توجد رسائل حتى الآن.</div>`;
  return page(
    'رسائل الزوار',
    'الرسائل المرسلة من نموذج «تواصل معي».',
    `<div class="flex justify-end"><button type="button" class="btn-ghost text-sm" data-action="reload-msgs">تحديث</button></div><div class="space-y-4">${body}</div>`,
  );
}

async function loadMessages() {
  try {
    const res = await api('/api/messages', { token: token() });
    messages = res.messages;
  } catch (e) {
    if (e.status === 401) return expired();
    messages = [];
    toast(e.message, 'error');
  }
  if (tab === 'messages') renderTab();
}

function tabSecurity() {
  return page(
    'الأمان',
    'غيّر الرقم السري للوحة التحكم. يُحفظ مشفراً (PBKDF2) في قاعدة البيانات.',
    card(
      'تغيير الرقم السري',
      `<form data-form="password" class="grid gap-4 max-w-md">
         <label class="block"><span class="label">الرقم السري الحالي</span><input class="field" type="password" name="current" required autocomplete="current-password" dir="ltr"></label>
         <label class="block"><span class="label">الرقم السري الجديد</span><input class="field" type="password" name="next" required minlength="4" autocomplete="new-password" dir="ltr"></label>
         <label class="block"><span class="label">تأكيد الرقم الجديد</span><input class="field" type="password" name="confirm" required minlength="4" autocomplete="new-password" dir="ltr"></label>
         <button class="btn-gold justify-self-start" type="submit">${icon('shield', 'w-4 h-4')} حفظ الرقم الجديد</button>
       </form>`,
    ) + card('الجلسة', `<button type="button" class="btn-ghost btn-danger justify-self-start" data-action="logout">${icon('logout', 'w-4 h-4')} تسجيل الخروج</button>`, 'تنتهي الجلسة تلقائياً بعد 12 ساعة.'),
  );
}

function renderTab() {
  if (!root) return;
  const content = root.querySelector('[data-content]');
  const scroll = content.scrollTop;
  const views = { profile: tabProfile, social: tabSocial, sections: tabSections, texts: tabTexts, about: tabAbout, messages: tabMessages, security: tabSecurity };
  if (!views[tab] && !draft.sections?.[tab]) tab = 'sections';
  renderTabs();
  content.innerHTML = views[tab] ? views[tab]() : typeOf(tab) === 'about' ? tabAbout() : tabCollection(tab);
  content.scrollTop = scroll;
}

/* =============================================================== events */

function onInput(e) {
  const el = e.target;
  if (el.dataset.bind) {
    const value = el.type === 'checkbox' ? el.checked : el.value;
    setPath(draft, el.dataset.bind, value);
    setDirty();
    if (e.type === 'change' && el.hasAttribute('data-rerender')) renderTab();
  } else if (el.dataset.lines) {
    setPath(draft, el.dataset.lines, el.value.split('\n').map((s) => s.trim()).filter(Boolean));
    setDirty();
  }
}

async function onClick(e) {
  const btn = e.target.closest('[data-action]');
  if (!btn || !root) return;
  const { action, path, coll } = btn.dataset;
  const idx = Number(btn.dataset.idx);

  switch (action) {
    case 'tab':
      tab = btn.dataset.tab;
      renderTabs();
      root.querySelector('[data-content]').scrollTop = 0;
      renderTab();
      break;
    case 'close':
      closeDashboard();
      break;
    case 'save':
      save(btn);
      break;
    case 'add': {
      const item = COLLECTIONS[typeOf(coll)].blank();
      draft[coll].unshift(item);
      openItems.add(item.id);
      setDirty();
      renderTab();
      break;
    }
    case 'delete': {
      const list = getPath(draft, coll);
      if (!confirm('هل أنت متأكد من الحذف؟')) return;
      list.splice(idx, 1);
      setDirty();
      renderTab();
      break;
    }
    case 'move': {
      const list = getPath(draft, coll);
      const j = idx + Number(btn.dataset.dir);
      if (j < 0 || j >= list.length) return;
      [list[idx], list[j]] = [list[j], list[idx]];
      setDirty();
      renderTab();
      break;
    }
    case 'toggle-item': {
      const id = btn.dataset.id;
      openItems.has(id) ? openItems.delete(id) : openItems.add(id);
      renderTab();
      break;
    }
    case 'sec-add': {
      const name = root.querySelector('#new-sec-name').value.trim();
      const type = root.querySelector('#new-sec-type').value;
      if (!name) return toast('اكتب اسم القسم أولاً', 'error');
      const key = type === 'about' ? 'about' : `c_${uid().slice(0, 6)}`;
      draft.sections[key] = { type, kicker: '', title: name, intro: '', hidden: false };
      if (type !== 'about') draft[key] = [];
      draft.order.push(key);
      tab = key;
      setDirty();
      toast('تمت إضافة القسم — أضف محتواه من هذه الصفحة');
      renderTab();
      break;
    }
    case 'sec-del': {
      const key = btn.dataset.key;
      if (!confirm(`حذف قسم «${draft.sections[key]?.title || ''}» نهائياً مع كل محتواه؟`)) return;
      draft.order = draft.order.filter((k) => k !== key);
      delete draft.sections[key];
      if (key !== 'about') delete draft[key];
      tab = 'sections';
      setDirty();
      renderTab();
      break;
    }
    case 'sec-move': {
      const key = btn.dataset.key;
      const i = draft.order.indexOf(key);
      const j = i + Number(btn.dataset.dir);
      if (i < 0 || j < 0 || j >= draft.order.length) return;
      [draft.order[i], draft.order[j]] = [draft.order[j], draft.order[i]];
      setDirty();
      renderTab();
      break;
    }
    case 'add-milestone':
      draft.about.milestones.push({ year: '', title: '', text: '' });
      setDirty();
      renderTab();
      break;
    case 'pick-icon':
      setPath(draft, path, btn.dataset.icon);
      setDirty();
      renderTab();
      break;
    case 'img-del': {
      const list = getPath(draft, path);
      list.splice(idx, 1);
      setDirty();
      renderTab();
      break;
    }
    case 'img-move': {
      const list = getPath(draft, path);
      const j = idx + Number(btn.dataset.dir);
      if (j < 0 || j >= list.length) return;
      [list[idx], list[j]] = [list[j], list[idx]];
      setDirty();
      renderTab();
      break;
    }
    case 'img-clear':
      setPath(draft, path, '');
      setDirty();
      renderTab();
      break;
    case 'add-url': {
      const url = prompt('ألصق رابط الصورة (https://…)');
      if (!url) return;
      if (!/^(https?:\/\/|\/)/i.test(url.trim())) return toast('رابط غير صالح', 'error');
      getPath(draft, path).push({ src: url.trim(), caption: '' });
      setDirty();
      renderTab();
      break;
    }
    case 'upload':
      pickFiles(path, btn.dataset.multi === '1');
      break;
    case 'reload-msgs':
      messages = null;
      renderTab();
      break;
    case 'del-msg':
      if (!confirm('حذف هذه الرسالة؟')) return;
      try {
        await api(`/api/messages/${encodeURIComponent(btn.dataset.id)}`, { method: 'DELETE', token: token() });
        messages = messages.filter((m) => m.id !== btn.dataset.id);
        renderTab();
      } catch (err) {
        if (err.status === 401) return expired();
        toast(err.message, 'error');
      }
      break;
    case 'logout':
      sessionStorage.removeItem(TOKEN_KEY);
      closeDashboard(true);
      toast('تم تسجيل الخروج');
      break;
  }
}

async function onSubmit(e) {
  const form = e.target;
  if (form.dataset.form !== 'password') return;
  e.preventDefault();
  const { current, next, confirm: again } = Object.fromEntries(new FormData(form));
  if (next !== again) return toast('الرقم الجديد وتأكيده غير متطابقين', 'error');
  try {
    const res = await api('/api/password', { method: 'POST', token: token(), body: { current, next } });
    sessionStorage.setItem(TOKEN_KEY, res.token);
    form.reset();
    toast('تم تغيير الرقم السري بنجاح');
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function save(btn) {
  btn.disabled = true;
  const label = btn.innerHTML;
  btn.innerHTML = 'جارٍ الحفظ…';
  try {
    const res = await api('/api/update', { method: 'POST', token: token(), body: { site: draft } });
    draft = clone(res.site);
    appCtx.render(res.site);
    appCtx.saveCache(res.site);
    setDirty(false);
    renderTab();
    toast('تم الحفظ — التعديلات ظاهرة الآن في الموقع');
  } catch (err) {
    if (err.status === 401) return expired();
    toast(err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.innerHTML = label;
  }
}

function expired() {
  sessionStorage.removeItem(TOKEN_KEY);
  // Keep the dashboard (and the unsaved draft) open underneath the login prompt.
  showLogin('انتهت الجلسة، أعد إدخال الرقم السري', () => toast('تم تسجيل الدخول — اضغط «حفظ ونشر» مجدداً'));
}

/* =============================================================== upload */

function pickFiles(path, multi) {
  const input = root.querySelector('[data-file]');
  input.multiple = multi;
  input.value = '';
  input.onchange = async () => {
    const files = [...input.files];
    if (!files.length) return;
    toast(`جارٍ رفع ${files.length > 1 ? `${files.length} صور` : 'الصورة'}…`);
    let done = 0;
    for (const file of files) {
      try {
        const blob = await optimise(file);
        const form = new FormData();
        form.append('file', blob, file.name);
        const res = await api('/api/upload', { method: 'POST', token: token(), form });
        if (multi) getPath(draft, path).push({ src: res.url, caption: '' });
        else setPath(draft, path, res.url);
        done++;
        setDirty();
        renderTab();
      } catch (err) {
        if (err.status === 401) return expired();
        toast(`${file.name}: ${err.message}`, 'error');
      }
    }
    if (done) toast(done > 1 ? `تم رفع ${done} صور — لا تنسَ الحفظ` : 'تم رفع الصورة — لا تنسَ الحفظ');
  };
  input.click();
}

/** Resize large photos in the browser and convert to WebP (keeps transparency). */
async function optimise(file) {
  if (file.type === 'image/gif' || file.type === 'image/avif') return file;
  const MAX = 1800;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size < 450 * 1024) return file;
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const toBlob = (type, q) => new Promise((r) => canvas.toBlob(r, type, q));
    let out = await toBlob('image/webp', 0.86);
    if (!out || out.type !== 'image/webp') out = await toBlob(file.type === 'image/png' ? 'image/png' : 'image/jpeg', 0.88);
    return out && out.size < file.size ? out : file;
  } catch {
    return file;
  }
}
