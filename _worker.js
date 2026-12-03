// Cloudflare Pages — Advanced Mode worker (works with Direct Upload).
// /api/*  → API below (data stored in Workers KV, binding name: SITE_KV)
// others  → static files via env.ASSETS
//
// Optional environment variable: ADMIN_PIN (first-login PIN override).
// KV keys: site · auth · secret · msg:<id> · media:<id> · rl:<ip>

/* ------------------------------------------------- default site content */

// Seed content for the site. Used by the API when storage (Cloudflare KV)
// is still empty, and by the browser as an offline fallback. Everything here is editable
// from the hidden admin dashboard.

const BUILTIN_TYPES = ['about', 'diaries', 'memories', 'hobbies', 'works', 'videos'];
const RESERVED_KEYS = ['profile', 'social', 'contact', 'texts', 'sections', 'order', 'version', 'updatedAt'];

const DEFAULT_SITE = {
  version: 1,
  updatedAt: 0,
  order: ['about', 'diaries', 'memories', 'hobbies', 'works', 'videos'],

  profile: {
    name: 'أحمد',
    nameEn: 'Ahmad',
    role: 'صقرٌ يحلّق عالياً · عاشق للجمال والتفاصيل',
    welcome:
      'أهلاً بك في مساحتي الخاصة؛ هنا أشاركك يومياتي، ذكرياتي، هواياتي وأعمالي… بكل صدق وبساطة.',
    typing: [
      'أهلاً وسهلاً بك في عالم أحمد',
      'هنا أدوّن يومياتي وخواطري',
      'أحلّق نحو القمم بثبات وشغف',
      'يسعدني تواصلك في أي وقت',
    ],
    avatar: '/img/ahmad-emblem.webp',
    logo: '',
    heroImage: '/img/hero-1.jpg',
    heroImage2: '/img/hero-2.jpg',
    heroImage3: '/img/hero-3.jpg',
  },

  social: {
    tiktok: 'mohamed_alnakua_97',
    facebook: 'https://www.facebook.com/profile.php?id=61585224712632',
    whatsapp: '218910000000',
    whatsappMessage: 'السلام عليكم، وصلت إليك من موقع أحمد.',
    store: '',
    website: '',
  },

  contact: {
    phone: '+218 91 000 0000',
    email: '',
    location: 'ليبيا',
  },

  // Interface texts that used to be hard-coded — every one is editable from the dashboard.
  texts: {
    badge: 'مرحباً بك',
    brandTag: 'الموقع الشخصي',
    homeLabel: 'الرئيسية',
    contactButton: 'تواصل معي',
    scrollHint: 'اكتشف المزيد',
    visionLabel: 'رؤيتي',
    milestonesTitle: 'أبرز المحطات',
    copyright: 'جميع الحقوق محفوظة',
    storeBanner: 'متجري هنا ستجدون كل ما تحبون',
  },

  sections: {
    about: { kicker: 'من أنا', title: 'نبذة عني', intro: 'حكايتي باختصار، رؤيتي، وأهم المحطات التي صنعتني.', hidden: false },
    diaries: { kicker: 'دفتري المفتوح', title: 'يومياتي', intro: 'مواقف يومية وخواطر عابرة أحببت أن أحتفظ بها هنا.', hidden: false },
    memories: { kicker: 'ألبوم العمر', title: 'ذكرياتي', intro: 'لحظات ومناسبات لا تُنسى، محفوظة بالصورة والحكاية.', hidden: false },
    hobbies: { kicker: 'ما يشغفني', title: 'هواياتي', intro: 'اهتمامات تملأ وقتي وتمنحني طاقة متجددة.', hidden: false },
    works: { kicker: 'المسيرة', title: 'أعمالي ومشاريعي', intro: 'خبرات وإنجازات ومحطات مهنية أفخر بها.', hidden: false },
    videos: { kicker: 'ريلز ومقاطع', title: 'معرض الفيديو', intro: 'مقاطع مختارة من تيك توك ومنصاتي الأخرى.', hidden: false },
  },

  about: {
    bio:
      'أنا أحمد، أؤمن بأن الطموح يبدأ من الجناح الذي نثق به. نشأت على قيم الاحترام والانضباط والكلمة الطيبة، وتعلمت أن الصبر والتحليق بثبات هما سرّ الوصول.\n\nأحب التفاصيل الصغيرة: كوب شاي في الصباح، صورة جميلة في الوقت المناسب، وجلسة صادقة مع الأصدقاء. هذا الموقع مساحتي لأشارك فيها جزءاً من حياتي معكم.',
    vision:
      'أن أحلّق بعيداً دون أن أنسى جذوري، وأن أترك أثراً طيباً في كل مكان أمرّ به.',
    images: [
      { src: '/img/canal-spring.jpg', caption: 'قناة هادئة في ربيع مزهر' },
      { src: '/img/carriage.jpg', caption: 'عربة على ضفة الجبال' },
    ],
    milestones: [
      { year: 'البداية', title: 'النشأة والجذور', text: 'طفولة بين العائلة والقيم الأصيلة.' },
      { year: 'التعلّم', title: 'الدراسة وبناء الذات', text: 'سنوات من التعلم واكتساب الخبرة والانضباط.' },
      { year: 'العمل', title: 'المسيرة المهنية', text: 'خطوات عملية في خدمة الناس وتحمّل المسؤولية.' },
      { year: 'اليوم', title: 'مساحتي الرقمية', text: 'إطلاق هذا الموقع لمشاركة يومياتي وذكرياتي معكم.' },
    ],
  },

  diaries: [
    {
      id: 'd1',
      title: 'صباح على ضفة القناة',
      date: '2026-11-20',
      text: 'بعض الصباحات تكفيها نسمة هواء وسماء صافية لتبدأ يومك بنَفَس جديد. القنوات علّمتني أن الهدوء قرار.',
      images: [{ src: '/img/canal-bikes.jpg', caption: 'صباح هادئ قبل زحمة اليوم' }],
    },
    {
      id: 'd2',
      title: 'يوم بسيط… وراحة بال',
      date: '2026-11-08',
      text: 'لا تحتاج دائماً إلى مناسبة كبيرة لتكون سعيداً. يوم عادي مع ألوان جميلة يكفي.',
      images: [
        { src: '/img/red-bike.jpg', caption: 'دراجة وزهور' },
        { src: '/img/flower-bike.jpg', caption: 'ألوان تفرح القلب' },
      ],
    },
  ],

  memories: [
    {
      id: 'm1',
      title: 'مساء الشتاء',
      date: '2026-10-15',
      place: 'حي هادئ',
      text: 'دفء الأضواء وسط الثلج… مشهد يبقى في الذاكرة طويلاً.',
      images: [{ src: '/img/pink-house.jpg', caption: 'دفء الأضواء وسط الثلج' }],
    },
    {
      id: 'm2',
      title: 'مدن وحكايات',
      date: '2026-09-01',
      place: 'جولة أوروبية',
      text: 'في كل مدينة أزورها أترك قطعة من قلبي وآخذ معي حكاية جديدة.',
      images: [
        { src: '/img/snow-mansion.jpg', caption: 'شتاء بطابع احتفالي' },
        { src: '/img/town-square.jpg', caption: 'ساحة المدينة عند الغروب' },
      ],
    },
  ],

  hobbies: [
    {
      id: 'h1',
      title: 'التصوير',
      icon: 'camera',
      text: 'أوثّق اللحظات الجميلة بعدسة الهاتف، فالصورة ذاكرة لا تشيخ.',
      images: [{ src: '/img/tulip-boxes.jpg', caption: 'ألوان الربيع' }],
    },
    {
      id: 'h2',
      title: 'سحر الغروب',
      icon: 'sun',
      text: 'أحب مراقبة الغروب وتغيّر ألوان السماء في نهاية اليوم.',
      images: [{ src: '/img/dusk-street.jpg', caption: 'غروب فوق الشارع' }],
    },
    {
      id: 'h3',
      title: 'السفر والاستكشاف',
      icon: 'plane',
      text: 'اكتشاف المدن الجديدة والتجوّل في أزقتها متعة لا تُعوّض.',
      images: [],
    },
    {
      id: 'h4',
      title: 'الدراجات والتجوال',
      icon: 'compass',
      text: 'جولة هادئة بين الشوارع والقنوات تمنحني صفاء الذهن.',
      images: [],
    },
  ],

  works: [
    {
      id: 'w1',
      title: 'العمل الميداني',
      role: 'عضو فريق',
      period: '2023 — الآن',
      text: 'خبرة عملية في بيئة تتطلب الانضباط وروح الفريق وخدمة الناس بإخلاص.',
      link: '',
      images: [{ src: '/img/swan.jpg', caption: 'لحظة هدوء' }],
    },
    {
      id: 'w2',
      title: 'صناعة المحتوى',
      role: 'صانع محتوى',
      period: 'مستمر',
      text: 'مشاركة يوميات ومقاطع قصيرة على تيك توك وفيسبوك بروح إيجابية.',
      link: '',
      images: [],
    },
  ],

  videos: [
    {
      id: 'v1',
      title: 'مقطع مميز من تيك توك',
      url: '',
      cover: '',
      text: 'أضف رابط مقطع تيك توك أو يوتيوب من لوحة التحكم.',
    },
    {
      id: 'v2',
      title: 'لحظات من الرحلة',
      url: '',
      cover: '',
      text: '',
    },
  ],
};


const SESSION_HOURS = 12;
const MAX_BODY = 1_500_000; // bytes of JSON for the whole site
const MAX_UPLOAD = 10 * 1024 * 1024;
const IMAGE_TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'image/avif': 'avif' };

// Initial PIN (stored only as a salted PBKDF2 hash). Change it from the dashboard → «الأمان».
const DEFAULT_AUTH = { salt: 'lOd7CDCL+BOScPmabrpQNQ==', hash: 'JjtdpgKXDBR6DP85AcpBmGB3nnix/KQsIo74yGW4GI0=', iter: 100000 };

const enc = new TextEncoder();

/* ------------------------------------------------------------------ utils */

const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
  });
const fail = (error, status = 400) => json({ ok: false, error }, status);

const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const b64url = (buf) => b64(buf).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64url = (s) => unb64(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (s.length % 4)) % 4));
const randomId = (bytes = 8) => [...crypto.getRandomValues(new Uint8Array(bytes))].map((b) => b.toString(16).padStart(2, '0')).join('');

function safeEqual(a, b) {
  const x = enc.encode(String(a));
  const y = enc.encode(String(b));
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] || 0) ^ (y[i] || 0);
  return diff === 0;
}

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);

/* --------------------------------------------------------------- password */

async function pbkdf2(pin, salt, iter) {
  const key = await crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: unb64(salt), iterations: iter }, key, 256);
  return b64(bits);
}

async function verifyPin(kv, env, pin) {
  pin = String(pin ?? '');
  if (!pin || pin.length > 64) return false;
  const auth = await kv.get('auth', 'json');
  if (auth?.hash) return safeEqual(await pbkdf2(pin, auth.salt, auth.iter), auth.hash);
  if (env.ADMIN_PIN) return safeEqual(pin, env.ADMIN_PIN);
  return safeEqual(await pbkdf2(pin, DEFAULT_AUTH.salt, DEFAULT_AUTH.iter), DEFAULT_AUTH.hash);
}

/* ---------------------------------------------------------------- session */

async function getSecret(kv, env, { rotate = false } = {}) {
  if (env.SESSION_SECRET && !rotate) return env.SESSION_SECRET;
  let secret = rotate ? null : await kv.get('secret');
  if (!secret) {
    secret = b64url(crypto.getRandomValues(new Uint8Array(32)));
    await kv.put('secret', secret);
  }
  return secret;
}

const hmacKey = (secret, usage) => crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, [usage]);

async function issueToken(kv, env) {
  const exp = Date.now() + SESSION_HOURS * 3600_000;
  const sig = await crypto.subtle.sign('HMAC', await hmacKey(await getSecret(kv, env), 'sign'), enc.encode(`admin.${exp}`));
  return `${exp}.${b64url(sig)}`;
}

async function isAdmin(request, kv, env) {
  const m = (request.headers.get('authorization') || '').match(/^Bearer\s+(\d+)\.([\w-]+)$/);
  if (!m || Number(m[1]) < Date.now()) return false;
  try {
    return await crypto.subtle.verify('HMAC', await hmacKey(await getSecret(kv, env), 'verify'), unb64url(m[2]), enc.encode(`admin.${m[1]}`));
  } catch {
    return false;
  }
}

/* ------------------------------------------------------------ rate limits */

async function bump(kv, key, ttl) {
  const n = Number((await kv.get(key)) || 0) + 1;
  await kv.put(key, String(n), { expirationTtl: Math.max(60, ttl) });
  return n;
}

/* ------------------------------------------------------------- site data */

const cleanStr = (v, max = 20000) => String(v ?? '').slice(0, max);
const cleanUrl = (v) => {
  const s = cleanStr(v, 2000).trim();
  return /^(https?:\/\/|\/(?!\/))/i.test(s) ? s : '';
};

function cleanImages(list) {
  return (Array.isArray(list) ? list : [])
    .slice(0, 60)
    .map((i) => ({ src: cleanUrl(i?.src), caption: cleanStr(i?.caption, 300) }))
    .filter((i) => i.src);
}

function cleanItem(raw, fields) {
  const o = isObj(raw) ? raw : {};
  const out = { id: cleanStr(o.id, 40) || randomId(4) };
  for (const f of fields) {
    if (f === 'images') out.images = cleanImages(o.images);
    else if (f === 'link' || f === 'url') out[f] = cleanStr(o[f], 2000).trim();
    else if (f === 'cover') out.cover = cleanUrl(o.cover);
    else out[f] = cleanStr(o[f], f === 'text' ? 20000 : 300);
  }
  return out;
}

const COLLECTIONS = {
  diaries: ['title', 'date', 'text', 'images'],
  memories: ['title', 'date', 'place', 'text', 'images'],
  hobbies: ['title', 'icon', 'text', 'images'],
  works: ['title', 'role', 'period', 'text', 'link', 'images'],
  videos: ['title', 'url', 'cover', 'text'],
};

/** Accepts anything, returns a complete, safe site object (missing parts come from the defaults). */
function normalize(input) {
  const d = DEFAULT_SITE;
  const s = isObj(input) ? input : {};
  const section = (key, defs) => {
    const src = isObj(s[key]) ? s[key] : {};
    const out = {};
    for (const [k, def] of Object.entries(defs)) out[k] = typeof def === 'boolean' ? Boolean(src[k] ?? def) : cleanStr(src[k] ?? def, 2000);
    return out;
  };

  const out = { version: 1, updatedAt: Number(s.updatedAt) || 0 };

  out.profile = {
    ...section('profile', { name: '', role: '', welcome: '' }),
    nameEn: cleanStr(s.profile?.nameEn ?? d.profile.nameEn, 120),
    typing: (Array.isArray(s.profile?.typing) ? s.profile.typing : d.profile.typing).map((t) => cleanStr(t, 200)).filter(Boolean).slice(0, 20),
    avatar: cleanUrl(s.profile?.avatar ?? d.profile.avatar),
    logo: cleanUrl(s.profile?.logo ?? d.profile.logo),
    heroImage: cleanUrl(s.profile?.heroImage ?? d.profile.heroImage),
    heroImage2: cleanUrl(s.profile?.heroImage2 ?? d.profile.heroImage2),
    heroImage3: cleanUrl(s.profile?.heroImage3 ?? d.profile.heroImage3),
  };
  if (!out.profile.name) out.profile.name = d.profile.name;

  out.social = section('social', d.social);
  out.contact = section('contact', d.contact);
  out.texts = section('texts', d.texts);

  // Sections are fully dynamic: `order` lists the keys, each key has a type (template).
  const keyOk = (k) => typeof k === 'string' && (BUILTIN_TYPES.includes(k) || /^c_[a-z0-9]{3,12}$/.test(k)) && !RESERVED_KEYS.includes(k);
  let order = Array.isArray(s.order) ? s.order.filter(keyOk) : [...d.order];
  order = [...new Set(order)].slice(0, 40);
  out.order = [];
  out.sections = {};
  for (const k of order) {
    const src = isObj(s.sections?.[k]) ? s.sections[k] : {};
    const type = BUILTIN_TYPES.includes(src.type) ? src.type : BUILTIN_TYPES.includes(k) ? k : null;
    if (!type) continue;
    const def = d.sections[k] || { kicker: '', title: 'قسم جديد', intro: '' };
    out.order.push(k);
    out.sections[k] = {
      type,
      kicker: cleanStr(src.kicker ?? def.kicker, 200),
      title: cleanStr(src.title ?? def.title, 200),
      intro: cleanStr(src.intro ?? def.intro, 600),
      hidden: Boolean(src.hidden),
    };
  }

  const a = isObj(s.about) ? s.about : d.about;
  out.about = {
    bio: cleanStr(a.bio ?? d.about.bio, 20000),
    vision: cleanStr(a.vision ?? d.about.vision, 1000),
    images: cleanImages(a.images ?? d.about.images),
    milestones: (Array.isArray(a.milestones) ? a.milestones : d.about.milestones).slice(0, 40).map((m) => ({
      year: cleanStr(m?.year, 100),
      title: cleanStr(m?.title, 200),
      text: cleanStr(m?.text, 1000),
    })),
  };

  for (const k of out.order) {
    const type = out.sections[k].type;
    if (type === 'about') continue;
    out[k] = (Array.isArray(s[k]) ? s[k] : Array.isArray(d[k]) && k === type ? d[k] : []).slice(0, 300).map((it) => cleanItem(it, COLLECTIONS[type]));
  }
  return out;
}

// Content saved in KV before the rename may still hold the old name: rewrite it on the fly.
const legacyClean = (site) =>
  JSON.parse(
    JSON.stringify(site)
      .replaceAll('\u0634\u0627\u0647\u064a\u0646', '\u0623\u062d\u0645\u062f')
      .replaceAll('S' + 'haheen', 'Ahmad')
      .replaceAll('s' + 'haheen-emblem', 'ahmad-emblem'),
  );

async function loadSite(kv) {
  if (!kv) return normalize(DEFAULT_SITE);
  try {
    const saved = await kv.get('site', 'json');
    return saved ? normalize(legacyClean(saved)) : normalize(DEFAULT_SITE);
  } catch {
    return normalize(DEFAULT_SITE);
  }
}

/* ----------------------------------------------------------------- routes */

async function handleApi({ request, env }) {
  const url = new URL(request.url);
  const route = url.pathname.replace(/^\/api\/?/, '').replace(/\/+$/, '');
  const method = request.method.toUpperCase();
  const kv = env.SITE_KV || env.KV || null;

  try {
    // Public: the site content (works even before KV is connected — falls back to the built-in content).
    if (route === 'data' && method === 'GET') {
      return json({ ok: true, platform: 'cloudflare', kv: Boolean(kv), site: await loadSite(kv) });
    }

    if (route.startsWith('media/') && (method === 'GET' || method === 'HEAD')) {
      if (!kv) return new Response('Not found', { status: 404 });
      const id = decodeURIComponent(route.slice(6));
      if (!/^[a-f0-9]{8,32}\.(jpg|png|webp|gif|avif)$/.test(id)) return new Response('Not found', { status: 404 });
      const { value, metadata } = await kv.getWithMetadata(`media:${id}`, 'arrayBuffer');
      if (!value) return new Response('Not found', { status: 404 });
      return new Response(method === 'HEAD' ? null : value, {
        headers: {
          'content-type': metadata?.type || 'application/octet-stream',
          'cache-control': 'public, max-age=31536000, immutable',
          'x-content-type-options': 'nosniff',
        },
      });
    }

    // Public: contact form → inbox (rate limited).
    if (route === 'contact' && method === 'POST') {
      if (!kv) return fail('الخدمة غير مفعّلة بعد', 503);
      const ip = request.headers.get('cf-connecting-ip') || 'unknown';
      if ((await bump(kv, `rlc:${ip}`, 60)) > 3) return fail('انتظر قليلاً قبل إرسال رسالة أخرى', 429);
      const b = await request.json().catch(() => ({}));
      const message = cleanStr(b.message, 3000).trim();
      if (message.length < 2) return fail('اكتب رسالتك أولاً');
      const id = `${Date.now()}-${randomId(3)}`;
      await kv.put(`msg:${id}`, JSON.stringify({ id, name: cleanStr(b.name, 100).trim() || 'زائر', reply: cleanStr(b.reply, 150).trim(), message, createdAt: Date.now() }));
      return json({ ok: true });
    }

    // Everything below needs KV.
    if (!kv) {
      return fail('لم يتم ربط KV بعد: في Cloudflare Pages أضف KV namespace binding باسم SITE_KV ثم أعد النشر.', 503);
    }

    if (route === 'login' && method === 'POST') {
      const ip = request.headers.get('cf-connecting-ip') || 'unknown';
      const key = `rl:${ip}`;
      if (Number((await kv.get(key)) || 0) >= 8) return fail('محاولات كثيرة خاطئة. حاول بعد 15 دقيقة.', 429);
      const b = await request.json().catch(() => ({}));
      if (!(await verifyPin(kv, env, b.password))) {
        await bump(kv, key, 900);
        return fail('الرقم السري غير صحيح', 401);
      }
      await kv.delete(key);
      return json({ ok: true, token: await issueToken(kv, env) });
    }

    // ---- admin only ----
    if (!(await isAdmin(request, kv, env))) return fail('غير مصرّح — سجّل الدخول من جديد', 401);

    if (route === 'session' && method === 'GET') return json({ ok: true });

    if (route === 'update' && method === 'POST') {
      const raw = await request.text();
      if (raw.length > MAX_BODY) return fail('حجم المحتوى كبير جداً', 413);
      let body;
      try {
        body = JSON.parse(raw);
      } catch {
        return fail('بيانات غير صالحة');
      }
      const site = normalize(body.site);
      site.updatedAt = Date.now();
      await kv.put('site', JSON.stringify(site));
      return json({ ok: true, site });
    }

    if (route === 'upload' && method === 'POST') {
      const file = (await request.formData().catch(() => null))?.get('file');
      if (!file || typeof file === 'string') return fail('لم يتم اختيار ملف');
      const ext = IMAGE_TYPES[file.type];
      if (!ext) return fail('نوع الملف غير مدعوم (PNG / JPG / WebP / GIF / AVIF)');
      if (file.size > MAX_UPLOAD) return fail('الصورة أكبر من 10 ميجابايت');
      const id = `${randomId(8)}.${ext}`;
      await kv.put(`media:${id}`, await file.arrayBuffer(), { metadata: { type: file.type } });
      return json({ ok: true, url: `/api/media/${id}` });
    }

    if (route === 'messages' && method === 'GET') {
      const { keys } = await kv.list({ prefix: 'msg:', limit: 200 });
      const rows = await Promise.all(keys.map((k) => kv.get(k.name, 'json')));
      return json({ ok: true, messages: rows.filter(Boolean).sort((a, b) => b.createdAt - a.createdAt) });
    }

    if (route.startsWith('messages/') && method === 'DELETE') {
      const id = decodeURIComponent(route.slice(9));
      if (!/^[\w-]{3,60}$/.test(id)) return fail('معرّف غير صالح');
      await kv.delete(`msg:${id}`);
      return json({ ok: true });
    }

    if (route === 'password' && method === 'POST') {
      const b = await request.json().catch(() => ({}));
      const next = String(b.next ?? '');
      if (!(await verifyPin(kv, env, b.current))) return fail('الرقم السري الحالي غير صحيح', 401);
      if (next.length < 4 || next.length > 64) return fail('الرقم الجديد يجب أن يكون بين 4 و64 خانة');
      const salt = b64(crypto.getRandomValues(new Uint8Array(16)));
      await kv.put('auth', JSON.stringify({ salt, iter: 100000, hash: await pbkdf2(next, salt, 100000) }));
      await getSecret(kv, env, { rotate: true }); // signs out every other session
      return json({ ok: true, token: await issueToken(kv, env) });
    }

    return fail('المسار غير موجود', 404);
  } catch (e) {
    console.error(e);
    return fail('خطأ في الخادم', 500);
  }
}


/* ------------------------------------------------------------ entry point */

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === '/api' || pathname.startsWith('/api/')) return handleApi({ request, env });
    return env.ASSETS.fetch(request);
  },
};
