// Seed content for the site. Used by the API when storage (Cloudflare KV)
// is still empty, and by the browser as an offline fallback. Everything here is editable
// from the hidden admin dashboard.

export const SECTION_KEYS = ['about', 'diaries', 'memories', 'hobbies', 'works', 'videos'];

export const DEFAULT_SITE = {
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
