// Ahmad extras: flying falcon emblem, rotating hero backgrounds, footer store with the pointing 3D kid.
import { esc, safeHref, normUrl, toast } from './util.js';
import { attachTilt } from './ui.js';

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Links that are not filled in yet (store / e-mail) show a friendly message instead of navigating. */
document.addEventListener('click', (e) => {
  const a = e.target.closest('[data-empty]');
  if (!a) return;
  e.preventDefault();
  toast(a.dataset.empty);
});

/* =========================================================== falcon emblem */

const DEFAULT_EMBLEM = /ahmad-emblem/;

export function renderEmblem(slot, profile) {
  if (!slot) return;
  const avatar = String(profile.avatar || '');
  if (avatar && !DEFAULT_EMBLEM.test(avatar)) {
    // A custom image was chosen in the dashboard: show it as a simple floating picture.
    slot.innerHTML = `<img class="em-layer em-custom" src="${esc(avatar)}" alt="${esc(profile.name)}" fetchpriority="high" decoding="async">`;
    slot.onclick = null;
    return;
  }
  slot.innerHTML = `
    <div class="falcon" id="falcon">
      <div class="falcon-fly">
        <img class="em-layer em-body" src="/img/emblem-body.webp" alt="" decoding="async" draggable="false">
        <img class="em-layer em-wing em-wing-l" src="/img/emblem-wing-l.webp" alt="" decoding="async" draggable="false">
        <img class="em-layer em-wing em-wing-r" src="/img/emblem-wing-r.webp" alt="" decoding="async" draggable="false">
      </div>
    </div>`;
  const falcon = slot.querySelector('#falcon');
  mountFalcon(slot, falcon);
}

// Take-off: the falcon climbs, flies away into the distance and vanishes, then swoops back in from the other side.
const TAKE_OFF = [
  { offset: 0, transform: 'translate(0,0) scale(1) rotate(0deg)', opacity: 1, easing: 'ease-in-out' },
  { offset: 0.14, transform: 'translate(0,9%) scale(.94) rotate(0deg)', opacity: 1, easing: 'ease-out' },
  { offset: 0.36, transform: 'translate(7%,-48%) scale(1.22) rotate(-5deg)', opacity: 1, easing: 'ease-in' },
  { offset: 0.62, transform: 'translate(98%,-125%) scale(.5) rotate(-16deg)', opacity: 0 },
  { offset: 0.621, transform: 'translate(-98%,75%) scale(.45) rotate(14deg)', opacity: 0, easing: 'ease-out' },
  { offset: 0.84, transform: 'translate(-18%,16%) scale(.92) rotate(6deg)', opacity: 1, easing: 'ease-in-out' },
  { offset: 1, transform: 'translate(0,0) scale(1) rotate(0deg)', opacity: 1 },
];

let flyTimer;
function mountFalcon(slot, falcon) {
  const fly = falcon.querySelector('.falcon-fly');
  let flying = false;
  const takeOff = () => {
    if (flying || reduceMotion) return;
    flying = true;
    falcon.classList.add('is-flying');
    const run = fly.animate(TAKE_OFF, { duration: 3200, fill: 'none' });
    const done = () => {
      flying = false;
      falcon.classList.remove('is-flying');
      schedule();
    };
    run.finished.then(done, done);
  };
  // Tap / click the falcon: it flies off, disappears and comes back.
  slot.onclick = takeOff;
  // Now and then it takes a short flight on its own.
  function schedule() {
    clearTimeout(flyTimer);
    if (reduceMotion) return;
    flyTimer = setTimeout(() => {
      const r = slot.getBoundingClientRect();
      if (r.bottom > 0 && r.top < innerHeight && !document.hidden) takeOff();
      else schedule();
    }, 22000 + Math.random() * 12000);
  }
  schedule();
}

/* ======================================================= hero backgrounds */

let slideTimer;

export function startHeroSlides(box, urls) {
  clearInterval(slideTimer);
  if (!box) return;
  const list = (urls || []).filter(Boolean);
  box.innerHTML = list.map((u, i) => `<img class="hero-slide${i === 0 ? ' is-on' : ''}" src="${esc(u)}" alt="" decoding="async" style="animation-delay:${-i * 9}s">`).join('');
  if (list.length < 2 || reduceMotion) return;
  const els = [...box.querySelectorAll('.hero-slide')];
  // Decode every picture up-front so the cross-fade never waits for the network or the decoder.
  const ready = Promise.all(els.map((el) => (el.decode ? el.decode().catch(() => {}) : Promise.resolve())));
  let i = 0;
  ready.then(() => {
    slideTimer = setInterval(() => {
      if (document.hidden) return;
      els[i].classList.remove('is-on');
      i = (i + 1) % els.length;
      els[i].classList.add('is-on');
    }, 7000);
  });
}

/* ================================================================= store */

const STRIPES = ['#ff4d6d', '#ffd23f', '#3ddc97', '#4cc9f0', '#8a5cff', '#ff9f1c'];

function awning() {
  const w = 184 / STRIPES.length;
  return STRIPES.map((c, i) => {
    const x = 28 + i * w;
    return `<path d="M${x} 84 H${x + w} V112 a${w / 2} ${w / 2} 0 0 1 -${w} 0 Z" fill="${c}"/>
            <path d="M${x} 84 H${x + w} V92 H${x}Z" fill="#fff" opacity=".18"/>`;
  }).join('');
}

const STORE_SVG = `
<svg class="store-svg" viewBox="0 0 240 232" aria-hidden="true">
  <defs>
    <linearGradient id="st-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6e2"/><stop offset="1" stop-color="#ffd7a1"/></linearGradient>
    <linearGradient id="st-sign" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8a5cff"/><stop offset="1" stop-color="#ff4d8d"/></linearGradient>
    <linearGradient id="st-door" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9a6bff"/><stop offset="1" stop-color="#5a38d0"/></linearGradient>
    <linearGradient id="st-glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d6f3ff"/><stop offset="1" stop-color="#8fd3ff"/></linearGradient>
  </defs>
  <ellipse cx="120" cy="216" rx="98" ry="9" fill="#000" opacity=".35"/>
  <!-- wall -->
  <rect x="34" y="84" width="172" height="124" rx="8" fill="url(#st-wall)"/>
  <rect x="34" y="196" width="172" height="12" rx="4" fill="#e9b877"/>
  <!-- sign -->
  <g class="store-sign">
    <rect x="52" y="34" width="136" height="42" rx="12" fill="url(#st-sign)" stroke="#fff" stroke-opacity=".55" stroke-width="2"/>
    <text x="120" y="63" text-anchor="middle" font-family="Cairo, Tajawal, sans-serif" font-weight="900" font-size="26" fill="#fff">متجر</text>
    <g>
      <circle class="bulb b1" cx="66" cy="34" r="3.4" fill="#ffd23f"/><circle class="bulb b2" cx="90" cy="34" r="3.4" fill="#4cc9f0"/>
      <circle class="bulb b3" cx="114" cy="34" r="3.4" fill="#ff9f1c"/><circle class="bulb b4" cx="138" cy="34" r="3.4" fill="#3ddc97"/>
      <circle class="bulb b5" cx="162" cy="34" r="3.4" fill="#ffd23f"/><circle class="bulb b6" cx="176" cy="34" r="3.4" fill="#ff4d6d"/>
    </g>
  </g>
  <!-- awning -->
  <g class="store-awning">${awning()}</g>
  <!-- window -->
  <rect x="48" y="128" width="66" height="60" rx="8" fill="url(#st-glass)" stroke="#8a5cff" stroke-width="3"/>
  <path d="M54 134 L72 134 L58 170 L54 170Z" fill="#fff" opacity=".35"/>
  <rect x="52" y="168" width="58" height="5" rx="2" fill="#8a5cff" opacity=".55"/>
  <rect x="58" y="150" width="18" height="18" rx="3" fill="#ff4d6d"/><rect x="58" y="157" width="18" height="3.5" fill="#ffd23f"/><rect x="65.2" y="150" width="3.6" height="18" fill="#ffd23f"/>
  <path d="M84 168 v-14 q0 -4 4 -4 h6 q4 0 4 4 v14Z" fill="#3ddc97"/><path d="M88 150 q3 -8 6 0" fill="none" stroke="#1f9e6c" stroke-width="2"/>
  <!-- door -->
  <rect x="128" y="126" width="58" height="82" rx="9" fill="url(#st-door)" stroke="#fff" stroke-opacity=".4" stroke-width="2"/>
  <rect x="136" y="134" width="42" height="30" rx="6" fill="url(#st-glass)" opacity=".9"/>
  <circle cx="137" cy="178" r="3.6" fill="#ffd23f"/>
  <g class="store-open"><line x1="157" y1="126" x2="157" y2="134" stroke="#fff" stroke-width="1.5"/>
    <rect x="141" y="168" width="32" height="14" rx="5" fill="#ff4d6d" stroke="#fff" stroke-width="1.5"/>
    <text x="157" y="178.4" text-anchor="middle" font-family="Cairo, sans-serif" font-weight="800" font-size="8.5" fill="#fff">OPEN</text></g>
  <!-- pots -->
  <g><path d="M12 208 l4 -16 h18 l4 16Z" fill="#d9703c"/><circle cx="25" cy="186" r="9" fill="#3ddc97"/><circle cx="17" cy="190" r="6" fill="#2fbf80"/><circle cx="33" cy="190" r="6" fill="#2fbf80"/></g>
  <g><path d="M202 208 l4 -16 h18 l4 16Z" fill="#d9703c"/><circle cx="215" cy="186" r="9" fill="#ff7aa2"/><circle cx="207" cy="190" r="6" fill="#ff4d6d"/><circle cx="223" cy="190" r="6" fill="#ffb347"/></g>
  <!-- sparkles -->
  <g fill="#ffe08a"><path class="spk s1" d="M16 70 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3Z"/><path class="spk s2" d="M214 60 l2.5 6.5 6.5 2.5 -6.5 2.5 -2.5 6.5 -2.5 -6.5 -6.5 -2.5 6.5 -2.5Z"/><path class="spk s3" d="M226 130 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2Z"/></g>
</svg>`;

/* The kid is built from separate layers so they can sit at different depths (real 3D parallax). */
const KID = {
  shadow: `<svg class="kid-layer kid-shadow" viewBox="0 0 280 300"><ellipse cx="160" cy="291" rx="66" ry="9" fill="#000" opacity=".38"/></svg>`,
  body: `
  <svg class="kid-layer kid-body" viewBox="0 0 280 300">
    <defs>
      <linearGradient id="kd-shirt" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffc15e"/><stop offset="1" stop-color="#ff6b45"/></linearGradient>
      <linearGradient id="kd-short" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5a98ff"/><stop offset="1" stop-color="#2c55c9"/></linearGradient>
      <linearGradient id="kd-skin" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffdcbf"/><stop offset="1" stop-color="#f2ae85"/></linearGradient>
    </defs>
    <g transform="translate(60 0)">
      <rect x="78" y="232" width="20" height="46" rx="9" fill="url(#kd-skin)"/><rect x="102" y="232" width="20" height="46" rx="9" fill="url(#kd-skin)"/>
      <rect x="78" y="262" width="20" height="9" fill="#fff"/><rect x="102" y="262" width="20" height="9" fill="#fff"/>
      <path d="M62 281 q0 -12 14 -12 h26 q8 0 8 12 v4 q0 6 -8 6 h-32 q-8 0 -8 -10Z" fill="#fff"/><path d="M62 284 h48 v4 q0 3 -6 3 h-36 q-6 0 -6 -7Z" fill="#ff4d6d"/>
      <path d="M92 281 q0 -12 14 -12 h26 q8 0 8 12 v4 q0 6 -8 6 h-32 q-8 0 -8 -10Z" fill="#fff" transform="translate(16 0)"/><path d="M108 284 h48 v4 q0 3 -6 3 h-36 q-6 0 -6 -7Z" fill="#ff4d6d" transform="translate(0 0)"/>
      <path d="M64 204 H136 L141 246 Q124 252 106 248 L100 232 L94 248 Q76 252 59 246 Z" fill="url(#kd-short)"/>
      <path d="M64 140 Q100 126 136 140 L142 212 Q100 224 58 212 Z" fill="url(#kd-shirt)"/>
      <path d="M72 150 Q86 140 98 146" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="5" stroke-linecap="round"/>
      <path d="M100 166 l4 9 10 1 -8 6 3 10 -9 -6 -9 6 3 -10 -8 -6 10 -1Z" fill="#fff" opacity=".92"/>
      <rect x="90" y="122" width="20" height="22" rx="9" fill="url(#kd-skin)"/>
      <path d="M86 138 Q100 150 114 138 Q100 143 86 138Z" fill="#ff9a5c"/>
      <g class="kid-arm-back">
        <path d="M134 152 L150 170" stroke="url(#kd-shirt)" stroke-width="23" stroke-linecap="round"/>
        <path d="M150 170 L156 204" stroke="url(#kd-skin)" stroke-width="14" stroke-linecap="round"/>
        <circle cx="157" cy="211" r="9" fill="url(#kd-skin)"/>
      </g>
    </g>
  </svg>`,
  arm: `
  <svg class="kid-layer kid-arm" viewBox="0 0 280 300">
    <defs>
      <linearGradient id="kd-shirt2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffc15e"/><stop offset="1" stop-color="#ff6b45"/></linearGradient>
      <linearGradient id="kd-skin2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffdcbf"/><stop offset="1" stop-color="#f2ae85"/></linearGradient>
    </defs>
    <g transform="translate(60 0)">
      <path d="M70 152 L40 150" stroke="url(#kd-shirt2)" stroke-width="25" stroke-linecap="round"/>
      <path d="M46 150 L2 146" stroke="url(#kd-skin2)" stroke-width="15" stroke-linecap="round"/>
      <g class="kid-finger">
        <circle cx="-5" cy="146" r="9.5" fill="url(#kd-skin2)"/>
        <path d="M-9 142 L-34 140" stroke="url(#kd-skin2)" stroke-width="6.6" stroke-linecap="round"/>
        <ellipse cx="-34" cy="140" rx="2.6" ry="2.2" fill="#ffd0c0"/>
        <path d="M-3 141 q4 3 0 8 M-8 143 q3 3 0 7" fill="none" stroke="#d98f68" stroke-width="1.2" stroke-linecap="round"/>
        <circle cx="0" cy="153" r="4.6" fill="url(#kd-skin2)"/>
        <g class="kid-pings" stroke="#ffd23f" stroke-width="2.6" stroke-linecap="round" fill="none">
          <path d="M-46 128 l-8 -6"/><path d="M-50 140 h-10"/><path d="M-46 152 l-8 6"/>
        </g>
      </g>
    </g>
  </svg>`,
  head: `
  <svg class="kid-layer kid-head" viewBox="0 0 280 300">
    <defs>
      <radialGradient id="kd-face" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#ffe6cf"/><stop offset="1" stop-color="#f3b48a"/></radialGradient>
      <linearGradient id="kd-hair" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6a4328"/><stop offset="1" stop-color="#2e1c10"/></linearGradient>
    </defs>
    <g transform="translate(60 0)">
      <circle cx="54" cy="92" r="10" fill="#f3b48a"/><circle cx="54" cy="92" r="5" fill="#e79a78"/>
      <circle cx="146" cy="92" r="10" fill="#f3b48a"/><circle cx="146" cy="92" r="5" fill="#e79a78"/>
      <circle cx="100" cy="88" r="47" fill="url(#kd-face)"/>
      <path d="M52 84 Q48 36 100 34 Q152 36 148 84 Q140 60 120 58 Q100 68 80 56 Q60 62 52 84Z" fill="url(#kd-hair)"/>
      <path d="M94 38 Q98 22 114 28 Q104 32 108 42Z" fill="url(#kd-hair)"/>
      <path d="M66 56 Q80 44 96 46" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="5" stroke-linecap="round"/>
      <ellipse cx="72" cy="110" rx="9" ry="6.5" fill="#ff7f8a" opacity=".45"/><ellipse cx="128" cy="110" rx="9" ry="6.5" fill="#ff7f8a" opacity=".45"/>
      <g class="kid-eyes">
        <g class="kid-eye"><circle cx="84" cy="93" r="10.5" fill="#fff"/><g class="kid-pupil"><circle cx="82" cy="94" r="6" fill="#2a1a10"/><circle cx="80" cy="91.5" r="2.2" fill="#fff"/></g></g>
        <g class="kid-eye"><circle cx="116" cy="93" r="10.5" fill="#fff"/><g class="kid-pupil"><circle cx="114" cy="94" r="6" fill="#2a1a10"/><circle cx="112" cy="91.5" r="2.2" fill="#fff"/></g></g>
      </g>
      <path d="M72 76 Q84 69 95 75" fill="none" stroke="#4a2f1b" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M105 75 Q116 69 128 76" fill="none" stroke="#4a2f1b" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M99 100 Q103 107 97 108" fill="none" stroke="#dc8f6c" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M82 116 Q100 136 118 116 Q100 122 82 116Z" fill="#b8283c"/>
      <path d="M85 117 Q100 121 115 117 L113 120 Q100 123 87 120Z" fill="#fff"/>
      <ellipse cx="100" cy="127.5" rx="7" ry="3.6" fill="#ff7a8c"/>
    </g>
  </svg>`,
};

export function renderStore(zone, site) {
  if (!zone) return;
  const href = safeHref(normUrl(site.social?.store));
  const banner = site.texts?.storeBanner || 'متجري هنا ستجدون كل ما تحبون';
  zone.innerHTML = `
    <div class="store-stage">
      <div class="kid-col">
        <div class="kid-stage tilt-stage" id="kid-stage">
          <div class="kid3d tilt-card" id="kid3d" role="img" aria-label="طفل يشير إلى المتجر">
            ${KID.shadow}${KID.body}${KID.arm}${KID.head}
          </div>
        </div>
      </div>
      <div class="store-col">
        <p class="store-banner"><span>${esc(banner)}</span></p>
        <a class="store-btn" id="store-link" href="${href ? esc(href) : '#'}" ${href ? 'target="_blank" rel="noopener"' : 'data-empty="سيتم إضافة رابط المتجر قريباً"'} aria-label="${esc(banner)}">
          <span class="store-glow" aria-hidden="true"></span>${STORE_SVG}
        </a>
      </div>
    </div>`;

  const stage = zone.querySelector('#kid-stage');
  const card = zone.querySelector('#kid3d');
  attachTilt(stage, card, { max: 15 });

  // The kid's eyes follow the pointer; at rest they look at the store.
  const pupils = [...zone.querySelectorAll('.kid-pupil')];
  const look = (x, y) => pupils.forEach((p) => (p.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`));
  look(-3, 0);
  if (!zone._look) {
    zone._look = true;
    let raf = 0;
    window.addEventListener(
      'pointermove',
      (e) => {
        if (raf) return;
        raf = requestAnimationFrame(() => {
          raf = 0;
          const head = zone.querySelector('.kid-head');
          if (!head) return;
          const r = head.getBoundingClientRect();
          const dx = e.clientX - (r.left + r.width / 2);
          const dy = e.clientY - (r.top + r.height * 0.3);
          const d = Math.hypot(dx, dy) || 1;
          const k = Math.min(1, d / 260);
          look((dx / d) * 4 * k - 1, (dy / d) * 3 * k);
        });
      },
      { passive: true },
    );
  }

  // Tap the kid: he hops happily.
  stage.onclick = () => {
    card.classList.remove('hop');
    void card.offsetWidth;
    card.classList.add('hop');
    setTimeout(() => card.classList.remove('hop'), 1100);
  };
}
