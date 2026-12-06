#!/usr/bin/env node

/**
 * Reorganized Portfolio Seeding Script for Evoless (Supabase)
 *
 * Merges BOTH Google Drive folders (61 videos + 51 unique archive videos = 111 unique Drive IDs),
 * preserves existing settings/services/experiences/education/skills/languages and rich case studies,
 * eliminates mixed client folders, keeps 4 clean categories (Educational, E-commerce, Motion Graphics, Shorts),
 * sets 1 Best One (featured: true) per folder, and keeps all WIP/test/backup copies as published: false drafts.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createClient } from '@supabase/supabase-js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const ENV_LOCAL_PATH = path.join(ROOT_DIR, '.env.local');
const LOCAL_STORE_PATH = path.join(ROOT_DIR, 'data', 'portfolio-store.json');

function loadEnvLocal() {
  if (!fs.existsSync(ENV_LOCAL_PATH)) {
    throw new Error('.env.local not found');
  }
  const lines = fs.readFileSync(ENV_LOCAL_PATH, 'utf-8').split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx !== -1) {
      const key = line.slice(0, eqIdx).trim();
      let val = line.slice(eqIdx + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
  }
}

loadEnvLocal();

const supabaseUrl = process.env.SUPABASE_URL?.trim();
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

if (!supabaseUrl || !serviceRoleKey) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { persistSession: false },
});

const baseStore = JSON.parse(fs.readFileSync(LOCAL_STORE_PATH, 'utf-8'));

// =====================================================================
// 1. FIVE ACTIVE PILLAR CATEGORIES (+ "ALL" TAB = 6 TOP-LEVEL TABS)
// =====================================================================
const CATEGORIES = [
  { id: 'e-commerce', slug: 'e-commerce', name: { en: 'E-commerce', fr: 'E-commerce', ar: 'التجارة الإلكترونية' }, order: 1 },
  { id: 'educational', slug: 'educational', name: { en: 'Educational', fr: 'Éducatif', ar: 'تعليمي' }, order: 2 },
  { id: 'shorts', slug: 'shorts', name: { en: 'Shorts', fr: 'Shorts', ar: 'شورتس' }, order: 3 },
  { id: 'long', slug: 'long', name: { en: 'Long', fr: 'Long Format', ar: 'فيديوهات طويلة' }, order: 4 },
  { id: 'motion-graphics', slug: 'motion-graphics', name: { en: 'Motion Graphics', fr: 'Motion Design', ar: 'موشن جرافيك' }, order: 5 },
];

// =====================================================================
// 1B. FOUR OUTCOME-FOCUSED CAPABILITY PILLARS ("WHAT I DELIVER")
// =====================================================================
const SERVICES = [
  {
    id: 'service-direct-response',
    slug: 'direct-response-ads',
    title: {
      en: 'Direct-Response Ads',
      fr: 'Publicités Direct-Response',
      ar: 'إعلانات الأداء والمبيعات المباشرة',
    },
    tagline: {
      en: 'Scroll-stopping Meta, TikTok & e-commerce spots built to lower CPA.',
      fr: 'Publicités Meta, TikTok et e-commerce pensées pour réduire le CPA.',
      ar: 'إعلانات تجارية لمتاجر التجارة الإلكترونية ومنصات Meta وTikTok لخفض تكلفة الاكتساب.',
    },
    description: {
      en: 'High-CTR commercial editing engineered around 0–3s hook testing, problem-solution pacing, animated offer callouts, and persuasive sound design.',
      fr: 'Montage publicitaire haute performance construit autour d’accroches 0–3s testées, démonstrations produit et habillage sonore immersif.',
      ar: 'مونتاج إعلاني مدروس يرتكز على خطافات افتتاحية قوية في الثواني الثلاث الأولى، تسلسل واضح للمشكلة والحل، ومؤثرات صوتية ترفع نسب النقر والشراء.',
    },
    deliverables: {
      en: [
        'Multi-hook A/B testing cut variations',
        'Kinetic typography & offer callout motion',
        'Crisp foley accents & vocal ducking mix',
        'Conversion-calibrated 9:16 social exports',
      ],
      fr: [
        'Déclinaisons multi-accroches pour A/B testing',
        'Typographie cinétique & mise en valeur produit',
        'Sound design percutant & mixage vocal',
        'Exports 9:16 optimisés Meta & TikTok Ads',
      ],
      ar: [
        'نسخ متعددة باختبارات خطافات افتتاحية (A/B Hooks)',
        'نصوص متحركة وإبراز العروض والمزايا البيعية',
        'هندسة صوتية احترافية ومؤثرات انتقالية متقنة',
        'تصدير عمودي 9:16 مهيأ لإعلانات السوشيال ميديا',
      ],
    },
    tools: ['Premiere Pro', 'After Effects', 'CapCut Pro'],
    highlight: {
      en: '100k+ organic views & proven ROAS focus',
      fr: '100k+ vues organiques prouvées',
      ar: 'أكثر من 100 ألف مشاهدة عضوية موثقة',
    },
    order: 1,
  },
  {
    id: 'service-authority-reels',
    slug: 'authority-medical-reels',
    title: {
      en: 'Authority & Medical Reels',
      fr: 'Capsules Autorité & Médicales',
      ar: 'ريلز القيادة والعيادات الطبية',
    },
    tagline: {
      en: 'Executive talking-head series for clinicians, educators & creators.',
      fr: 'Séries face caméra pour médecins, experts et créateurs exigeants.',
      ar: 'سلاسل فيديو عمودية للأطباء، الخبراء، وصناع المحتوى لبناء الموثوقية والانتشار.',
    },
    description: {
      en: 'Retention-focused vertical storytelling turning raw studio footage into authoritative, credible, and binge-worthy social series.',
      fr: 'Montage vertical à haute rétention transformant vos rushs studio en séries crédibles et fluides.',
      ar: 'سرد بصري عالي الاستبقاء يحوّل التصوير المباشر إلى حلقات جذابة تحافظ على رصانة المتحدث وثقة الجمهور.',
    },
    deliverables: {
      en: [
        'Tight dead-air removal with natural cadence',
        'On-brand clean typography & subtitles',
        'Studio noise reduction & broadcast EQ',
        'Consistent multi-episode visual identity',
      ],
      fr: [
        'Élagage précis sans casser le naturel du discours',
        'Sous-titrage sobre et aligné à la marque',
        'Nettoyage audio & égalisation studio',
        'Cohérence colorimétrique multi-épisodes',
      ],
      ar: [
        'إزالة السكتات بإيقاع متدفق يحافظ على عفوية الإلقاء',
        'عناوين وترجمة بصرية أنيقة متسقة مع الهوية',
        'تنقية الصوت ومعالجته بجودة استوديو صافية',
        'توحيد الهوية اللونية والبصرية لجميع الحلقات',
      ],
    },
    tools: ['Premiere Pro', 'Audition', 'After Effects'],
    highlight: {
      en: 'Built for watch-time & audience trust',
      fr: 'Conçu pour la rétention & la confiance',
      ar: 'مصمم لتعزيز الثقة ومدة المشاهدة',
    },
    order: 2,
  },
  {
    id: 'service-motion-graphics',
    slug: 'motion-graphics',
    title: {
      en: 'Motion Graphics',
      fr: 'Motion Design & UI',
      ar: 'الموشن جرافيك وتحريك الواجهات',
    },
    tagline: {
      en: 'Bespoke After Effects character animation, UI mockups & kinetic visuals.',
      fr: 'Animation vectorielle After Effects, interfaces UI et typographie cinétique.',
      ar: 'تحريك الشخصيات والواجهات التفاعلية والخطوط الحركية عبر After Effects.',
    },
    description: {
      en: 'Technical explainers, interactive glass UI showcases, and custom visual compositing that clarify complex products and elevate perceived value.',
      fr: 'Explainers techniques, démonstrations UI 3D et habillages visuels sur mesure pour valoriser votre produit.',
      ar: 'فيديوهات توضيحية تقنية، استعراض واجهات UI ثلاثية الأبعاد، وتركيب بصري يبسّط الأفكار المعقدة ويرفع القيمة الإدراكية لعلامتك.',
    },
    deliverables: {
      en: [
        'Vector character animation & custom rigging',
        '3D glass card UI & product explainers',
        'Speed ramps, glow & motion compositing',
        'Scalable brand motion kits & overlays',
      ],
      fr: [
        'Animation vectorielle et scènes illustrées',
        'Interfaces UI 3D & explainers techniques',
        'Speed ramps & compositing After Effects',
        'Titres animés et packs graphiques dédiés',
      ],
      ar: [
        'تحريك الرسوم المتجهة (Vector Animation) والمشاهد التوضيحية',
        'تحريك بطاقات الواجهات ثلاثية الأبعاد (3D UI)',
        'خدع بصرية ودمج احترافي على After Effects',
        'قوالب وعناصر جرافيك حركية مخصصة للعلامة',
      ],
    },
    tools: ['After Effects', 'Illustrator', 'Photoshop'],
    highlight: {
      en: 'Studio-grade custom keyframing',
      fr: 'Animation sur-mesure image par image',
      ar: 'تحريك يدوي دقيق بمعايير الاستوديوهات',
    },
    order: 3,
  },
  {
    id: 'service-long-form',
    slug: 'long-form-storytelling',
    title: {
      en: 'Long-Form Storytelling',
      fr: 'Storytelling Long Format',
      ar: 'السرد الطويل والأفلام الوثائقية',
    },
    tagline: {
      en: 'Widescreen 16:9 documentaries, broadcast TV segments & YouTube narratives.',
      fr: 'Documentaires 16:9, sujets TV broadcast et récits YouTube structurés.',
      ar: 'أفلام وثائقية 16:9، تقارير تلفزيونية، ومونتاج يوتيوب متكامل السرد.',
    },
    description: {
      en: 'End-to-end narrative assembly, multi-cam synchronization, documentary pacing, and color grading tailored for widescreen cinema viewing.',
      fr: 'Montage narratif intégral, synchronisation multi-caméras, rythme documentaire et étalonnage grand format 16:9.',
      ar: 'بناء سردي متكامل من فرز اللقطات ومزامنة الكاميرات المتعددة إلى الإيقاع الوثائقي والتلوين السينمائي للشاشة العريضة.',
    },
    deliverables: {
      en: [
        'Multi-camera studio & field sync assembly',
        'Editorial storytelling & pacing architecture',
        'Broadcast lower-thirds & scene transitions',
        'Multi-track audio mix & widescreen finish',
      ],
      fr: [
        'Synchronisation multi-caméras studio & terrain',
        'Architecture narrative et gestion du rythme',
        'Habillage antenne & synthés broadcast',
        'Mixage audio multi-pistes & rendu 16:9',
      ],
      ar: [
        'مزامنة متعددة الكاميرات للاستوديو والتصوير الميداني',
        'هيكلة السرد القصصي وضبط الإيقاع التحريري',
        'عناوين شريطية وانتقالات تلفزيونية احترافية',
        'مكساج صوتي متعدد المسارات وإخراج 16:9 سينمائي',
      ],
    },
    tools: ['Premiere Pro', 'DaVinci Resolve', 'Audition'],
    highlight: {
      en: 'Broadcast & documentary precision',
      fr: 'Précision documentaire & TV broadcast',
      ar: 'دقة وثائقية ومعايير بث تلفزيوني',
    },
    order: 4,
  },
];

// =====================================================================
// 2. DEDICATED CLIENT & SERIES FOLDERS (+ SHORTS FOR ONE-OFFS ONLY)
// =====================================================================
const FOLDERS = [
  // E-commerce Folders
  {
    id: 'tucoso',
    slug: 'tucoso',
    name: { en: 'TUCOSO', fr: 'TUCOSO', ar: 'TUCOSO — توكوسو' },
    description: {
      en: 'E-commerce — High-CTR direct-response commercials and paid social ad creatives.',
      fr: 'E-commerce — Publicités haute conversion et créatives d’acquisition.',
      ar: 'التجارة الإلكترونية — إعلانات بيع مباشر مصممة لتحقيق أعلى معدل نقر ومبيعات.',
    },
    order: 1,
  },
  {
    id: 'mama-rahik-commercial',
    slug: 'mama-rahik-commercial',
    name: { en: 'Mama Rahik — Commercial Spots', fr: 'Mama Rahik — Spots Publicitaires', ar: 'Mama Rahik — إعلانات تجارية' },
    description: {
      en: 'E-commerce — Flagship product launch spots surpassing 100k+ organic views.',
      fr: 'E-commerce — Campagne produit phare ayant dépassé 100 000 vues organiques.',
      ar: 'التجارة الإلكترونية — حملة إطلاق حققت أكثر من 100 ألف مشاهدة عضوية.',
    },
    order: 2,
  },
  {
    id: 'naza-agency',
    slug: 'naza-agency',
    name: { en: 'Naza Agency', fr: 'Naza Agency', ar: 'Naza Agency — وكالة نازا' },
    description: {
      en: 'E-commerce — Direct-response agency creative variations with kinetic Arabic captions.',
      fr: 'E-commerce — Créatives d’agence orientées performance avec titrages cinétiques.',
      ar: 'التجارة الإلكترونية — تصاميم إعلانية إبداعية لوكالة نازا مع نصوص عربية حركية.',
    },
    order: 3,
  },
  {
    id: 'ajial-residences',
    slug: 'ajial-residences',
    name: { en: 'Ajial Résidences', fr: 'Ajial Résidences', ar: 'Ajial Résidences — إقامات أجيال' },
    description: {
      en: 'E-commerce & Real Estate — Vertical architectural campaign stories and lifestyle showcases.',
      fr: 'E-commerce & Immobilier — Stories verticales architecturales et campagnes promotionnelles.',
      ar: 'العقارات والترويج — فيديوهات معمارية عمودية واستعراضات سكنية عصرية.',
    },
    order: 4,
  },

  // Educational Folders
  {
    id: 'dr-zyad-laftimi',
    slug: 'dr-zyad-laftimi',
    name: { en: 'Dr. Zyad Laftimi', fr: 'Dr. Zyad Laftimi', ar: 'د. زياد لفطيمي — طب العيون' },
    description: {
      en: 'Educational — Ophthalmology and eye-care awareness series crafted for clinic patient trust.',
      fr: 'Éducatif — Série de capsules médicales en ophtalmologie pour sensibiliser les patients.',
      ar: 'تعليمي طبي — سلسلة كبسولات توعوية في طب العيون لتعزيز ثقة المرضى.',
    },
    order: 5,
  },
  {
    id: 'laalaj-series',
    slug: 'laalaj-series',
    name: { en: 'Laalaj (Series)', fr: 'Laalaj (Série)', ar: 'Laalaj — سلسلة لعلاج' },
    description: {
      en: 'Educational — Studio talking-head creator education series built for mobile retention.',
      fr: 'Éducatif — Série studio face caméra conçue pour la rétention sociale.',
      ar: 'تعليمي — سلسلة حلقات استوديو بإيقاع مدروس للاحتفاظ بالمشاهدين.',
    },
    order: 6,
  },
  {
    id: 'dr-taymya',
    slug: 'dr-taymya',
    name: { en: 'Dr. Taymya', fr: 'Dr. Taymya', ar: 'د. تيمية — كبسولات صحية' },
    description: {
      en: 'Educational — Approachable healthcare insights translated into brisk social explainers.',
      fr: 'Éducatif — Conseils santé vulgarisés en formats courts clairs et dynamiques.',
      ar: 'تعليمي طبي — إرشادات صحية مبسطة في مقاطع قصيرة واضحة الإيقاع.',
    },
    order: 7,
  },
  {
    id: 'allo-rahik-podcast',
    slug: 'allo-rahik-podcast',
    name: { en: 'Allo Rahik & Podcast', fr: 'Allo Rahik & Podcast', ar: 'ألو رحيق وبودكاست الاستوديو' },
    description: {
      en: 'Educational — Conversational call-in episodes and studio podcast highlights.',
      fr: 'Éducatif — Extraits de podcast studio et épisodes conversationnels.',
      ar: 'تعليمي وحواري — مقتطفات بودكاست الاستوديو وحلقات تفاعلية متكاملة.',
    },
    order: 8,
  },
  {
    id: 'les-recettes-rahik',
    slug: 'les-recettes-rahik',
    name: { en: 'Les Recettes Rahik', fr: 'Les Recettes Rahik', ar: 'وصفات رحيق — Les Recettes' },
    description: {
      en: 'Educational — Instructional recipe episodes with warm color grading and tactile sound.',
      fr: 'Éducatif — Épisodes recettes guidés avec étalonnage chaleureux et mixage soigné.',
      ar: 'تعليمي — حلقات وصفات تطبيقية بمعالجة لونية دافئة وهندسة صوتية متقنة.',
    },
    order: 9,
  },
  {
    id: 'mama-rahik-jeux-de-role',
    slug: 'mama-rahik-jeux-de-role',
    name: { en: 'Mama Rahik — Jeux de Rôle', fr: 'Mama Rahik — Jeux de Rôle', ar: 'Mama Rahik — مشاهد تمثيلية' },
    description: {
      en: 'Educational — Comedic roleplay scenarios illustrating everyday audience lessons.',
      fr: 'Éducatif — Mises en scène interactives et sketches pédagogiques rythmés.',
      ar: 'تعليمي تفاعلي — مواقف تمثيلية سريعة الإيقاع توصل النصائح بأسلوب مشوق.',
    },
    order: 10,
  },
  {
    id: 'voyage-abdelouahed',
    slug: 'voyage-abdelouahed',
    name: { en: 'Voyage Abdelouahed', fr: 'Voyage Abdelouahed', ar: 'Voyage Abdelouahed — رحلات وثقافة' },
    description: {
      en: 'Educational — Cultural & travel storytelling enhanced with visual AI and narrative pacing.',
      fr: 'Éducatif — Récits de voyage et culture enrichis visuellement.',
      ar: 'تعليمي — قصص سفر وثقافة معززة بالمؤثرات البصرية والذكاء الاصطناعي.',
    },
    order: 11,
  },
  // Long (16:9 Widescreen Showcase Folders)
  {
    id: 'lionsgeek-broadcast',
    slug: 'lionsgeek-broadcast',
    name: { en: 'LionsGeek — Broadcast & Documentary', fr: 'LionsGeek — Journal TV & Documentaire', ar: 'LionsGeek — نشرات وتقارير وثائقية 16:9' },
    description: {
      en: 'Long (16:9) — Widescreen broadcast news segments, studio duplexes, and documentary editing.',
      fr: 'Long (16:9) — Sujets TV grand format 16:9, duplex studio et documentaires LionsGeek.',
      ar: 'فيديوهات طويلة 16:9 — تقارير إخبارية، ربط استوديو مباشر، وأفلام وثائقية.',
    },
    order: 12,
  },
  {
    id: 'widescreen-showcases',
    slug: 'widescreen-showcases',
    name: { en: 'Commercial & UI Widescreen (16:9)', fr: 'Campagnes & UI Grand Format (16:9)', ar: 'إعلانات وعروض واجهات عريضة 16:9' },
    description: {
      en: 'Long (16:9) — Horizon-wide commercial spots and 3D interactive UI showcases.',
      fr: 'Long (16:9) — Films publicitaires grand format et présentations Motion UI 16:9.',
      ar: 'فيديوهات طويلة 16:9 — إعلانات تجارية عريضة وعروض motion UI ثلاثية الأبعاد.',
    },
    order: 13,
  },

  // Educational: Mindset Podcast
  {
    id: 'mindset-podcast',
    slug: 'mindset-podcast',
    name: { en: 'Mindset Podcast Clips', fr: 'Clips Podcast Mindset', ar: 'مقتطفات بودكاست التطوير الذاتي' },
    description: {
      en: 'Educational — Long-form podcast moments distilled into high-impact vertical shorts.',
      fr: 'Éducatif — Moments clés de podcast structurés pour l’impact vertical.',
      ar: 'تعليمي — أبرز لحظات البودكاست المحولة إلى مقاطع عمودية عالية التأثير.',
    },
    order: 14,
  },

  // Motion Graphics Folders (9:16 Pure)
  {
    id: 'laalaj-motion-ae',
    slug: 'laalaj-motion-ae',
    name: { en: 'Laalaj — Motion & AE', fr: 'Laalaj — Motion & After Effects', ar: 'Laalaj — موشن وتأثيرات After Effects' },
    description: {
      en: 'Motion Graphics — After Effects kinetic callouts, compositing accents, and speed-ramped edits.',
      fr: 'Motion Design — Habillages cinétiques et effets visuels sur After Effects.',
      ar: 'موشن جرافيك — إضافات بصرية وتأثيرات حركة متقنة عبر After Effects.',
    },
    order: 15,
  },
  {
    id: 'after-effects-explainers',
    slug: 'after-effects-explainers',
    name: { en: 'After Effects & UI Explainers', fr: 'Explainers After Effects & UI', ar: 'شروحات تقنية وتحريك شخصيات After Effects' },
    description: {
      en: 'Motion Graphics — Vertical vector character animation, coding visuals, and technical explainers.',
      fr: 'Motion Design — Animation vectorielle verticale, séquences code et explainers techniques.',
      ar: 'موشن جرافيك — تحريك شخصيات متجهة، رسوم تقنية، وفيديوهات شرح تفاعلية.',
    },
    order: 16,
  },

  // Standalone Single/One-Offs Folder (Strict Rule: 1-video standalone 9:16 projects only)
  {
    id: 'shorts',
    slug: 'shorts',
    name: { en: 'Shorts', fr: 'Shorts (Projets Indépendants)', ar: 'شورتس — مشاريع فردية مستقلة' },
    description: {
      en: 'Standalone 9:16 one-off vertical cuts across commercial promos, clinic capsules, VFX reels, and creator edits.',
      fr: 'Projets indépendants 9:16 à vidéo unique : promos, santé, VFX et formats courts créateurs.',
      ar: 'مقاطع 9:16 فردية مستقلة تشمل الإعلانات السريعة، الطب، المؤثرات البصرية، ومحتوى المبدعين.',
    },
    order: 17,
  },
];

let orderSeq = 1;

function makeProject({
  id,
  slug,
  titleEn,
  titleFr,
  descEn,
  descFr,
  folderId,
  category,
  client,
  aspectRatio = '9:16',
  roleEn = 'Video Editor',
  roleFr = 'Monteur Vidéo',
  software = ['Adobe Premiere Pro', 'Adobe After Effects'],
  tags = [],
  driveId,
  published = true,
  featured = false,
}) {
  const formatLabel =
    aspectRatio === '16:9'
      ? '16:9 Widescreen HD/4K (1920x1080)'
      : '9:16 Vertical Reel (1080x1920)';

  const categories = [category];

  return {
    id,
    slug,
    title: { en: titleEn, fr: titleFr || titleEn },
    shortDescription: { en: descEn, fr: descFr || descEn },
    categories,
    folderId,
    tags,
    year: '2026',
    client,
    role: { en: roleEn, fr: roleFr },
    format: formatLabel,
    aspectRatio,
    software,
    thumbnail: `https://drive.google.com/thumbnail?id=${driveId}&sz=w1280`,
    previewVideo: '',
    videoProvider: 'googledrive',
    videoUrl: `https://drive.google.com/file/d/${driveId}/preview`,
    brief: { en: descEn, fr: descFr || descEn },
    creativeApproach: {},
    breakdowns: [],
    results: { metrics: [], description: { en: '', fr: '' } },
    editorsNotes: { note: { en: '', fr: '' }, detailThatMatters: { en: '', fr: '' } },
    featured,
    published,
    order: orderSeq++,
  };
}

// =====================================================================
// 3. PRESERVED CASE STUDIES + DEDICATED FOLDER PROJECTS
// =====================================================================
const baseProjectsMap = new Map((baseStore.projects || []).map((p) => [p.id, p]));

// Upgrade project-1 (MAMA RAHIK V1) -> Mama Rahik Commercial Spots (Best One)
const richMamaRahik = {
  ...baseProjectsMap.get('project-1'),
  folderId: 'mama-rahik-commercial',
  categories: ['e-commerce'],
  thumbnail: 'https://drive.google.com/thumbnail?id=1V1lwUS2SwUfSl_o9buqnsVHLwR7vYA4_&sz=w1280',
  videoProvider: 'googledrive',
  videoUrl: 'https://drive.google.com/file/d/1V1lwUS2SwUfSl_o9buqnsVHLwR7vYA4_/preview',
  published: true,
  featured: true,
};

// Upgrade project-4 (CastingVoixoff.mp4: ID 1ko_T2S4WkLI7a_OgT8eYMnF5Hf6sId7v) -> Standalone Shorts (Best One!)
const richCastingVoixOff = {
  ...baseProjectsMap.get('project-4'),
  folderId: 'shorts',
  categories: ['shorts'],
  thumbnail: 'https://drive.google.com/thumbnail?id=1ko_T2S4WkLI7a_OgT8eYMnF5Hf6sId7v&sz=w1280',
  videoProvider: 'googledrive',
  videoUrl: 'https://drive.google.com/file/d/1ko_T2S4WkLI7a_OgT8eYMnF5Hf6sId7v/preview',
  published: true,
  featured: true,
};

const allProjects = [
  // ---------- 1. TUCOSO (E-commerce) ----------
  makeProject({
    id: 'drive-tucoso-7',
    slug: 'tucoso-conversion-ad-07',
    titleEn: 'TUCOSO — Conversion Ad Cut #7',
    titleFr: 'TUCOSO — Publicité E-commerce #7',
    descEn: 'Flagship high-CTR vertical e-commerce spot combining an immediate scroll-stopping hook, crisp audio ducking, and direct conversion pacing.',
    descFr: 'Spot e-commerce vertical phare à fort CTR combinant accroche immédiate et rythme orienté conversion.',
    folderId: 'tucoso',
    category: 'e-commerce',
    client: 'TUCOSO / Stay in Media',
    roleEn: 'Performance Video Editor',
    roleFr: 'Monteur Vidéo Performance',
    software: ['Adobe Premiere Pro', 'Adobe After Effects', 'CapCut'],
    tags: ['E-commerce', 'Direct Response', 'TUCOSO', 'High CTR'],
    driveId: '1OD09CmWx3rF4gZIHLLY-GQ9koF_AesCE',
    featured: true,
  }),
  makeProject({
    id: 'drive-tucoso-1',
    slug: 'tucoso-medical-studio-ad-01',
    titleEn: 'TUCOSO — Studio Product Ad #1',
    titleFr: 'TUCOSO — Spot Produit Studio #1',
    descEn: 'Direct-response presenter ad engineered for paid social campaigns, blending crisp authority with retention-driven cutdowns.',
    descFr: 'Publicité face caméra orientée acquisition payante alliant crédibilité produit et montage rythmé.',
    folderId: 'tucoso',
    category: 'e-commerce',
    client: 'TUCOSO / Stay in Media',
    tags: ['E-commerce', 'UGC', 'TUCOSO'],
    driveId: '1xWlRhyBTQz25jlF7gEx2P5_6biBaucou',
  }),
  makeProject({
    id: 'drive-tucoso-2',
    slug: 'tucoso-conversion-ad-02',
    titleEn: 'TUCOSO — Conversion Ad Cut #2',
    titleFr: 'TUCOSO — Publicité E-commerce #2',
    descEn: 'Fast-paced e-commerce creative with tested opening hook variations for TikTok and Meta Ads.',
    descFr: 'Créative e-commerce dynamique avec variations d’accroches testées pour TikTok et Meta Ads.',
    folderId: 'tucoso',
    category: 'e-commerce',
    client: 'TUCOSO / Stay in Media',
    tags: ['E-commerce', 'TikTok Ads', 'TUCOSO'],
    driveId: '16dJQgdZ12fdXmrBTxvduYkzpGbIZIKZY',
  }),
  makeProject({
    id: 'drive-tucoso-3',
    slug: 'tucoso-conversion-ad-03',
    titleEn: 'TUCOSO — Conversion Ad Cut #3',
    titleFr: 'TUCOSO — Publicité E-commerce #3',
    descEn: 'Benefit-driven social commercial structured around a clean problem-solution narrative in 9:16 vertical format.',
    descFr: 'Spot social axé bénéfices structuré autour d’une démonstration problème-solution efficace.',
    folderId: 'tucoso',
    category: 'e-commerce',
    client: 'TUCOSO / Stay in Media',
    tags: ['E-commerce', 'TUCOSO'],
    driveId: '1SLAmMXJFHmcaWsdZwKxKpVasdhoAB88Z',
  }),
  makeProject({
    id: 'drive-tucoso-4',
    slug: 'tucoso-conversion-ad-04',
    titleEn: 'TUCOSO — Conversion Ad Cut #4',
    titleFr: 'TUCOSO — Publicité E-commerce #4',
    descEn: 'Performance social ad leveraging punchy pattern interrupts, sound effects, and dynamic captions.',
    descFr: 'Publicité sociale exploitant des ruptures visuelles percutantes et un sous-titrage dynamique.',
    folderId: 'tucoso',
    category: 'e-commerce',
    client: 'TUCOSO / Stay in Media',
    tags: ['E-commerce', 'TUCOSO'],
    driveId: '1YECULus7yWqFnHrSFZGu7dBWoTHKjOA6',
  }),
  makeProject({
    id: 'drive-tucoso-5',
    slug: 'tucoso-conversion-ad-05',
    titleEn: 'TUCOSO — Conversion Ad Cut #5',
    titleFr: 'TUCOSO — Publicité E-commerce #5',
    descEn: 'High-retention paid social variation tailored to minimize CPA and hold viewer attention past 3 seconds.',
    descFr: 'Variation publicitaire conçue pour réduire le CPA et retenir l’attention dès les 3 premières secondes.',
    folderId: 'tucoso',
    category: 'e-commerce',
    client: 'TUCOSO / Stay in Media',
    tags: ['E-commerce', 'TUCOSO'],
    driveId: '1fxuXVwJTzuwg5MZdSQBsax4LmWRcCql0',
  }),
  makeProject({
    id: 'drive-tucoso-6',
    slug: 'tucoso-conversion-ad-06',
    titleEn: 'TUCOSO — Conversion Ad Cut #6',
    titleFr: 'TUCOSO — Publicité E-commerce #6',
    descEn: 'Direct-to-consumer commercial spot edited for rapid benefit articulation and strong CTA clarity.',
    descFr: 'Spot commercial D2C monté pour exposer rapidement les bénéfices et optimiser l’appel à l’action.',
    folderId: 'tucoso',
    category: 'e-commerce',
    client: 'TUCOSO / Stay in Media',
    tags: ['E-commerce', 'TUCOSO'],
    driveId: '1w5lr3w4BrcZPvln-2lvOC7T_5kn77GQj',
  }),
  makeProject({
    id: 'drive-tucoso-8',
    slug: 'tucoso-conversion-ad-08',
    titleEn: 'TUCOSO — Conversion Ad Cut #8',
    titleFr: 'TUCOSO — Publicité E-commerce #8',
    descEn: 'Vertical UGC campaign cut designed for mobile feed impact with tight rhythm and animated text overlays.',
    descFr: 'Montage UGC vertical pensé pour l’impact mobile avec rythme serré et titrages animés.',
    folderId: 'tucoso',
    category: 'e-commerce',
    client: 'TUCOSO / Stay in Media',
    tags: ['E-commerce', 'TUCOSO'],
    driveId: '16JfF7yuxhY9ttwhN8qBA09yiDxEWv7oN',
  }),
  makeProject({
    id: 'drive-tucoso-9',
    slug: 'tucoso-conversion-ad-09',
    titleEn: 'TUCOSO — Conversion Ad Cut #9',
    titleFr: 'TUCOSO — Publicité E-commerce #9',
    descEn: 'Conversion campaign edit focusing on clear testimonial pacing and sharp visual transitions.',
    descFr: 'Montage campagne conversion mettant en avant un témoignage fluide et des transitions nettes.',
    folderId: 'tucoso',
    category: 'e-commerce',
    client: 'TUCOSO / Stay in Media',
    tags: ['E-commerce', 'TUCOSO'],
    driveId: '15sY-wLGKvSVP2gW6OmTqMpNRSs75_UGh',
  }),

  // ---------- 2. MAMA RAHIK — COMMERCIAL SPOTS (E-commerce) ----------
  { ...richMamaRahik, order: orderSeq++ },
  makeProject({
    id: 'drive-mama-rahik-v2',
    slug: 'mama-rahik-product-launch-v2',
    titleEn: 'MAMA RAHIK — Product Launch Spot V2',
    titleFr: 'MAMA RAHIK — Spot Lancement Produit V2',
    descEn: 'Second commercial cut of the MAMA RAHIK campaign featuring animated waveform graphics and hook variation testing.',
    descFr: 'Deuxième montage commercial MAMA RAHIK intégrant des animations d’onde sonore et une variation d’accroche.',
    folderId: 'mama-rahik-commercial',
    category: 'e-commerce',
    client: 'MAMA RAHIK / Stay in Media',
    tags: ['E-commerce', 'MAMA RAHIK', 'Waveform'],
    driveId: '1tjQ3unRa3U4Mdak-zmrTS41LkjW10z7q',
  }),
  makeProject({
    id: 'drive-mama-rahik-v3',
    slug: 'mama-rahik-product-launch-v3',
    titleEn: 'MAMA RAHIK — Product Launch Spot V3',
    titleFr: 'MAMA RAHIK — Spot Lancement Produit V3',
    descEn: 'Third direct-response commercial spot for MAMA RAHIK pairing voiceover storytelling with tactile foley polish.',
    descFr: 'Troisième spot publicitaire MAMA RAHIK associant narration voix off et finitions sonores foley.',
    folderId: 'mama-rahik-commercial',
    category: 'e-commerce',
    client: 'MAMA RAHIK / Stay in Media',
    tags: ['E-commerce', 'MAMA RAHIK'],
    driveId: '1_eLO9xzrcdQ3TGzBaMuxo-N0QYZs1FaG',
  }),

  // ---------- 3. NAZA AGENCY (E-commerce) ----------
  makeProject({
    id: 'drive-naza-1',
    slug: 'naza-agency-performance-v1',
    titleEn: 'Naza Agency — Performance Creative V1',
    titleFr: 'Naza Agency — Créative Performance V1',
    descEn: 'Agency e-commerce video ad enhanced with glowing kinetic Arabic typography overlays and high-energy delivery.',
    descFr: 'Publicité e-commerce d’agence enrichie de typographie arabe cinétique lumineuse et d’un montage dynamique.',
    folderId: 'naza-agency',
    category: 'e-commerce',
    client: 'Naza Agency / Stay in Media',
    tags: ['E-commerce', 'Naza Agency', 'Kinetic Captions'],
    driveId: '17BicX9gjt1MLiTyOrZQw6yL0D3aVFh2p',
    featured: true,
  }),
  makeProject({
    id: 'drive-naza-2',
    slug: 'naza-agency-performance-v2',
    titleEn: 'Naza Agency — Performance Creative V2',
    titleFr: 'Naza Agency — Créative Performance V2',
    descEn: 'High-retention agency campaign variant featuring tight breath-removal cuts and synchronized visual cues.',
    descFr: 'Variante publicitaire à haute rétention avec coupes resserrées et repères visuels synchronisés.',
    folderId: 'naza-agency',
    category: 'e-commerce',
    client: 'Naza Agency / Stay in Media',
    tags: ['E-commerce', 'Naza Agency'],
    driveId: '1a42dBXGptCJjupdd_KKb-2vWd85ZgTiS',
  }),
  makeProject({
    id: 'drive-naza-3',
    slug: 'naza-agency-performance-v3',
    titleEn: 'Naza Agency — Performance Creative V3',
    titleFr: 'Naza Agency — Créative Performance V3',
    descEn: 'Third iteration of the Naza Agency ad suite, crafted for systematic A/B creative testing across social channels.',
    descFr: 'Troisième itération publicitaire pour Naza Agency destinée à l’A/B testing créatif sur les réseaux sociaux.',
    folderId: 'naza-agency',
    category: 'e-commerce',
    client: 'Naza Agency / Stay in Media',
    tags: ['E-commerce', 'Naza Agency'],
    driveId: '1JegyOBfIg56nOtEFIkzWQVcqrKNOCCTL',
  }),

  // ---------- 4. AJIAL RÉSIDENCES (E-commerce / Real Estate) ----------
  makeProject({
    id: 'drive-ajial-1',
    slug: 'ajial-residences-story-01',
    titleEn: 'Ajial Résidences — Architectural Story #1',
    titleFr: 'Ajial Résidences — Story Immobilière #1',
    descEn: 'Vertical luxury real-estate campaign highlighting balcony vistas, spatial light, and modern facade geometry.',
    descFr: 'Campagne immobilière verticale mettant en lumière les terrasses, la lumière naturelle et la façade moderne.',
    folderId: 'ajial-residences',
    category: 'e-commerce',
    client: 'Ajial Résidences / SenseiProd',
    tags: ['Real Estate', 'E-commerce', 'SenseiProd'],
    driveId: '1Y_mPpRUvckckaYjRtOPvljuxL072lHLh',
    featured: true,
  }),
  makeProject({
    id: 'drive-ajial-2',
    slug: 'ajial-residences-story-02',
    titleEn: 'Ajial Résidences — Architectural Story #2',
    titleFr: 'Ajial Résidences — Story Immobilière #2',
    descEn: 'Rhythmic residential showcase pairing architectural match cuts with warm acoustic atmosphere.',
    descFr: 'Présentation résidentielle rythmée combinant raccords architecturaux fluides et ambiance acoustique soignée.',
    folderId: 'ajial-residences',
    category: 'e-commerce',
    client: 'Ajial Résidences / SenseiProd',
    tags: ['Real Estate', 'E-commerce', 'SenseiProd'],
    driveId: '1cc03u0rqsDH3i7DHbsEw3nkjKUU7GrW_',
  }),
  makeProject({
    id: 'drive-ajial-3',
    slug: 'ajial-residences-story-03',
    titleEn: 'Ajial Résidences — Architectural Story #3',
    titleFr: 'Ajial Résidences — Story Immobilière #3',
    descEn: 'Third vertical property showcase engineered for mobile investor engagement and direct inquiry conversions.',
    descFr: 'Troisième capsule immobilière verticale pensée pour capter les investisseurs et acheteurs sur mobile.',
    folderId: 'ajial-residences',
    category: 'e-commerce',
    client: 'Ajial Résidences / SenseiProd',
    tags: ['Real Estate', 'E-commerce', 'SenseiProd'],
    driveId: '1pesXsErlQay77GBrQBlYz-CJQ-FzKfPL',
  }),

  // ---------- 5. DR. ZYAD LAFTIMI (Educational) ----------
  makeProject({
    id: 'drive-zyad-1',
    slug: 'dr-zyad-laftimi-ophthalmology-reel-01',
    titleEn: 'Dr. Zyad Laftimi — Ophthalmology Reel #1',
    titleFr: 'Dr. Zyad Laftimi — Capsule Ophtalmologie #1',
    descEn: 'Educational eye-care vertical reel edited with crisp medical authority, clean pacing, and subtle visual retention cues.',
    descFr: 'Vidéo éducative en ophtalmologie montée avec précision éditoriale et repères visuels de rétention.',
    folderId: 'dr-zyad-laftimi',
    category: 'educational',
    client: 'Dr. Zyad Laftimi (Ophtalmologue)',
    tags: ['Educational', 'Medical', 'Ophthalmology'],
    driveId: '1SkhJN8zSKeGgj9DXOEfa1QpiiX89tQ-U',
    featured: true,
  }),
  makeProject({
    id: 'drive-zyad-2',
    slug: 'dr-zyad-laftimi-ophthalmology-reel-02',
    titleEn: 'Dr. Zyad Laftimi — Ophthalmology Reel #2',
    titleFr: 'Dr. Zyad Laftimi — Capsule Ophtalmologie #2',
    descEn: 'Medical talking-head video turning clinical eye health guidance into approachable, high-retention social content.',
    descFr: 'Format court médical transformant des conseils ophtalmologiques en contenu accessible à haute rétention.',
    folderId: 'dr-zyad-laftimi',
    category: 'educational',
    client: 'Dr. Zyad Laftimi (Ophtalmologue)',
    tags: ['Educational', 'Medical', 'Ophthalmology'],
    driveId: '1VRX_CJZP-aZUEE17bFZB6wv4t0S8QBeF',
  }),
  makeProject({
    id: 'drive-zyad-3',
    slug: 'dr-zyad-laftimi-ophthalmology-reel-03',
    titleEn: 'Dr. Zyad Laftimi — Ophthalmology Reel #3',
    titleFr: 'Dr. Zyad Laftimi — Capsule Ophtalmologie #3',
    descEn: 'Structured clinical awareness reel balancing tight cutaways with clean studio lighting and crisp dialogue.',
    descFr: 'Capsule de sensibilisation médicale associant plans de coupe nets et son clair.',
    folderId: 'dr-zyad-laftimi',
    category: 'educational',
    client: 'Dr. Zyad Laftimi (Ophtalmologue)',
    tags: ['Educational', 'Medical'],
    driveId: '1YIp3VMK5W1YjSxWkeUYT1rBzUQB6fNNf',
  }),
  makeProject({
    id: 'drive-zyad-4',
    slug: 'dr-zyad-laftimi-ophthalmology-reel-04',
    titleEn: 'Dr. Zyad Laftimi — Ophthalmology Reel #4',
    titleFr: 'Dr. Zyad Laftimi — Capsule Ophtalmologie #4',
    descEn: 'Educational specialist reel edited for patient trust, clear pacing, and high completion rates.',
    descFr: 'Reel médical conçu pour renforcer la confiance des patients et maximiser la complétion.',
    folderId: 'dr-zyad-laftimi',
    category: 'educational',
    client: 'Dr. Zyad Laftimi (Ophtalmologue)',
    tags: ['Educational', 'Medical'],
    driveId: '1W5SNLIlExZGQDgdqVBRnuyKkM1KCywu8',
  }),
  makeProject({
    id: 'drive-zyad-5',
    slug: 'dr-zyad-laftimi-ophthalmology-reel-05',
    titleEn: 'Dr. Zyad Laftimi — Ophthalmology Reel #5',
    titleFr: 'Dr. Zyad Laftimi — Capsule Ophtalmologie #5',
    descEn: 'Fifth episode in Dr. Zyad Laftimi’s clinic awareness series featuring restrained lower-third motion emphasis.',
    descFr: 'Cinquième épisode de la série clinique du Dr Zyad Laftimi avec habillage sobre et ciblé.',
    folderId: 'dr-zyad-laftimi',
    category: 'educational',
    client: 'Dr. Zyad Laftimi (Ophtalmologue)',
    tags: ['Educational', 'Medical'],
    driveId: '1Pne2QH3xwJ3dL33uQg6obsw3oZusq1kr',
  }),
  makeProject({
    id: 'drive-zyad-6',
    slug: 'dr-zyad-laftimi-ophthalmology-reel-06',
    titleEn: 'Dr. Zyad Laftimi — Ophthalmology Reel #6',
    titleFr: 'Dr. Zyad Laftimi — Capsule Ophtalmologie #6',
    descEn: 'Vertical medical advisory reel engineered with snappy opening hooks and voiceover clarity.',
    descFr: 'Capsule médicale verticale structurée autour d’une accroche directe et d’une voix cristalline.',
    folderId: 'dr-zyad-laftimi',
    category: 'educational',
    client: 'Dr. Zyad Laftimi (Ophtalmologue)',
    tags: ['Educational', 'Medical'],
    driveId: '13FWb7BnLsZkYk85turLr3Zl6cd62p-yp',
  }),

  // ---------- 6. LAALAJ (SERIES) (Educational) ----------
  makeProject({
    id: 'drive-laalaj-1',
    slug: 'laalaj-talking-head-reel-01',
    titleEn: 'Laalaj — Studio Educational Reel #1',
    titleFr: 'Laalaj — Capsule Éducative Studio #1',
    descEn: 'Creator talking-head educational piece edited for brisk social pacing, clean studio grade, and high viewer completion.',
    descFr: 'Capsule éducative face caméra montée pour un rythme dynamique et un étalonnage studio homogène.',
    folderId: 'laalaj-series',
    category: 'educational',
    client: 'Laalaj',
    tags: ['Educational', 'Laalaj'],
    driveId: '1QvvOUEXuZ52l_OYEojbDsbvlBYZ5WCyO',
    featured: true,
  }),
  makeProject({
    id: 'drive-laalaj-2',
    slug: 'laalaj-talking-head-reel-02',
    titleEn: 'Laalaj — Studio Educational Reel #2',
    titleFr: 'Laalaj — Capsule Éducative Studio #2',
    descEn: 'Short-form educational monologue refined with punch-in emphasis cuts and balanced vocal presence.',
    descFr: 'Monologue vertical rythmé par des zooms d’emphase et une présence vocale équilibrée.',
    folderId: 'laalaj-series',
    category: 'educational',
    client: 'Laalaj',
    tags: ['Educational', 'Laalaj'],
    driveId: '1_zIw0LUCjsGXYrkrCP884z_vt8Fouteb',
  }),
  makeProject({
    id: 'drive-laalaj-3',
    slug: 'laalaj-talking-head-reel-03',
    titleEn: 'Laalaj — Studio Educational Reel #3',
    titleFr: 'Laalaj — Capsule Éducative Studio #3',
    descEn: 'Retention-oriented creator edit removing pauses while preserving natural storytelling cadence.',
    descFr: 'Montage axé rétention préservant le naturel de la diction tout en accélérant le rythme.',
    folderId: 'laalaj-series',
    category: 'educational',
    client: 'Laalaj',
    tags: ['Educational', 'Laalaj'],
    driveId: '1_H0I2XcY5aae555lC85CNOszyeb07YKc',
  }),
  makeProject({
    id: 'drive-laalaj-4',
    slug: 'laalaj-talking-head-reel-04',
    titleEn: 'Laalaj — Studio Educational Reel #4',
    titleFr: 'Laalaj — Capsule Éducative Studio #4',
    descEn: 'Editorial vertical cut of episode 4 tailored for crisp Instagram Reels and TikTok education feeds.',
    descFr: 'Version éditoriale verticale de l’épisode 4 optimisée pour Instagram Reels et TikTok.',
    folderId: 'laalaj-series',
    category: 'educational',
    client: 'Laalaj',
    tags: ['Educational', 'Laalaj'],
    driveId: '1NARy-3-r1PxjmU-OT5vIYMLLV5YRPKkj',
  }),
  makeProject({
    id: 'drive-laalaj-5',
    slug: 'laalaj-talking-head-reel-05',
    titleEn: 'Laalaj — Studio Educational Reel #5',
    titleFr: 'Laalaj — Capsule Éducative Studio #5',
    descEn: 'Episode 5 engineered around visual beat cuts and conversational clarity.',
    descFr: 'Épisode 5 structuré autour de coupes rythmiques et d’une diction claire.',
    folderId: 'laalaj-series',
    category: 'educational',
    client: 'Laalaj',
    tags: ['Educational', 'Laalaj'],
    driveId: '1fBTT6ORLyXswQvxv7knbk1xK6ugwkjxZ',
  }),
  makeProject({
    id: 'drive-laalaj-6',
    slug: 'laalaj-talking-head-reel-06',
    titleEn: 'Laalaj — Studio Educational Reel #6',
    titleFr: 'Laalaj — Capsule Éducative Studio #6',
    descEn: 'Sixth studio episode delivering consistent color warmth and responsive pacing.',
    descFr: 'Sixième épisode studio offrant une colorimétrie chaleureuse et un rythme soutenu.',
    folderId: 'laalaj-series',
    category: 'educational',
    client: 'Laalaj',
    tags: ['Educational', 'Laalaj'],
    driveId: '1NGU1tEnu4oBuEtn3O8n1KFIpwn-x53ac',
  }),

  // ---------- 7. DR. TAYMYA (Educational) ----------
  makeProject({
    id: 'drive-taymya-1',
    slug: 'dr-taymya-medical-short-01',
    titleEn: 'Dr. Taymya — Medical Educational Short #1',
    titleFr: 'Dr. Taymya — Capsule Éducative Médicale #1',
    descEn: 'High-clarity healthcare vertical video turning complex medical advice into crisp, engaging social storytelling.',
    descFr: 'Vidéo santé verticale vulgarisant les conseils médicaux avec dynamisme et clarté visuelle.',
    folderId: 'dr-taymya',
    category: 'educational',
    client: 'Dr. Taymya',
    tags: ['Educational', 'Medical'],
    driveId: '17AK8u2umecGP9EpoxfWj_z0rRU8nQpdT',
    featured: true,
  }),
  makeProject({
    id: 'drive-taymya-2',
    slug: 'dr-taymya-medical-short-02',
    titleEn: 'Dr. Taymya — Medical Educational Short #2',
    titleFr: 'Dr. Taymya — Capsule Éducative Médicale #2',
    descEn: 'Follow-up educational clinic reel structured around brisk conversational cuts and subtle sound design.',
    descFr: 'Deuxième capsule éducative clinique montée avec des coupes vives et un habillage sonore subtil.',
    folderId: 'dr-taymya',
    category: 'educational',
    client: 'Dr. Taymya',
    tags: ['Educational', 'Medical'],
    driveId: '1pvfohwkDJ-JENkIqEqqKkXYmLBqgoIjX',
  }),

  // ---------- 8. ALLO RAHIK & PODCAST (Educational) ----------
  makeProject({
    id: 'drive-mama-podcast',
    slug: 'allo-rahik-podcast-highlight',
    titleEn: 'Allo Rahik — Studio Podcast Highlight',
    titleFr: 'Allo Rahik — Extrait Podcast Studio',
    descEn: 'Flagship short-form studio podcast clip edited for maximum conversational flow, acoustic clarity, and vertical audience retention.',
    descFr: 'Extrait phare du podcast studio Allo Rahik monté pour une fluidité conversationnelle et une forte rétention.',
    folderId: 'allo-rahik-podcast',
    category: 'educational',
    client: 'MAMA RAHIK / Allo Rahik',
    roleEn: 'Video Editor & Sound Designer',
    roleFr: 'Monteur Vidéo & Sound Designer',
    tags: ['Educational', 'Podcast', 'Allo Rahik'],
    driveId: '17UwFURtotIXv_i6FboDxLLtaxejmiBbm',
    featured: true,
  }),
  makeProject({
    id: 'drive-allo-ep2',
    slug: 'allo-rahik-episode-02',
    titleEn: 'Allo Rahik — Episode 2',
    titleFr: 'Allo Rahik — Épisode 2',
    descEn: 'Vertical episodic call-in format cut with snappy reaction timing and clean multicam pacing.',
    descFr: 'Format épisodique monté avec un timing réactif précis et un rythme dynamique.',
    folderId: 'allo-rahik-podcast',
    category: 'educational',
    client: 'MAMA RAHIK / Allo Rahik',
    tags: ['Educational', 'Allo Rahik'],
    driveId: '10Bd4XPGtgk9MeyU8Pyf_hk-Avsk1BI5S',
  }),
  makeProject({
    id: 'drive-allo-ep3',
    slug: 'allo-rahik-episode-03',
    titleEn: 'Allo Rahik — Episode 3',
    titleFr: 'Allo Rahik — Épisode 3',
    descEn: 'Narrative advice segment maintaining dialogue momentum and visual rhythm across mobile feeds.',
    descFr: 'Capsule conseil verticale maintenant le dynamisme du dialogue et le rythme visuel.',
    folderId: 'allo-rahik-podcast',
    category: 'educational',
    client: 'MAMA RAHIK / Allo Rahik',
    tags: ['Educational', 'Allo Rahik'],
    driveId: '1HpTld9O7wW0JlJ5CqBr-4Q-E7YZxRN9z',
  }),
  makeProject({
    id: 'drive-allo-ep4',
    slug: 'allo-rahik-episode-04',
    titleEn: 'Allo Rahik — Episode 4',
    titleFr: 'Allo Rahik — Épisode 4',
    descEn: 'Fourth episode of the Allo Rahik series, structured with clean hook cuts and studio voice enhancement.',
    descFr: 'Quatrième épisode de la série Allo Rahik structuré avec une accroche nette et un traitement vocal studio.',
    folderId: 'allo-rahik-podcast',
    category: 'educational',
    client: 'MAMA RAHIK / Allo Rahik',
    tags: ['Educational', 'Allo Rahik'],
    driveId: '1gWHWb0x9otqsLI5VZUWFexBpTcZ8l012',
  }),
  makeProject({
    id: 'drive-allo-clip-21',
    slug: 'allo-rahik-vertical-clip-02',
    titleEn: 'Allo Rahik — Vertical Clip #2',
    titleFr: 'Allo Rahik — Capsule Verticale #2',
    descEn: 'Tight vertical highlight edit extracting key audience storytelling moments for TikTok and Reels.',
    descFr: 'Montage vertical ciblé mettant en valeur les temps forts narratifs pour TikTok et Reels.',
    folderId: 'allo-rahik-podcast',
    category: 'educational',
    client: 'MAMA RAHIK / Allo Rahik',
    tags: ['Educational', 'Allo Rahik'],
    driveId: '1LZn0DR75JV9Qc8bcOHMENVeXMHAmV3TU',
  }),
  makeProject({
    id: 'drive-allo-clip-4',
    slug: 'allo-rahik-vertical-clip-04',
    titleEn: 'Allo Rahik — Vertical Clip #4',
    titleFr: 'Allo Rahik — Capsule Verticale #4',
    descEn: 'Retention-focused short edit removing dead air and sharpening punchline timing.',
    descFr: 'Montage court axé rétention avec suppression des temps morts et réglage précis du tempo.',
    folderId: 'allo-rahik-podcast',
    category: 'educational',
    client: 'MAMA RAHIK / Allo Rahik',
    tags: ['Educational', 'Allo Rahik'],
    driveId: '1bj26GF27mnG478PfQSCD1936SpMJgqru',
  }),

  // ---------- 9. LES RECETTES RAHIK (Educational) ----------
  makeProject({
    id: 'drive-recette-ep1',
    slug: 'les-recettes-rahik-ep1',
    titleEn: 'Les Recettes Rahik — Episode 1',
    titleFr: 'Les Recettes Rahik — Épisode 1',
    descEn: 'Instructional lifestyle recipe episode balanced with warm studio color grading and clear step-by-step pacing.',
    descFr: 'Épisode recette vertical combinant étalonnage chaleureux et narration pédagogique fluide.',
    folderId: 'les-recettes-rahik',
    category: 'educational',
    client: 'MAMA RAHIK',
    tags: ['Educational', 'Lifestyle', 'Les Recettes'],
    driveId: '1PTUAN4EWRr6YR00gf_Hyrz_VcJwfhwjw',
    featured: true,
  }),
  makeProject({
    id: 'drive-recette-ep2',
    slug: 'les-recettes-rahik-ep2',
    titleEn: 'Les Recettes Rahik — Episode 2',
    titleFr: 'Les Recettes Rahik — Épisode 2',
    descEn: 'Engaging instructional lifestyle episode tailored for organic social reach and shareability.',
    descFr: 'Épisode court lifestyle conçu pour optimiser l’engagement organique et le partage.',
    folderId: 'les-recettes-rahik',
    category: 'educational',
    client: 'MAMA RAHIK',
    tags: ['Educational', 'Les Recettes'],
    driveId: '1DLoXetyUzSItf91irep_2Zz8rA6X-U6I',
  }),
  makeProject({
    id: 'drive-recette-ep3',
    slug: 'les-recettes-rahik-ep3',
    titleEn: 'Les Recettes Rahik — Episode 3',
    titleFr: 'Les Recettes Rahik — Épisode 3',
    descEn: 'Third episode in the Les Recettes series delivering crisp audio balancing and clean vertical composition.',
    descFr: 'Troisième épisode de la série Les Recettes avec mixage audio soigné et cadrage vertical épuré.',
    folderId: 'les-recettes-rahik',
    category: 'educational',
    client: 'MAMA RAHIK',
    tags: ['Educational', 'Les Recettes'],
    driveId: '1Gmh6kPqbCLamQkKbczVgrkaW-8m63DgX',
  }),

  // ---------- 10. MAMA RAHIK — JEUX DE RÔLE (Educational) ----------
  makeProject({
    id: 'drive-joue-role-2',
    slug: 'mama-rahik-jeux-de-role-ep2',
    titleEn: 'Mama Rahik — Jeux de Rôle Skit V2',
    titleFr: 'Mama Rahik — Jeux de Rôle Épisode 2',
    descEn: 'Fast-cut roleplay scenario edited to sustain dialogue rhythm and comedic punch across vertical feeds.',
    descFr: 'Épisode de mise en scène rythmé pour maintenir la fluidité du dialogue et l’impact sur mobile.',
    folderId: 'mama-rahik-jeux-de-role',
    category: 'educational',
    client: 'MAMA RAHIK',
    tags: ['Educational', 'Roleplay'],
    driveId: '13c9q329ajJKWB4RqF7ebPt9cuBwpze74',
    featured: true,
  }),
  makeProject({
    id: 'drive-joue-role-1',
    slug: 'mama-rahik-jeux-de-role-ep1',
    titleEn: 'Mama Rahik — Jeux de Rôle Skit V1',
    titleFr: 'Mama Rahik — Jeux de Rôle Épisode 1',
    descEn: 'Vertical roleplay skit edit featuring crisp comedic timing, reaction punch-ins, and foley accents.',
    descFr: 'Montage de sketch vertical avec sens du timing comique, zooms d’expression et effets sonores.',
    folderId: 'mama-rahik-jeux-de-role',
    category: 'educational',
    client: 'MAMA RAHIK',
    tags: ['Educational', 'Roleplay'],
    driveId: '1mZVwxyBcnyaJ1XoNM_qlstWtTn6TBHtm',
  }),
  makeProject({
    id: 'drive-joue-role-3',
    slug: 'mama-rahik-jeux-de-role-ep3',
    titleEn: 'Mama Rahik — Jeux de Rôle Skit V3',
    titleFr: 'Mama Rahik — Jeux de Rôle Épisode 3',
    descEn: 'Third installment in the Jeux de Rôle series combining narrative clarity with snappy jump cuts.',
    descFr: 'Troisième volet de la série Jeux de Rôle alliant lisibilité narrative et coupes dynamiques.',
    folderId: 'mama-rahik-jeux-de-role',
    category: 'educational',
    client: 'MAMA RAHIK',
    tags: ['Educational', 'Roleplay'],
    driveId: '1xVtPbUeo6XLtOGd0KVOadLwnrRiwTyai',
  }),

  // ---------- 11. VOYAGE ABDELOUAHED (Educational) ----------
  makeProject({
    id: 'drive-voyage-1-ai',
    slug: 'voyage-abdelouahed-ai-travel-short-01',
    titleEn: 'Voyage Abdelouahed — AI-Enhanced Narrative #1',
    titleFr: 'Voyage Abdelouahed — Récit Enrichi IA #1',
    descEn: 'Travel & culture storytelling incorporating AI visual enhancements, cinematic pacing, and vertical structure.',
    descFr: 'Récit de voyage et culture intégrant des enrichissements visuels par IA et un rythme cinématique.',
    folderId: 'voyage-abdelouahed',
    category: 'educational',
    client: 'Voyage Abdelouahed',
    tags: ['Educational', 'Travel', 'AI Visuals'],
    driveId: '1SEDdgioV7_qf9LCzguG7w8oPgRzyEZPK',
    featured: true,
  }),
  makeProject({
    id: 'drive-voyage-2',
    slug: 'voyage-abdelouahed-travel-short-02',
    titleEn: 'Voyage Abdelouahed — Narrative Short #2',
    titleFr: 'Voyage Abdelouahed — Récit Voyage #2',
    descEn: 'Second vertical travel campaign edit combining smooth destination pacing with crisp narrative voice.',
    descFr: 'Deuxième capsule voyage verticale mêlant rythme fluide et narration claire.',
    folderId: 'voyage-abdelouahed',
    category: 'educational',
    client: 'Voyage Abdelouahed',
    tags: ['Educational', 'Travel'],
    driveId: '1D9dlz4jN8g7Pr1MRW8-3bBXSDsEZZ_Ic',
  }),

  // ---------- 12. LIONSGEEK — BROADCAST & DOCUMENTARY (Long 16:9) ----------
  makeProject({
    id: 'drive-lionsgeek-orphelisme',
    slug: 'lionsgeek-amo-orphelisme-documentary',
    titleEn: 'LionsGeek × AMO — Orphelisme Documentary',
    titleFr: 'LionsGeek × AMO — Documentaire Orphelisme',
    descEn: 'Widescreen 16:9 social-impact documentary film co-presented by LionsGeek and AMO, blending emotional storytelling with documentary rhythm.',
    descFr: 'Film documentaire 16:9 présenté par LionsGeek et AMO, alliant récit humain et montage documentaire posé.',
    folderId: 'lionsgeek-broadcast',
    category: 'long',
    client: 'LionsGeek / AMO',
    aspectRatio: '16:9',
    roleEn: 'Documentary Video Editor',
    roleFr: 'Monteur Documentaire',
    tags: ['Long', 'Documentary', 'LionsGeek', '16:9'],
    driveId: '1TAyFWwNTcVT2bq7262nWc0WL2iHHHB19',
    featured: true,
  }),
  makeProject({
    id: 'drive-lionsgeek-duplex-ikram',
    slug: 'lionsgeek-journal-televise-duplex-ikram',
    titleEn: 'LionsGeek News — Studio Duplex (Ikram)',
    titleFr: 'LionsGeek Journal TV — Duplex Studio (Ikram)',
    descEn: 'Broadcast television journalism segment recorded on Coding School / LionsGeek studio set in 16:9 widescreen.',
    descFr: 'Sujet de journal télévisé tourné au studio LionsGeek Coding School au format 16:9.',
    folderId: 'lionsgeek-broadcast',
    category: 'long',
    client: 'LionsGeek News',
    aspectRatio: '16:9',
    tags: ['Long', 'Broadcast', 'LionsGeek', '16:9'],
    driveId: '1dqQzt0YiuyD9SeavBYrS_VS7L4saQqmP',
  }),
  makeProject({
    id: 'drive-lionsgeek-duplex-malak',
    slug: 'lionsgeek-journal-televise-duplex-malak',
    titleEn: 'LionsGeek News — Studio Duplex (Malak)',
    titleFr: 'LionsGeek Journal TV — Duplex Studio (Malak)',
    descEn: 'Multi-track broadcast duplex television edit featuring studio presenter framing and clean audio mix.',
    descFr: 'Montage de duplex télévisé multi-pistes avec cadrage plateau et mixage broadcast.',
    folderId: 'lionsgeek-broadcast',
    category: 'long',
    client: 'LionsGeek News',
    aspectRatio: '16:9',
    tags: ['Long', 'Broadcast', 'LionsGeek', '16:9'],
    driveId: '1KvASzF0FQMUmdAnUvaOSSVLwTeFdhvz3',
  }),
  makeProject({
    id: 'drive-lionsgeek-fatima-chronique',
    slug: 'lionsgeek-news-fatima-ben-moussa-chronique',
    titleEn: 'LionsGeek News — Chronique (Fatima Ben Moussa)',
    titleFr: 'LionsGeek News — Chronique Fatima Ben Moussa',
    descEn: 'Chroma broadcast news desk chronicle featuring studio overlay graphics and clean lower-thirds.',
    descFr: 'Chronique plateau télévisée avec habillage studio graphique et titrages d’antenne.',
    folderId: 'lionsgeek-broadcast',
    category: 'long',
    client: 'LionsGeek News',
    aspectRatio: '16:9',
    tags: ['Long', 'Broadcast', 'LionsGeek', '16:9'],
    driveId: '1tRpnvOrAHw7c7u80xO61c-B5daC0qVT4',
  }),

  // ---------- 13. COMMERCIAL & UI WIDESCREEN (Long 16:9) ----------
  makeProject({
    id: 'drive-ae-murafeqi',
    slug: 'murafeqi-ui-motion-showcase',
    titleEn: 'Murafeqi — Interactive UI & Card Motion Reel',
    titleFr: 'Murafeqi — Showcase Motion UI & Cartes 3D',
    descEn: 'Widescreen 16:9 After Effects UI motion presentation featuring smooth 3D glass card transitions and kinetic icons.',
    descFr: 'Présentation motion UI grand format 16:9 réalisée sur After Effects avec cartes 3D fluides et animations vectorielles.',
    folderId: 'widescreen-showcases',
    category: 'long',
    client: 'Murafeqi',
    aspectRatio: '16:9',
    roleEn: 'Motion Designer',
    roleFr: 'Motion Designer',
    software: ['Adobe After Effects', 'Adobe Illustrator'],
    tags: ['Long', 'Motion Graphics', 'UI Animation', 'After Effects', '16:9'],
    driveId: '14OIzoBbwZ9KWyYws6C7-ReQ2pO2RqxuZ',
    featured: true,
  }),
  makeProject({
    id: 'drive-cigogne-ad',
    slug: 'cigogne-commercial-ad',
    titleEn: 'Cigogne — Widescreen Commercial Ad',
    titleFr: 'Cigogne — Spot Publicitaire 16:9',
    descEn: 'Widescreen 16:9 commercial film crafted for Cigogne combining clean brand storytelling with crisp pacing.',
    descFr: 'Film publicitaire 16:9 pour Cigogne alliant narration visuelle et rythme soigné.',
    folderId: 'widescreen-showcases',
    category: 'long',
    client: 'Cigogne',
    aspectRatio: '16:9',
    tags: ['Long', 'E-commerce', 'Commercial', '16:9'],
    driveId: '1_ulFpZwVfgK_KR5Tk2saxEkdrOhostGO',
  }),

  // ---------- 13. MINDSET PODCAST CLIPS (Educational) ----------
  makeProject({
    id: 'drive-mindset-self-realization',
    slug: 'self-realization-podcast-clip',
    titleEn: 'Self Realization — Studio Podcast Clip',
    titleFr: 'Self Realization — Extrait Podcast Studio',
    descEn: 'High-retention mindset podcast cut pairing subtle motion typography captions with clean Shure studio audio clarity.',
    descFr: 'Extrait podcast sur le développement personnel avec sous-titres discrets et acoustique studio soignée.',
    folderId: 'mindset-podcast',
    category: 'educational',
    client: 'Mindset Podcast',
    tags: ['Educational', 'Podcast', 'Mindset'],
    driveId: '1Y2znCoyaCqXdedVtdf7jgANGh4LtVweU',
    featured: true,
  }),
  makeProject({
    id: 'drive-mindset-glitch-matrix',
    slug: 'glitch-in-the-matrix-podcast-clip',
    titleEn: 'Glitch In The Matrix — Studio Podcast Clip',
    titleFr: 'Glitch In The Matrix — Extrait Podcast',
    descEn: 'Engaging vertical podcast discussion distilled with visual pacing cues and crisp atmospheric sound layers.',
    descFr: 'Discussion podcast verticale rythmée par des coupes visuelles et un sound design atmosphérique.',
    folderId: 'mindset-podcast',
    category: 'educational',
    client: 'Mindset Podcast',
    tags: ['Educational', 'Podcast', 'Mindset'],
    driveId: '1SlHEJB3-5myZ24FyJBxdC6C78HrRoGjB',
  }),

  // ---------- 14. LAALAJ — MOTION & AE (Motion Graphics) ----------
  makeProject({
    id: 'drive-laalaj-ae-4',
    slug: 'laalaj-after-effects-motion-reel-04',
    titleEn: 'Laalaj — After Effects Motion Reel #4',
    titleFr: 'Laalaj — Montage Motion After Effects #4',
    descEn: 'After Effects enhanced short-form edit layering smooth kinetic callouts, speed ramps, and polished visual transitions.',
    descFr: 'Montage vertical enrichi sur After Effects intégrant habillages cinétiques, speed ramps et transitions graphiques.',
    folderId: 'laalaj-motion-ae',
    category: 'motion-graphics',
    client: 'Laalaj',
    roleEn: 'Motion Designer & Video Editor',
    roleFr: 'Motion Designer & Monteur Vidéo',
    software: ['Adobe After Effects', 'Adobe Premiere Pro'],
    tags: ['Motion Graphics', 'After Effects', 'Laalaj'],
    driveId: '1pcQy2Wau2sqvsCEP3o5pyNYCR-HiczKB',
    featured: true,
  }),
  makeProject({
    id: 'drive-laalaj-ae-5',
    slug: 'laalaj-after-effects-motion-reel-05',
    titleEn: 'Laalaj — After Effects Motion Reel #5',
    titleFr: 'Laalaj — Montage Motion After Effects #5',
    descEn: 'After Effects motion compositing piece reinforcing spoken points with crisp animated graphics.',
    descFr: 'Séquence de compositing motion After Effects renforçant le propos par des incrustations animées.',
    folderId: 'laalaj-motion-ae',
    category: 'motion-graphics',
    client: 'Laalaj',
    roleEn: 'Motion Designer & Video Editor',
    roleFr: 'Motion Designer & Monteur Vidéo',
    software: ['Adobe After Effects', 'Adobe Premiere Pro'],
    tags: ['Motion Graphics', 'After Effects', 'Laalaj'],
    driveId: '1-qKq9DOgOG79qNvlCr9N8DRe6dCXSUuz',
  }),
  makeProject({
    id: 'drive-laalaj-ae-6',
    slug: 'laalaj-after-effects-motion-reel-06',
    titleEn: 'Laalaj — After Effects Motion Reel #6',
    titleFr: 'Laalaj — Montage Motion After Effects #6',
    descEn: 'Custom After Effects motion polish edit with keyframed graphical emphasis and cohesive color harmony.',
    descFr: 'Montage peaufiné sur After Effects avec mise en relief graphique et harmonie colorimétrique.',
    folderId: 'laalaj-motion-ae',
    category: 'motion-graphics',
    client: 'Laalaj',
    roleEn: 'Motion Designer & Video Editor',
    roleFr: 'Motion Designer & Monteur Vidéo',
    software: ['Adobe After Effects', 'Adobe Premiere Pro'],
    tags: ['Motion Graphics', 'After Effects', 'Laalaj'],
    driveId: '1FnNGyT7PLPmp038jdLYw-EWMoOgo_ZhX',
  }),

  // ---------- 15. AFTER EFFECTS & UI EXPLAINERS (Motion Graphics 9:16) ----------
  makeProject({
    id: 'drive-ae-1337-registration',
    slug: '1337-school-registration-motion-explainer',
    titleEn: '1337 School — Registration Motion Explainer',
    titleFr: 'École 1337 — Animation Motion Inscription',
    descEn: 'Custom After Effects vector character animation and stylized ambient lighting created for 1337 coding school storytelling.',
    descFr: 'Animation vectorielle de personnage et ambiance lumineuse conçues sur After Effects pour l’école 1337.',
    folderId: 'after-effects-explainers',
    category: 'motion-graphics',
    client: '1337 / Evoless Motion',
    roleEn: 'Motion Designer',
    roleFr: 'Motion Designer',
    software: ['Adobe After Effects', 'Adobe Illustrator'],
    tags: ['Motion Graphics', 'Character Animation', '1337', 'After Effects'],
    driveId: '1nwmtsk06F4t9H6KZoSZ8u7oG3cVazNnw',
    featured: true,
  }),
  makeProject({
    id: 'drive-ae-what-is-shell',
    slug: 'what-is-shell-ui-motion-explainer',
    titleEn: 'What Is Shell — Interactive UI Motion Explainer',
    titleFr: 'What Is Shell — Explainer Motion & UI',
    descEn: 'Tactile After Effects UI animation explaining command-line shell mechanics through glowing glassmorphic buttons and crisp motion curves.',
    descFr: 'Animation UI tactile sur After Effects vulgarisant le fonctionnement du Shell système.',
    folderId: 'after-effects-explainers',
    category: 'motion-graphics',
    client: '1337 Tech Explainers',
    roleEn: 'Motion Designer',
    roleFr: 'Motion Designer',
    software: ['Adobe After Effects'],
    tags: ['Motion Graphics', 'UI Motion', 'Tech Explainer'],
    driveId: '1Yb-w212MFkeN-4d9D51OSD4du0lXN-ll',
  }),
  makeProject({
    id: 'drive-ae-shell-permissions',
    slug: 'shell-permissions-kinetic-typography-explainer',
    titleEn: 'Shell Permissions — Kinetic Typography Explainer',
    titleFr: 'Permissions Shell — Typographie Cinétique',
    descEn: 'Glowing Arabic kinetic typography motion piece exploring Unix shell permissions in rhythmic After Effects style.',
    descFr: 'Séquence de typographie cinétique arabe lumineuse consacrée aux permissions Shell Unix.',
    folderId: 'after-effects-explainers',
    category: 'motion-graphics',
    client: '1337 Tech Explainers',
    roleEn: 'Motion Designer',
    roleFr: 'Motion Designer',
    software: ['Adobe After Effects'],
    tags: ['Motion Graphics', 'Kinetic Typography', 'After Effects'],
    driveId: '1uaSB81cyhTAul2phO5YQVa4r2hB47GMA',
  }),
  makeProject({
    id: 'drive-ae-learn-programming',
    slug: 'how-to-learn-programming-motion-explainer',
    titleEn: 'How to Learn Programming — Code Motion Explainer',
    titleFr: 'Apprendre la Programmation — Explainer Code Motion',
    descEn: 'Code-focused motion graphics explainer animating real C# syntax highlights and ambient editorial light accents.',
    descFr: 'Explainer graphique animant du code source et des jeux de lumière éditoriaux sur After Effects.',
    folderId: 'after-effects-explainers',
    category: 'motion-graphics',
    client: '1337 Tech Explainers',
    roleEn: 'Motion Designer',
    roleFr: 'Motion Designer',
    software: ['Adobe After Effects'],
    tags: ['Motion Graphics', 'Code Animation', 'Explainer'],
    driveId: '1NuzHK4PDgktTKhdffF9l-H4VAJ6zHkKg',
  }),

  // ---------- 16. SHORTS (STRICTLY STANDALONE SINGLE/ONE-OFF 9:16 VIDEOS) ----------
  { ...richCastingVoixOff, order: orderSeq++ },
  makeProject({
    id: 'drive-primple-1',
    slug: 'primple-maroc-cod-ecommerce-ad',
    titleEn: 'Primple Maroc — COD & E-commerce UGC Ad',
    titleFr: 'Primple Maroc — Spot E-commerce & Livraison',
    descEn: 'Standalone Moroccan e-commerce commercial spotlighting order fulfillment clarity, branded captions, and studio framing.',
    descFr: 'Spot e-commerce indépendant mettant en avant la gestion de commandes avec sous-titrage sur mesure.',
    folderId: 'shorts',
    category: 'shorts',
    client: 'Primple Maroc',
    tags: ['Shorts', 'E-commerce', 'COD', 'Standalone'],
    driveId: '11_sj_2LTKxgtOY7rmrQSrG2cB2U7_Foi',
  }),
  makeProject({
    id: 'drive-talki-walkie-uhd',
    slug: 'talki-walkie-product-promo-uhd',
    titleEn: 'Talki Walkie — Product Promo (4K UHD)',
    titleFr: 'Talki Walkie — Spot Produit (4K UHD)',
    descEn: 'Standalone 4K UHD mobile product commercial featuring layered kinetic Arabic overlays across the presenter frame.',
    descFr: 'Spot produit 4K UHD indépendant avec incrustations typographiques animées sur plan créateur.',
    folderId: 'shorts',
    category: 'shorts',
    client: 'Talki Walkie',
    tags: ['Shorts', 'E-commerce', '4K UHD', 'Standalone'],
    driveId: '1KvFKgxdmjYGQwHqMu3e71OiW3U-4Iyya',
  }),
  makeProject({
    id: 'drive-mab-expo-cosy',
    slug: 'mab-expo-casablanca-event-promo',
    titleEn: 'MAB Expo — Casablanca Event Promo',
    titleFr: 'MAB Expo — Vidéo Promotionnelle Événement',
    descEn: 'Standalone vertical event commercial captured at ICEC Aïn Sebaâ for MAB Expo Casablanca.',
    descFr: 'Vidéo promotionnelle événementielle tournée à l’ICEC Aïn Sebaâ pour la 1ère édition du MAB Expo.',
    folderId: 'shorts',
    category: 'shorts',
    client: 'MAB Expo',
    tags: ['Shorts', 'E-commerce', 'Event Promo', 'Standalone'],
    driveId: '1_8sBAwAKz6LKr9-gF-xk8TD2xw5kWUWH',
  }),
  makeProject({
    id: 'drive-oka-1',
    slug: 'oka-stylized-vfx-motion-reel',
    titleEn: 'Oka — Stylized VFX & Motion Reel',
    titleFr: 'Oka — Montage VFX & Motion Stylisé',
    descEn: 'Standalone stylized showcase driven by inverted color flash VFX transitions and beat-synced sound design.',
    descFr: 'Montage vertical indépendant rythmé par des effets VFX stylisés et transitions synchronisées.',
    folderId: 'shorts',
    category: 'shorts',
    client: 'Oka',
    roleEn: 'Motion Designer & Video Editor',
    roleFr: 'Motion Designer & Monteur Vidéo',
    tags: ['Shorts', 'Motion Graphics', 'VFX', 'Standalone'],
    driveId: '1Kmq9iUYS8X1c03xBP7i2pRrvj3cuysjB',
  }),
  makeProject({
    id: 'drive-webrex-1',
    slug: 'webtrex-stylized-motion-reel',
    titleEn: 'Webtrex — Kinetic VFX Showcase',
    titleFr: 'Webtrex — Montage Motion & VFX',
    descEn: 'Standalone high-impact VFX-enhanced reel pairing rapid beat cuts with modern studio color flashes.',
    descFr: 'Montage indépendant associant effets visuels précis et coupes rythmées.',
    folderId: 'shorts',
    category: 'shorts',
    client: 'Webtrex',
    roleEn: 'Motion Designer & Video Editor',
    roleFr: 'Motion Designer & Monteur Vidéo',
    tags: ['Shorts', 'Motion Graphics', 'VFX', 'Standalone'],
    driveId: '1zQsQI0-u6q94JssoE9kwWeQaWc1LgTGt',
  }),
  makeProject({
    id: 'drive-fatna-1',
    slug: 'dr-fatna-clinical-desk-final',
    titleEn: 'Dr. Fatna — Clinical Desk Reel',
    titleFr: 'Dr. Fatna — Capsule Conseil Clinique',
    descEn: 'Standalone medical office educational reel blending authoritative clinical guidance with dynamic visual cuts.',
    descFr: 'Capsule éducative en cabinet médical associant expertise clinique et transitions dynamiques.',
    folderId: 'shorts',
    category: 'shorts',
    client: 'Dr. Fatna',
    tags: ['Shorts', 'Educational', 'Medical', 'Standalone'],
    driveId: '1I3p6F58LUu2bCasmk-zwbJH3U2rurJxn',
  }),
  makeProject({
    id: 'drive-hicham-school',
    slug: 'hicham-school-educational-reel',
    titleEn: 'Hicham School — Educational Creator Reel',
    titleFr: 'Hicham School — Capsule Créateur Éducatif',
    descEn: 'Standalone talking-head educational short crafted with clean audio isolation and expressive jump cuts.',
    descFr: 'Capsule éducative indépendante en studio avec traitement vocal soigné et rythme soutenu.',
    folderId: 'shorts',
    category: 'shorts',
    client: 'Hicham School',
    tags: ['Shorts', 'Educational', 'Standalone'],
    driveId: '1Ouc6roU5k63iEN5ELMPw3BdUEzyQKtlk',
  }),
  makeProject({
    id: 'drive-short-wach-1',
    slug: 'wach-creator-short-01',
    titleEn: 'Wach — Creator Vertical Edit',
    titleFr: 'Wach — Reel Créateur',
    descEn: 'Standalone social creator cut blending high-energy hook subtitles with clean studio rhythm.',
    descFr: 'Format court créateur indépendant mêlant sous-titres dynamiques et rythme percutant.',
    folderId: 'shorts',
    category: 'shorts',
    client: 'Independent Creator',
    tags: ['Shorts', 'Creator', 'Standalone'],
    driveId: '1rFCDU9lz3DyQ1Lo0Ju0533cKUR9wWnwp',
  }),
  makeProject({
    id: 'drive-short-coaching-2',
    slug: 'creator-coaching-short-02',
    titleEn: 'Creator Coaching — Retention Edit',
    titleFr: 'Creator Coaching — Montage Rétention',
    descEn: 'Standalone personal-brand short cutting straight to actionable insights with visual pacing.',
    descFr: 'Format court personal branding indépendant axé sur la rétention et la clarté du message.',
    folderId: 'shorts',
    category: 'shorts',
    client: 'Independent Creator',
    tags: ['Shorts', 'Creator', 'Standalone'],
    driveId: '1HlqzC_htAoQ2Lblh5FuDZkDmxbZUJykM',
  }),
  makeProject({
    id: 'drive-short-lifestyle-3',
    slug: 'lifestyle-creator-short-03',
    titleEn: 'Lifestyle Creator — Story Cut',
    titleFr: 'Lifestyle Creator — Capsule Sociale',
    descEn: 'Standalone creator story edit structured around clean dynamic captions and conversational cadence.',
    descFr: 'Montage créateur indépendant avec sous-titres dynamiques et rythme conversationnel naturel.',
    folderId: 'shorts',
    category: 'shorts',
    client: 'Independent Creator',
    tags: ['Shorts', 'Lifestyle', 'Standalone'],
    driveId: '1I4_Xrvye3Tix_HM-WtFYWo4wQmairsYl',
  }),
];

// =====================================================================
// 4. ALL WIP / PROCESSING / TEST & ARCHIVE BACKUP COPIES (PUBLISHED: FALSE)
// =====================================================================
const wipAndBackupDrafts = [
  // WIP & Revision Cuts from Drive 1
  makeProject({
    id: 'draft-talki-walkie-fhd',
    slug: 'talki-walkie-product-promo-fhd-draft',
    titleEn: 'Talki Walkie — Product Promo (FHD Alternate)',
    descEn: 'Full HD export copy of Talki Walkie alongside the 4K UHD master.',
    folderId: 'shorts',
    category: 'e-commerce',
    client: 'Talki Walkie',
    tags: ['Draft', 'FHD Export'],
    driveId: '1b_9v-L_T-C5xUM75Wq-0TRzpiqgzIGQm',
    published: false,
  }),
  makeProject({
    id: 'draft-voyage-1-without-ai',
    slug: 'voyage-abdelouahed-clean-cut-01-draft',
    titleEn: 'Voyage Abdelouahed — Cut #1 (Without AI)',
    descEn: 'Alternate clean cut of Voyage #1 without AI visual overlays.',
    folderId: 'voyage-abdelouahed',
    category: 'educational',
    client: 'Voyage Abdelouahed',
    tags: ['Draft', 'Alternate Cut'],
    driveId: '19B9fULYVWy3c9AgqesGEb5QLCwP2eas2',
    published: false,
  }),
  makeProject({
    id: 'draft-allo-test-41',
    slug: 'allo-rahik-under-test-4-1-draft',
    titleEn: 'Allo Rahik — Test Revision 4_1',
    descEn: 'Under-test edit variation from Allo Rahik.',
    folderId: 'allo-rahik-podcast',
    category: 'educational',
    client: 'MAMA RAHIK / Allo Rahik',
    tags: ['Draft', 'Under Test'],
    driveId: '1B2_vZasEqEtd7CrBel2ZRUh2Q1LBl0rQ',
    published: false,
  }),
  makeProject({
    id: 'draft-allo-test-5',
    slug: 'allo-rahik-under-test-5-draft',
    titleEn: 'Allo Rahik — Test Revision 5',
    descEn: 'Under-test edit variation #5 from Allo Rahik.',
    folderId: 'allo-rahik-podcast',
    category: 'educational',
    client: 'MAMA RAHIK / Allo Rahik',
    tags: ['Draft', 'Under Test'],
    driveId: '1a5wVfW1l_xAfcbZBK-hG_FMDjf9DoVOC',
    published: false,
  }),
  makeProject({
    id: 'draft-recette-modif-1',
    slug: 'les-recettes-rahik-modif-v1-draft',
    titleEn: 'Les Recettes Rahik — Modif V1 (Processing)',
    descEn: 'Processing revision pass for Les Recettes EP 1.',
    folderId: 'les-recettes-rahik',
    category: 'educational',
    client: 'MAMA RAHIK',
    tags: ['Draft', 'Processing'],
    driveId: '1EfZu1WkBWFwZxUJtDg4dPPiSKm8DdJ02',
    published: false,
  }),
  makeProject({
    id: 'draft-recette-modif-2',
    slug: 'les-recettes-rahik-modif-2-draft',
    titleEn: 'Les Recettes Rahik — Modif #2 (Processing)',
    descEn: 'Processing revision pass for Les Recettes EP 2.',
    folderId: 'les-recettes-rahik',
    category: 'educational',
    client: 'MAMA RAHIK',
    tags: ['Draft', 'Processing'],
    driveId: '1LQf8XmOukGedFUHA0GLRPJcMWj-_PtEb',
    published: false,
  }),
  makeProject({
    id: 'draft-recette-modif-3',
    slug: 'les-recettes-rahik-modif-3-draft',
    titleEn: 'Les Recettes Rahik — Modif #3 (Processing)',
    descEn: 'Processing revision pass A for Les Recettes EP 3.',
    folderId: 'les-recettes-rahik',
    category: 'educational',
    client: 'MAMA RAHIK',
    tags: ['Draft', 'Processing'],
    driveId: '1Xhk-oWg5m5suG7euGoMmI6c-NXqtl9Ki',
    published: false,
  }),
  makeProject({
    id: 'draft-recette-modif-3-1',
    slug: 'les-recettes-rahik-modif-3-1-draft',
    titleEn: 'Les Recettes Rahik — Modif #3_1 (Processing)',
    descEn: 'Processing revision pass B for Les Recettes EP 3.',
    folderId: 'les-recettes-rahik',
    category: 'educational',
    client: 'MAMA RAHIK',
    tags: ['Draft', 'Processing'],
    driveId: '1-X--Xtsrfe9qW5QCg7JZ6fwH2ENbfgw-',
    published: false,
  }),
  makeProject({
    id: 'draft-joue-role-processing',
    slug: 'mama-rahik-joue-role-v1-processing-draft',
    titleEn: 'Mama Rahik — Jeux de Rôle V1 (Processing Copy)',
    descEn: 'Duplicate processing copy of Jeux de Rôle V1.',
    folderId: 'mama-rahik-jeux-de-role',
    category: 'educational',
    client: 'MAMA RAHIK',
    tags: ['Draft', 'Processing'],
    driveId: '1WGYbH_l_nCX9eLza5ZnonbZIqRhKPRja',
    published: false,
  }),

  // Duplicate / Archive Copy Uploads from Drive 2 (published: false so zero duplicates appear live)
  makeProject({
    id: 'draft-arch-learn-programming-copy',
    slug: 'learn-programming-motion-copy-draft',
    titleEn: 'Learn Programming — Alternate Cut (Archive Draft)',
    descEn: 'Alternate upload of How to learn programming in After Effects folder.',
    folderId: 'after-effects-explainers',
    category: 'motion-graphics',
    client: '1337 Tech Explainers',
    tags: ['Draft', 'Archive Copy'],
    driveId: '12YbhzCE2jtCdVD4Kj5884J5iN72-jfU7',
    published: false,
  }),
  ...([
    ['tucoso-6-copy', 'TUCOSSO 6 (Archive Copy)', 'tucoso', 'e-commerce', 'TUCOSO', '1IPqKdig1CsJEYEogTXa0ZMutwmtyzYMc'],
    ['tucoso-7-copy', 'TUCOSSO 7 (Archive Copy)', 'tucoso', 'e-commerce', 'TUCOSO', '1SmumPc_U45kPQz7_XjwGJdu3CYvQ4Oyb'],
    ['tucoso-8-copy', 'TUCOSSO 8 (Archive Copy)', 'tucoso', 'e-commerce', 'TUCOSO', '1-yV808kZ92HV3fPjIso1llfkC02On2Ia'],
    ['tucoso-9-copy', 'TUCOSSO 9 (Archive Copy)', 'tucoso', 'e-commerce', 'TUCOSO', '11dzgSDGedScA-LW5m0xwsadaciEfuURu'],
    ['tucoso-1-copy', 'TUCOSSO 1 (Archive Copy)', 'tucoso', 'e-commerce', 'TUCOSO', '1BVC6YulaTtBPyvgOAZ-tHVY3LYzNZkXZ'],
    ['tucoso-2-copy', 'TUCOSSO 2 (Archive Copy)', 'tucoso', 'e-commerce', 'TUCOSO', '1F05tivHayW1x8nhVlB21QUhCIaq9nYpY'],
    ['tucoso-3-copy', 'TUCOSSO 3 (Archive Copy)', 'tucoso', 'e-commerce', 'TUCOSO', '1AAaKnNpR0wP_VFjOz90h7O_V9-7nOHvL'],
    ['tucoso-4-copy', 'TUCOSSO 4 (Archive Copy)', 'tucoso', 'e-commerce', 'TUCOSO', '1QpOwl1WzADH7dlBuqZ97vfczSp5RnP2X'],
    ['tucoso-5-copy', 'TUCOSSO 5 (Archive Copy)', 'tucoso', 'e-commerce', 'TUCOSO', '103JAU-nnys1BGP550_WgWuxwVPF-NtVw'],
    ['mama-v2-copy', 'MAMA RAHIK V2 (Archive Copy)', 'mama-rahik-commercial', 'e-commerce', 'MAMA RAHIK', '1avtAjOH0yiWpcBDucrjPhhKfj9bbTFjm'],
    ['mama-v3-copy', 'MAMA RAHIK V3 (Archive Copy)', 'mama-rahik-commercial', 'e-commerce', 'MAMA RAHIK', '1kS3YRyRyZZYSBimFIRMUHLVjfRi_b5NZ'],
    ['naza-1-copy', 'Nasa Agency V1 (Archive Copy)', 'naza-agency', 'e-commerce', 'Naza Agency', '1ZiZCshFKfEjp2iHG9WdzY5f9TIc_QBrW'],
    ['naza-2-copy', 'Nasa Agency V2 (Archive Copy)', 'naza-agency', 'e-commerce', 'Naza Agency', '1cBdlTOhDohBafl0yj9iYWf9JTBL-tiVr'],
    ['naza-3-copy', 'Nasa Agency V3 (Archive Copy)', 'naza-agency', 'e-commerce', 'Naza Agency', '1r7szueY2LgkWhXE-f_R06onEr_vsq9Tq'],
    ['talki-copy', 'TALKI WALKIE UHD (Archive Copy)', 'shorts', 'e-commerce', 'Talki Walkie', '1fh95mx9Gb4oA59PjSPGGQ5PMZvbtdmUv'],
    ['hicham-copy', 'Hicham School (Archive Copy)', 'shorts', 'educational', 'Hicham School', '1lwzkc3pq9iXWLobDEBZugYVwQvw4-HXK'],
    ['voyage1-copy', 'Voyage 1 (Archive Copy)', 'voyage-abdelouahed', 'educational', 'Voyage Abdelouahed', '1CnBtvfrYIDSF2O8AdRCUsfvZXAlgwj4U'],
    ['fatna-copy', 'Dr FATNA (Archive Copy)', 'shorts', 'educational', 'Dr. Fatna', '1Pk4wjzBOtL4FdI4uS9CsGhcwnNx_JCrp'],
    ['zyad-copy', 'DR LAFTIMI ZYAD (Archive Copy)', 'dr-zyad-laftimi', 'educational', 'Dr. Zyad Laftimi', '1bz-ZObTk2l78LKynKe3V-DZv0W5hJFNA'],
    ['taymya-1-copy', 'Dr Taymya Video 1 (Archive Copy)', 'dr-taymya', 'educational', 'Dr. Taymya', '1BO1QSU1qzyw0kH34yiR-DnajTpmSy4yr'],
    ['taymya-2-copy', 'Dr Taymya Video 2 (Archive Copy)', 'dr-taymya', 'educational', 'Dr. Taymya', '1r79ejFoeV8CjaSnAVHQbQY2nJtJ2tE7o'],
    ['laalaj-1-copy', 'Lalaaj 1 (Archive Copy)', 'laalaj-series', 'educational', 'Laalaj', '1yW783rjUxq-sBD_Y5sTQAiiqqJ4TwIX8'],
    ['laalaj-2-copy', 'Lalaaj 2 (Archive Copy)', 'laalaj-series', 'educational', 'Laalaj', '1Nxc9mbp8AbgjPXtxi6ksV3ojhUM0_LNt'],
    ['laalaj-3-copy', 'Lalaaj 3 (Archive Copy)', 'laalaj-series', 'educational', 'Laalaj', '1elDRniNMdjBKITqR4pe5BBJ5SXrvSUTw'],
    ['casting-copy', 'CastingVoixoff (Archive Copy)', 'shorts', 'shorts', 'CastingVoixOFF & Sawtia', '1xZb209196jKmuMG_FshVtygjwb7Pgue6'],
    ['glitch-copy', 'Glitch In The Matrix (Archive Copy)', 'mindset-podcast', 'educational', 'Mindset Podcast', '1EVu7j8S3TPNAJtDI92ZkavxiJM7jGgKB'],
    ['self-real-copy', 'Self Realization (Archive Copy)', 'mindset-podcast', 'educational', 'Mindset Podcast', '16VeRB6Gekw7WXyTCaUB00BqKd3z0efPo'],
    ['short1-copy', 'Short 1 (Archive Copy)', 'shorts', 'shorts', 'Independent Creator', '1DzIGbZa4xS0ymqYpwtyylc-wSEZfKkbj'],
    ['short2-copy', 'short 2 (Archive Copy)', 'shorts', 'shorts', 'Independent Creator', '1B7Be8SnDB_JNomUBHxgL2sdBZYUTtHM8'],
    ['short3-copy', 'short 3 (Archive Copy)', 'shorts', 'shorts', 'Independent Creator', '1QA4lXB927KEVV0Yunzq8PIb4WXcn1pBI'],
  ]).map(([suffix, titleEn, folderId, category, client, driveId]) =>
    makeProject({
      id: `draft-arch-${suffix}`,
      slug: `archive-${suffix}-draft`,
      titleEn,
      descEn: 'Backup copy found in archive Drive folder (stored as unpublished draft).',
      folderId,
      category,
      client,
      tags: ['Draft', 'Archive Duplicate'],
      driveId,
      published: false,
    })
  ),
];

// Preserved unpublished case studies (SidePark project-2, Attijariwafa Bank project-3, TUCOSO draft project-5)
const remainingLegacyDrafts = ['project-2', 'project-3', 'project-5']
  .map((id) => baseProjectsMap.get(id))
  .filter(Boolean)
  .map((proj) => ({
    ...proj,
    published: false,
    featured: false,
    folderId: 'general',
    categories: proj.id === 'project-3' ? ['motion-graphics'] : ['e-commerce'],
    order: orderSeq++,
  }));

const combinedProjects = [...allProjects, ...wipAndBackupDrafts, ...remainingLegacyDrafts];

// =====================================================================
// 5. STRICT INTEGRITY ASSERTIONS BEFORE SEEDING
// =====================================================================
const seenIds = new Set();
const seenSlugs = new Set();
const seenUrls = new Set();

for (const p of combinedProjects) {
  if (seenIds.has(p.id)) throw new Error(`Duplicate ID: ${p.id}`);
  if (seenSlugs.has(p.slug)) throw new Error(`Duplicate slug: ${p.slug}`);
  if (seenUrls.has(p.videoUrl)) throw new Error(`Duplicate videoUrl: ${p.videoUrl} (${p.id})`);
  seenIds.add(p.id);
  seenSlugs.add(p.slug);
  seenUrls.add(p.videoUrl);
}

for (const folder of FOLDERS) {
  const pubInFolder = combinedProjects.filter((p) => p.published && p.folderId === folder.id);
  const featuredInFolder = pubInFolder.filter((p) => p.featured);
  if (pubInFolder.length === 0) {
    throw new Error(`Folder ${folder.id} has 0 published videos!`);
  }
  if (featuredInFolder.length !== 1) {
    throw new Error(`Folder ${folder.id} must have exactly 1 featured Best One video, found ${featuredInFolder.length}`);
  }
}

for (const p of combinedProjects.filter((x) => x.published)) {
  const isLongCat = (p.categories || []).includes('long');
  if (p.aspectRatio === '16:9' && !isLongCat) {
    throw new Error(`Published 16:9 project ${p.id} must belong to category 'long'!`);
  }
  if (p.aspectRatio !== '16:9' && isLongCat) {
    throw new Error(`Published non-16:9 project ${p.id} cannot belong to category 'long'!`);
  }
}

const localizedSettings = {
  ...baseStore.settings,
  editorTitle: {
    ...baseStore.settings.editorTitle,
    ar: 'مونتير فيديو إبداعي ومصمم موشن جرافيك',
  },
  bioSummary: {
    ...baseStore.settings.bioSummary,
    ar: 'مونتير فيديو بخبرة مهنية تمتد لسنتين في صياغة أعمال ديناميكية موجّهة للنتائج لصالح العلامات التجارية والوكالات وصنّاع المحتوى. متخصص في الفيديوهات العمودية عالية الاستبقاء (Reels وTikTok) والسرد البصري الطويل، مع إتقان تام لبرامج Premiere Pro وAfter Effects والالتزام الصارم بالمواعيد وجودة التنفيذ.',
  },
  whatsappStarterMessage: {
    ...baseStore.settings.whatsappStarterMessage,
    ar: 'مرحباً حسام، أود مناقشة مشروع مونتاج فيديو معك.',
  },
};

const localizedExperiences = (baseStore.experiences || []).map((exp) => {
  const arMap = {
    'exp-1': {
      titleAr: 'مونتير فيديو مستقل للتجارة الإلكترونية والإعلانات',
      respAr: [
        'إنتاج إعلانات بيع مباشر لمتاجر إلكترونية ووكالات شريكة مثل TUCOSO وNaza Agency.',
        'مونتاج فيديوهات إطلاق منتجات من بينها حملة MAMA RAHIK التي تجاوزت 100 ألف مشاهدة عضوية.',
        'إعداد فيديوهات طبية توعوية وترويجية لعيادات وأطباء العيون.',
      ],
      achAr: 'حققت حملة MAMA RAHIK أكثر من 100,000 مشاهدة عضوية.',
    },
    'exp-2': {
      titleAr: 'مصوّر ومونتير فيديو',
      respAr: [
        'تصوير ميداني احترافي وضبط الكادر والإضاءة في مشاريع متنوعة.',
        'تطوير مهارات After Effects وإنجاز تصاميم موشن جرافيك متقدمة.',
        'مونتاج الفيديوهات الترويجية ومحتوى منصات التواصل الاجتماعي للعملاء.',
      ],
    },
    'exp-3': {
      titleAr: 'مونتير فيديو ومصمم موشن جرافيك',
      respAr: [
        'صناعة فيديوهات حديثة وسريعة الإيقاع لقطاع العقارات والشركات مثل SidePark وإقامات أجيال.',
        'إنجاز إعلانات وفيديوهات مؤسسية لعلامات كبرى مثل التجاري وفا بنك ونادي المسيرين CDD.',
        'إدارة كاملة للمونتاج ومحتوى UGC لمنصات الصوت والإعلام مثل CastingVoixOFF وSawtia.',
      ],
    },
    'exp-4': {
      titleAr: 'مونتير فيديو',
      respAr: [
        'مونتاج مقاطع ريلز ترويجية ديناميكية ومحتوى تفاعلي لعملاء الوكالة.',
      ],
    },
  };
  const extra = arMap[exp.id];
  if (!extra) return exp;
  return {
    ...exp,
    title: { ...exp.title, ar: extra.titleAr },
    responsibilities: { ...exp.responsibilities, ar: extra.respAr },
    ...(exp.verifiedAchievement && extra.achAr
      ? { verifiedAchievement: { ...exp.verifiedAchievement, ar: extra.achAr } }
      : {}),
  };
});

const localizedEducation = (baseStore.education || []).map((edu) => {
  if (edu.id === 'edu-1') {
    return {
      ...edu,
      program: { ...edu.program, ar: 'تكوين صناعة المحتوى والإنتاج الإعلامي' },
      focusAreas: {
        ...edu.focusAreas,
        ar: ['التسويق الرقمي', 'العلامة الشخصية', 'إدارة المجتمعات', 'التصميم الجرافيكي', 'الإنتاج السمعي البصري'],
      },
    };
  }
  if (edu.id === 'edu-2') {
    return {
      ...edu,
      program: { ...edu.program, ar: 'الإجازة في التجارة الدولية' },
      focusAreas: {
        ...edu.focusAreas,
        ar: ['استراتيجيات التجارة الدولية', 'التسويق والتواصل التجاري', 'التحليل الاقتصادي وإدارة المشاريع'],
      },
    };
  }
  return edu;
});

const localizedSkills = (baseStore.skills || []).map((sg) => {
  const arTitles = {
    'skill-group-video': 'المونتاج والموشن جرافيك',
    'skill-group-digital': 'الأدوات الرقمية والإنتاج',
    'skill-group-professional': 'نقاط القوة المهنية',
  };
  return {
    ...sg,
    title: { ...sg.title, ar: arTitles[sg.id] || sg.title.en },
  };
});

const localizedLanguages = (baseStore.languages || []).map((l) => {
  const map = {
    'lang-ar': { name: 'العربية', level: 'اللغة الأم' },
    'lang-en': { name: 'الإنجليزية', level: 'B2 — إتقان مهني عملي' },
    'lang-fr': { name: 'الفرنسية', level: 'A2 — مستوى أساسي للتواصل' },
  };
  const arL = map[l.id];
  if (!arL) return l;
  return {
    ...l,
    name: { ...l.name, ar: arL.name },
    level: { ...l.level, ar: arL.level },
  };
});

const finalPayload = {
  settings: localizedSettings,
  categories: CATEGORIES,
  folders: FOLDERS,
  services: SERVICES,
  experiences: localizedExperiences,
  education: localizedEducation,
  skills: localizedSkills,
  languages: localizedLanguages,
  projects: combinedProjects,
};

console.log('Reorganized Portfolio Summary:');
console.log('  Categories:', CATEGORIES.map((c) => c.name.en).join(' | '));
console.log('  Folders count:', FOLDERS.length);
for (const folder of FOLDERS) {
  const pub = combinedProjects.filter((p) => p.published && p.folderId === folder.id);
  const best = pub.find((p) => p.featured);
  console.log(`    - ${folder.name.en} (${folder.id}): ${pub.length} published | Best One: "${best?.title.en}"`);
}
console.log('  Total published:', combinedProjects.filter((p) => p.published).length);
console.log('  Total drafts:', combinedProjects.filter((p) => !p.published).length);
console.log('  Total projects:', combinedProjects.length);

async function main() {
  console.log(`\nUpserting into Supabase (${supabaseUrl}) table "evoless_portfolio_store"...`);
  const { error: upsertErr } = await supabase.from('evoless_portfolio_store').upsert({
    id: 'main',
    data: finalPayload,
    updated_at: new Date().toISOString(),
  });

  if (upsertErr) {
    console.error('Supabase Upsert FAILED:', upsertErr);
    process.exit(1);
  }

  const { data: verifyRow, error: readErr } = await supabase
    .from('evoless_portfolio_store')
    .select('id, updated_at, data')
    .eq('id', 'main')
    .single();

  if (readErr || !verifyRow?.data) {
    console.error('Supabase Read-Back FAILED:', readErr);
    process.exit(1);
  }

  console.log('\n[VERIFIED LIVE ON SUPABASE]');
  console.log('  Updated at:', verifyRow.updated_at);
  console.log('  Folders count:', verifyRow.data.folders?.length);
  console.log('  Published projects:', verifyRow.data.projects?.filter((p) => p.published).length);
  console.log('  Total projects:', verifyRow.data.projects?.length);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
