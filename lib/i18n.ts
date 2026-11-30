import type { Light, Paint, Trim, View, Wheel } from "./options";

export const LOCALES = ["en", "ar"] as const;
export type Locale = (typeof LOCALES)[number];

export function isLocale(v: string): v is Locale {
  return (LOCALES as readonly string[]).includes(v);
}

export const DIR: Record<Locale, "ltr" | "rtl"> = { en: "ltr", ar: "rtl" };

export const INQUIRY_URL = "https://iyc.global/";

interface Named {
  name: string;
  note: string;
}

export interface Dict {
  meta: { title: string; description: string; ogAlt: string };
  skip: string;
  brandSub: string;
  demoBadge: string;
  nav: { configure: string; notes: string; process: string; inquire: string; label: string };
  langSwitch: { label: string; target: string };
  hero: { kicker: string; meta: [string, string, string]; headline: string; lede: string };
  viewer: {
    label: string;
    instructions: string;
    hint: string;
    loading: string;
    loadingSize: string;
    fallbackTitle: string;
    fallbackBody: string;
    resetView: string;
    viewsLabel: string;
    error: string;
  };
  views: Record<View, string>;
  steps: { paint: string; wheel: string; trim: string; light: string };
  paints: Record<Paint, Named>;
  wheels: Record<Wheel, Named>;
  trims: Record<Trim, Named>;
  trimNote: string;
  lights: Record<Light, Named>;
  summary: {
    title: string;
    code: string;
    reset: string;
    copy: string;
    copied: string;
    copyFail: string;
    note: string;
    cta: string;
    ctaNote: string;
    showroom: string;
  };
  caption: (p: { paint: string; wheel: string; trim: string; light: string; view: string }) => string;
  notes: {
    kicker: string;
    title: string;
    chapters: { title: string; body: string; cta: string }[];
    proportionsTitle: string;
    proportions: { length: string; wheelbase: string; width: string; height: string };
    proportionsNote: string;
    drawingSide: string;
    drawingPlan: string;
  };
  story: {
    kicker: string;
    title: string;
    lede: string;
    cinematicAlt: string;
    cinematicCaption: string;
    details: { title: string; body: string; alt: string; cta: string }[];
  };
  process: {
    kicker: string;
    title: string;
    steps: { title: string; body: string }[];
    facts: { size: string; tris: string; source: string; sourceValue: string };
  };
  inquiry: { kicker: string; title: string; body: string; cta: string; note: string; current: string };
  footer: { disclaimer: string; assets: string; copyright: string };
  unit: string;
}

const en: Dict = {
  meta: {
    title: "Ostrel ARC-01 — Concept configurator · IYC concept demo",
    description:
      "An interactive 3D configurator for ARC-01, an original concept vehicle by the fictional Ostrel Form Studio. An IYC concept demo, not client work.",
    ogAlt: "The fictional ARC-01 concept coupe rendered on a pale studio floor.",
  },
  skip: "Skip to the configurator",
  brandSub: "Form Studio",
  demoBadge: "IYC concept demo · fictional brand · not client work",
  nav: { configure: "Configurator", notes: "Design notes", process: "Process", inquire: "Inquire", label: "Primary" },
  langSwitch: { label: "Language", target: "العربية" },
  hero: {
    kicker: "N°01 — Concept study",
    meta: ["Digital study model", "Procedural geometry", "Rendered live in your browser"],
    headline: "A study in one continuous line.",
    lede:
      "ARC-01 is a two-seat coupé study drawn as a single line from nose to tail. Orbit it, change its finish, and switch the light — every option below is rendered live on the actual model.",
  },
  viewer: {
    label: "Interactive 3D model of the ARC-01 concept",
    instructions:
      "Drag or use the arrow keys to orbit. Pinch, scroll, or press plus and minus to zoom. Number keys 1 to 6 select a view. Press 0 to reset the view.",
    hint: "Drag to orbit · Pinch / scroll to zoom · Arrows, 1–6, 0",
    loading: "Loading 3D model",
    loadingSize: "2.1 MB",
    fallbackTitle: "3D preview unavailable",
    fallbackBody:
      "This browser could not start WebGL, so you are seeing a still render of the default finish. Every option still works and updates the configuration summary.",
    resetView: "Reset view",
    viewsLabel: "Camera views",
    error: "The 3D model could not be loaded. The still render and all options remain available.",
  },
  views: { threeQuarter: "Three-quarter", profile: "Profile", front: "Front", rear: "Rear", top: "Plan", wheel: "Wheel" },
  steps: { paint: "Paint", wheel: "Wheels", trim: "Trim finish", light: "Lighting" },
  paints: {
    basalt: { name: "Basalt", note: "Metallic graphite" },
    chalk: { name: "Chalk", note: "Solid warm white" },
    oxide: { name: "Oxide", note: "Metallic iron red" },
    fjord: { name: "Fjord", note: "Metallic deep teal" },
    sand: { name: "Sand", note: "Matte mineral" },
  },
  wheels: {
    monolith: { name: "Monolith", note: "Five broad aero blades" },
    vane: { name: "Vane", note: "Ten swept turbine vanes" },
    lattice: { name: "Lattice", note: "Six split twin spokes" },
  },
  trims: {
    graphite: { name: "Graphite", note: "Dark satin metal" },
    bronze: { name: "Bronze", note: "Warm brushed bronze" },
    titanium: { name: "Titanium", note: "Pale titanium" },
  },
  trimNote: "Applies to the window surrounds, door handles, side blades, tail line, diffuser fins, wheels and calipers.",
  lights: {
    studio: { name: "Studio", note: "Neutral cyclorama" },
    dusk: { name: "Dusk", note: "Low warm sun" },
    night: { name: "Night", note: "Light signature on" },
  },
  summary: {
    title: "Your configuration",
    code: "Configuration code",
    reset: "Reset configuration",
    copy: "Copy link",
    copied: "Link copied to clipboard",
    copyFail: "Could not copy — the link is in your address bar",
    note: "A design study. There is no price, no order and no vehicle for sale.",
    cta: "Inquire with IYC",
    ctaNote: "Opens iyc.global in a new tab",
    showroom: "Take it to the showroom",
  },
  caption: ({ paint, wheel, trim, light, view }) =>
    `Showing ARC-01 in ${paint} with ${wheel} wheels and ${trim} trim, ${light} lighting, ${view} view.`,
  notes: {
    kicker: "Design notes",
    title: "Four decisions, one silhouette.",
    chapters: [
      {
        title: "One line",
        body: "A single shoulder crease runs from the nose to the tail lamp. It dips through the door and lifts over the rear haunch, so the volume over each axle grows out of the same line instead of being added on.",
        cta: "See the profile",
      },
      {
        title: "A real glasshouse",
        body: "A raked windshield, frameless side glass ringed by a thin metal surround, and a fastback rear screen sit under a body-colour roof. The surround carries the trim finish.",
        cta: "See it from above",
      },
      {
        title: "Three wheel studies",
        body: "Monolith, Vane and Lattice explore the same envelope three ways: closed, swept and open. All three share one hub and barrel, so the change is pure surface.",
        cta: "Look at the wheel",
      },
      {
        title: "Light signature",
        body: "Front and rear, light is a single horizontal bar that follows the body surface from edge to edge. Switch to night to see it on.",
        cta: "Switch to night",
      },
    ],
    proportionsTitle: "Study proportions",
    proportions: { length: "Length", wheelbase: "Wheelbase", width: "Width", height: "Height" },
    proportionsNote: "Measured from the digital study model. Not a production vehicle or specification.",
    drawingSide: "Side elevation of ARC-01, generated from the same script as the 3D model.",
    drawingPlan: "Plan view of ARC-01 with glasshouse outline and wheel positions.",
  },
  story: {
    kicker: "Studies in light",
    title: "The same model, lit for the camera.",
    lede: "Offline renders of the exact geometry you can orbit above, made in Blender Cycles by the same generator script. They are renders, not photographs.",
    cinematicAlt:
      "ARC-01 in Oxide paint with bronze trim and Lattice wheels, seen from the front three-quarter in a dark studio with its front light line on.",
    cinematicCaption: "Oxide · Bronze · Lattice",
    details: [
      {
        title: "Wheel and brake",
        body: "The Monolith rim sits on a low-profile tyre with a raised rim protector and tread grooves. Behind it, a ventilated, slotted disc and a monoblock caliper that takes the trim finish.",
        alt: "Close-up of the front wheel in Chalk paint with a titanium Monolith rim and pale caliper.",
        cta: "Show this wheel",
      },
      {
        title: "Light line",
        body: "One continuous lamp line crosses the nose over two smoked lens units, then repeats across the tail. Night mode turns both on.",
        alt: "Close-up of the nose in Fjord paint, the white light line lit across two dark lens units.",
        cta: "Show it at night",
      },
      {
        title: "Glasshouse",
        body: "Raked windshield, frameless side glass with a thin metal surround, flush door handles and slim camera pods in place of mirrors.",
        alt: "Close-up of the A-pillar, side glass and camera pod in Basalt paint with a bronze window surround.",
        cta: "Show this finish",
      },
    ],
  },
  process: {
    kicker: "Process",
    title: "How this study was built.",
    steps: [
      {
        title: "Procedural geometry",
        body: "Every surface is generated by a Python script in Blender from a handful of profile curves. No scans, purchased models or reference blueprints.",
      },
      {
        title: "One file, named parts",
        body: "The script exports a single GLB: one body mesh with named paint, glass, trim and lamp materials, and four wheels that each carry all three rim studies. It also writes the drawings and stills on this page.",
      },
      {
        title: "Finished live",
        body: "Paint, trim and light are applied in the browser with physically based materials. The page is readable before the 3D arrives.",
      },
    ],
    facts: { size: "Model file", tris: "Triangles incl. wheel instances", source: "Source", sourceValue: "blender/build_concept.py" },
  },
  inquiry: {
    kicker: "Inquiry",
    title: "Every product has a configuration worth seeing.",
    body: "IYC designs and builds interactive 3D product experiences like this one. Ostrel is fictional; the craft is real.",
    cta: "Start a conversation at iyc.global",
    note: "Opens iyc.global in a new tab. Nothing is submitted from this page.",
    current: "Current configuration",
  },
  footer: {
    disclaimer:
      "Ostrel, ARC-01 and every name on this page are fictional, created by IYC for a concept demonstration. Not affiliated with, endorsed by or modelled on any vehicle manufacturer. No vehicle, price or order exists.",
    assets: "All 3D geometry, drawings and renders are original and generated procedurally. Typefaces: Archivo, IBM Plex Mono and IBM Plex Sans Arabic (SIL Open Font License).",
    copyright: "© 2026 IYC · Concept demo",
  },
  unit: "m",
};

const ar: Dict = {
  meta: {
    title: "أوستريل ARC-01 — أداة تخصيص المفهوم · عرض مفاهيمي من IYC",
    description:
      "أداة تخصيص تفاعلية ثلاثية الأبعاد لـ ARC-01، سيارة مفهومية أصلية من استوديو «أوستريل» الخيالي. عرض مفاهيمي من IYC، وليس عملًا لعميل.",
    ogAlt: "سيارة ARC-01 المفهومية الخيالية على أرضية استوديو فاتحة.",
  },
  skip: "انتقل إلى أداة التخصيص",
  brandSub: "استوديو التصميم",
  demoBadge: "عرض مفاهيمي من IYC · علامة خيالية · ليس عملًا لعميل",
  nav: { configure: "التخصيص", notes: "ملاحظات التصميم", process: "طريقة الصنع", inquire: "استفسر", label: "التنقل الرئيسي" },
  langSwitch: { label: "اللغة", target: "English" },
  hero: {
    kicker: "رقم 01 — دراسة مفهوم",
    meta: ["نموذج دراسة رقمي", "هندسة إجرائية", "يُعرض مباشرةً في متصفحك"],
    headline: "دراسةٌ في خطٍّ واحدٍ متّصل.",
    lede:
      "ARC-01 دراسة لسيارة كوبيه بمقعدين، مرسومة كخطٍّ واحد من المقدمة حتى الذيل. دوّرها، وغيّر لمساتها النهائية، وبدّل الإضاءة — كل خيار أدناه يُعرض مباشرةً على النموذج نفسه.",
  },
  viewer: {
    label: "نموذج تفاعلي ثلاثي الأبعاد لمفهوم ARC-01",
    instructions:
      "اسحب أو استخدم مفاتيح الأسهم للتدوير. قرّب بإصبعين أو بعجلة الفأرة أو بمفتاحي الزائد والناقص. المفاتيح من 1 إلى 6 تختار زاوية العرض، والمفتاح 0 يعيد ضبطها.",
    hint: "اسحب للتدوير · قرّب بإصبعين أو بالعجلة · الأسهم و1–6 و0",
    loading: "جارٍ تحميل النموذج ثلاثي الأبعاد",
    loadingSize: "2.1 ميغابايت",
    fallbackTitle: "المعاينة ثلاثية الأبعاد غير متاحة",
    fallbackBody:
      "تعذّر على هذا المتصفح تشغيل WebGL، لذلك تظهر صورة ثابتة للّون الافتراضي. جميع الخيارات ما زالت تعمل وتحدّث ملخّص التهيئة.",
    resetView: "إعادة ضبط الزاوية",
    viewsLabel: "زوايا الكاميرا",
    error: "تعذّر تحميل النموذج ثلاثي الأبعاد. الصورة الثابتة وجميع الخيارات ما زالت متاحة.",
  },
  views: { threeQuarter: "ثلاثة أرباع", profile: "جانبي", front: "أمامي", rear: "خلفي", top: "علوي", wheel: "العجلة" },
  steps: { paint: "الطلاء", wheel: "العجلات", trim: "التشطيب المعدني", light: "الإضاءة" },
  paints: {
    basalt: { name: "بازلت", note: "رمادي غرافيتي معدني" },
    chalk: { name: "طباشير", note: "أبيض دافئ مُصمت" },
    oxide: { name: "أكسيد", note: "أحمر حديدي معدني" },
    fjord: { name: "فيورد", note: "أزرق مخضرّ داكن معدني" },
    sand: { name: "رمل", note: "ترابي مطفأ" },
  },
  wheels: {
    monolith: { name: "الكتلة", note: "خمس شفرات انسيابية عريضة" },
    vane: { name: "الريشة", note: "عشر ريش توربينية مائلة" },
    lattice: { name: "الشبكة", note: "ستة أذرع مزدوجة مشقوقة" },
  },
  trims: {
    graphite: { name: "غرافيت", note: "معدن ساتان داكن" },
    bronze: { name: "برونز", note: "برونز مصقول دافئ" },
    titanium: { name: "تيتانيوم", note: "تيتانيوم فاتح" },
  },
  trimNote: "يُطبَّق على إطارات النوافذ، ومقابض الأبواب، والشفرات الجانبية، وخطّ الذيل، وزعانف الناشر الخلفي، والعجلات، والمكابح.",
  lights: {
    studio: { name: "استوديو", note: "خلفية محايدة" },
    dusk: { name: "غسق", note: "شمس منخفضة دافئة" },
    night: { name: "ليل", note: "توقيع الإضاءة مُفعَّل" },
  },
  summary: {
    title: "تهيئتك",
    code: "رمز التهيئة",
    reset: "إعادة ضبط التهيئة",
    copy: "نسخ الرابط",
    copied: "تم نسخ الرابط",
    copyFail: "تعذّر النسخ — الرابط في شريط العنوان",
    note: "هذه دراسة تصميمية. لا يوجد سعر ولا طلب شراء ولا سيارة معروضة للبيع.",
    cta: "استفسر لدى IYC",
    ctaNote: "يفتح iyc.global في علامة تبويب جديدة",
    showroom: "انقلها إلى صالة العرض",
  },
  caption: ({ paint, wheel, trim, light, view }) =>
    `يظهر ARC-01 بطلاء ${paint} مع عجلات ${wheel} وتشطيب ${trim}، بإضاءة ${light}، من زاوية ${view}.`,
  notes: {
    kicker: "ملاحظات التصميم",
    title: "أربعة قرارات، وهيئة واحدة.",
    chapters: [
      {
        title: "خطّ واحد",
        body: "يمتدّ خطّ كتفٍ واحد من المقدمة حتى مصباح الذيل. ينخفض عند الباب ثم يرتفع فوق الكتف الخلفي، فتنمو الكتلة فوق كلّ محور من الخطّ نفسه بدل أن تُضاف إليه.",
        cta: "شاهد المنظر الجانبي",
      },
      {
        title: "مقصورة زجاجية حقيقية",
        body: "زجاج أمامي مائل، وزجاج جانبي بلا إطار يحيط به إطار معدني رفيع، وزجاج خلفي منحدر، كلّها تحت سقف بلون الهيكل. يحمل الإطار لون التشطيب.",
        cta: "شاهدها من الأعلى",
      },
      {
        title: "ثلاث دراسات للعجلات",
        body: "الكتلة والريشة والشبكة تستكشف الغلاف نفسه بثلاث طرق: مغلقة، ومائلة، ومفتوحة. تتشارك الثلاث المحور والإطار ذاتهما، فيبقى الاختلاف في السطح وحده.",
        cta: "انظر إلى العجلة",
      },
      {
        title: "توقيع الإضاءة",
        body: "في الأمام والخلف، الضوء شريط أفقي واحد يتبع سطح الهيكل من طرفٍ إلى طرف. انتقل إلى الوضع الليلي لتراه مضاءً.",
        cta: "انتقل إلى الليل",
      },
    ],
    proportionsTitle: "أبعاد الدراسة",
    proportions: { length: "الطول", wheelbase: "قاعدة العجلات", width: "العرض", height: "الارتفاع" },
    proportionsNote: "مقيسة من نموذج الدراسة الرقمي، وليست مواصفات لمركبة إنتاجية.",
    drawingSide: "منظر جانبي لـ ARC-01، مولَّد من النص البرمجي نفسه الذي أنتج النموذج ثلاثي الأبعاد.",
    drawingPlan: "منظر علوي لـ ARC-01 يُظهر حدود المقصورة الزجاجية ومواضع العجلات.",
  },
  story: {
    kicker: "دراسات في الضوء",
    title: "النموذج نفسه، مُضاءً للكاميرا.",
    lede: "صور مُصيَّرة مسبقًا للهندسة ذاتها التي يمكنك تدويرها في الأعلى، أنتجها النص البرمجي نفسه في Blender Cycles. إنها صور مُصيَّرة، وليست صورًا فوتوغرافية.",
    cinematicAlt:
      "ARC-01 بطلاء أكسيد مع تشطيب برونزي وعجلات الشبكة، من زاوية أمامية مائلة في استوديو داكن، وخطّ الإضاءة الأمامي مُضاء.",
    cinematicCaption: "أكسيد · برونز · الشبكة",
    details: [
      {
        title: "العجلة والمكابح",
        body: "يرتكز إطار «الكتلة» على إطار مطاطي منخفض بحافة حماية بارزة وأخاديد في المداس. خلفه قرص مهوّى ومحزّز، وملقط مكابح أحادي الكتلة يأخذ لون التشطيب.",
        alt: "لقطة قريبة للعجلة الأمامية بطلاء طباشير مع إطار «الكتلة» بتشطيب تيتانيوم وملقط فاتح.",
        cta: "اعرض هذه العجلة",
      },
      {
        title: "خطّ الضوء",
        body: "خطّ مصباح واحد متّصل يعبر المقدمة فوق وحدتي عدسات معتّمتين، ثم يتكرّر عبر الذيل. الوضع الليلي يضيء الاثنين.",
        alt: "لقطة قريبة للمقدمة بطلاء فيورد، وخطّ الضوء الأبيض مضاء فوق وحدتي عدسات داكنتين.",
        cta: "اعرضه ليلًا",
      },
      {
        title: "المقصورة الزجاجية",
        body: "زجاج أمامي مائل، وزجاج جانبي بلا إطار يحيط به إطار معدني رفيع، ومقابض أبواب مسطّحة، وكاميرات جانبية نحيلة بدل المرايا.",
        alt: "لقطة قريبة للعمود الأمامي والزجاج الجانبي وكاميرا جانبية بطلاء بازلت مع إطار نوافذ برونزي.",
        cta: "اعرض هذا التشطيب",
      },
    ],
  },
  process: {
    kicker: "طريقة الصنع",
    title: "كيف صُنعت هذه الدراسة.",
    steps: [
      {
        title: "هندسة إجرائية",
        body: "كل سطح يولّده نصّ برمجي بلغة Python داخل Blender انطلاقًا من عدد قليل من منحنيات المقاطع. لا مسح ضوئي، ولا نماذج مشتراة، ولا مخططات مرجعية.",
      },
      {
        title: "ملف واحد وأجزاء مسمّاة",
        body: "يصدّر النص ملف GLB واحدًا: هيكل واحد بمواد مسمّاة للطلاء والزجاج والتشطيب والمصابيح، وأربع عجلات تحمل كلٌّ منها دراسات الإطارات الثلاث. ويكتب أيضًا الرسومات والصور الثابتة في هذه الصفحة.",
      },
      {
        title: "اللمسة الأخيرة مباشرةً",
        body: "يُطبَّق الطلاء والتشطيب والإضاءة في المتصفح بمواد فيزيائية. الصفحة مقروءة قبل وصول النموذج ثلاثي الأبعاد.",
      },
    ],
    facts: { size: "حجم ملف النموذج", tris: "عدد المثلثات مع نسخ العجلات", source: "المصدر", sourceValue: "blender/build_concept.py" },
  },
  inquiry: {
    kicker: "استفسار",
    title: "لكلّ منتج تهيئةٌ تستحقّ أن تُرى.",
    body: "تصمّم IYC وتبني تجارب منتجات تفاعلية ثلاثية الأبعاد مثل هذه. «أوستريل» علامة خيالية؛ أمّا الحِرفة فحقيقية.",
    cta: "ابدأ محادثة على iyc.global",
    note: "يفتح iyc.global في علامة تبويب جديدة. لا يُرسَل أي شيء من هذه الصفحة.",
    current: "التهيئة الحالية",
  },
  footer: {
    disclaimer:
      "«أوستريل» و ARC-01 وكل الأسماء في هذه الصفحة خيالية، أنشأتها IYC لعرض مفاهيمي. لا علاقة لها بأي شركة مصنّعة للسيارات ولا تحاكي تصميمها. لا توجد سيارة ولا سعر ولا طلب شراء.",
    assets: "جميع النماذج ثلاثية الأبعاد والرسومات والصور أصلية ومولّدة إجرائيًا. الخطوط: Archivo و IBM Plex Mono و IBM Plex Sans Arabic (رخصة SIL المفتوحة للخطوط).",
    copyright: "© 2026 IYC · عرض مفاهيمي",
  },
  unit: "م",
};

export const DICTS: Record<Locale, Dict> = { en, ar };
