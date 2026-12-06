#!/usr/bin/env node

/**
 * One-time Supabase Seeding Script for Evoless Portfolio
 * Reads credentials from .env.local (SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY),
 * preserves existing settings/services/experiences/education/skills/languages and project-1..5,
 * organizes all 61 extracted Google Drive videos into E-commerce, Shorts, and Motion Graphics,
 * and upserts into public.evoless_portfolio_store (id = 'main').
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

// 3 Clean Folders
const CLEAN_FOLDERS = [
  {
    id: 'e-commerce',
    slug: 'e-commerce',
    name: { en: 'E-commerce', fr: 'E-commerce' },
    description: {
      en: 'High-CTR product commercials, UGC creatives, and direct-response ads built for conversion.',
      fr: 'Spots publicitaires produits, créatives UGC et vidéos e-commerce orientées conversion.',
    },
    order: 1,
  },
  {
    id: 'shorts',
    slug: 'shorts',
    name: { en: 'Shorts', fr: 'Shorts & Reels' },
    description: {
      en: 'High-retention vertical Reels, TikToks, medical explainers, creator series, and podcast clips.',
      fr: 'Reels verticaux, TikToks, capsules médicales, séries créateurs et extraits de podcast à haute rétention.',
    },
    order: 2,
  },
  {
    id: 'motion-graphics',
    slug: 'motion-graphics',
    name: { en: 'Motion Graphics', fr: 'Motion Design' },
    description: {
      en: 'After Effects kinetic enhancements, stylized visual effects, and rhythmic motion design.',
      fr: 'Animations After Effects, typographie cinétique, effets visuels stylisés et motion design.',
    },
    order: 3,
  },
];

// Clean Categories (primary 3 + legacy keys for preserved draft case studies)
const CLEAN_CATEGORIES = [
  { id: 'e-commerce', slug: 'e-commerce', name: { en: 'E-commerce', fr: 'E-commerce' }, order: 1 },
  { id: 'shorts', slug: 'shorts', name: { en: 'Shorts', fr: 'Shorts & Reels' }, order: 2 },
  { id: 'motion-graphics', slug: 'motion-graphics', name: { en: 'Motion Graphics', fr: 'Motion Design' }, order: 3 },
  { id: 'ads-commercials', slug: 'ads-commercials', name: { en: 'Ads & Commercials', fr: 'Publicités & Spots' }, order: 4 },
  { id: 'ugc-performance', slug: 'ugc-performance', name: { en: 'UGC & Performance Creative', fr: 'UGC & Vidéos de Performance' }, order: 5 },
  { id: 'brand-films', slug: 'brand-films', name: { en: 'Brand Films', fr: 'Films de Marque' }, order: 6 },
];

// Helper to build a full Google Drive video project matching src/types/portfolio.ts & src/lib/video-utils.ts
function buildDriveProject({
  id,
  slug,
  titleEn,
  titleFr,
  descEn,
  descFr,
  folderId,
  client,
  roleEn = 'Video Editor',
  roleFr = 'Monteur Vidéo',
  software = ['Adobe Premiere Pro', 'Adobe After Effects'],
  tags = [],
  driveId,
  published = true,
  featured = false,
  order,
  briefEn,
  briefFr,
}) {
  return {
    id,
    slug,
    title: { en: titleEn, fr: titleFr || titleEn },
    shortDescription: { en: descEn, fr: descFr || descEn },
    categories: [folderId],
    folderId,
    tags,
    year: '2026',
    client,
    role: { en: roleEn, fr: roleFr },
    format: '9:16 Vertical Reel (1080x1920)',
    aspectRatio: '9:16',
    software,
    thumbnail: `https://drive.google.com/thumbnail?id=${driveId}&sz=w1280`,
    previewVideo: '',
    videoProvider: 'googledrive',
    videoUrl: `https://drive.google.com/file/d/${driveId}/preview`,
    brief: {
      en: briefEn || descEn,
      fr: briefFr || descFr || descEn,
    },
    creativeApproach: {},
    breakdowns: [],
    results: { metrics: [], description: { en: '', fr: '' } },
    editorsNotes: { note: { en: '', fr: '' }, detailThatMatters: { en: '', fr: '' } },
    featured,
    published,
    order,
  };
}

// 1. Preserve existing project-1..5
// Map project-1 (which already uses MAMA RAHIK V1 ID: 1V1lwUS2SwUfSl_o9buqnsVHLwR7vYA4_) to 'e-commerce' & published: true (no duplicate MAMA RAHIK V1)
// Keep project-2..5 preserved as unpublished drafts
const preservedDraftProjects = (baseStore.projects || []).map((proj, idx) => {
  if (proj.id === 'project-1') {
    return {
      ...proj,
      folderId: 'e-commerce',
      categories: ['e-commerce'],
      thumbnail: 'https://drive.google.com/thumbnail?id=1V1lwUS2SwUfSl_o9buqnsVHLwR7vYA4_&sz=w1280',
      videoProvider: 'googledrive',
      videoUrl: 'https://drive.google.com/file/d/1V1lwUS2SwUfSl_o9buqnsVHLwR7vYA4_/preview',
      published: true,
      featured: false, // TUCOSSO 7 is Best One for E-commerce
      order: 14,
    };
  }
  return {
    ...proj,
    published: false,
    featured: false,
    folderId: 'general',
    order: 61 + idx,
  };
});

// 2. Remaining 60 unique Google Drive videos organized by folder & priority order
const driveProjects = [
  // ==================== E-COMMERCE ====================
  buildDriveProject({
    id: 'drive-tucoso-7',
    slug: 'tucoso-conversion-ad-07',
    titleEn: 'TUCOSO — Conversion Ad Cut #7',
    titleFr: 'TUCOSO — Publicité E-commerce #7',
    descEn: 'Flagship high-CTR vertical e-commerce spot combining an immediate scroll-stopping hook, crisp audio ducking, and direct conversion pacing.',
    descFr: 'Spot e-commerce vertical phare à fort CTR combinant une accroche immédiate, un sound design dynamique et un rythme orienté conversion.',
    folderId: 'e-commerce',
    client: 'TUCOSO / Stay in Media',
    roleEn: 'Performance Video Editor',
    roleFr: 'Monteur Vidéo Performance',
    software: ['Adobe Premiere Pro', 'After Effects', 'CapCut'],
    tags: ['E-commerce', 'Direct Response', 'UGC', 'TUCOSO', 'High CTR'],
    driveId: '1OD09CmWx3rF4gZIHLLY-GQ9koF_AesCE',
    published: true,
    featured: true, // Best One for E-commerce
    order: 1,
  }),
  buildDriveProject({
    id: 'drive-tucoso-1',
    slug: 'tucoso-medical-studio-ad-01',
    titleEn: 'TUCOSO — Studio Product Ad #1',
    titleFr: 'TUCOSO — Spot Produit Studio #1',
    descEn: 'Direct-response presenter ad engineered for paid social campaigns, blending crisp product authority with retention-driven cutdowns.',
    descFr: 'Publicité face caméra orientée acquisition payante alliant crédibilité produit et montage rythmé pour maximiser la rétention.',
    folderId: 'e-commerce',
    client: 'TUCOSO / Stay in Media',
    roleEn: 'Performance Video Editor',
    roleFr: 'Monteur Vidéo Performance',
    software: ['Adobe Premiere Pro', 'CapCut'],
    tags: ['E-commerce', 'UGC', 'TUCOSO', 'Meta Ads'],
    driveId: '1xWlRhyBTQz25jlF7gEx2P5_6biBaucou',
    published: true,
    order: 2,
  }),
  buildDriveProject({
    id: 'drive-tucoso-2',
    slug: 'tucoso-conversion-ad-02',
    titleEn: 'TUCOSO — Conversion Ad Cut #2',
    titleFr: 'TUCOSO — Publicité E-commerce #2',
    descEn: 'Fast-paced e-commerce creative with tested opening hook variations for TikTok and Instagram Ads.',
    descFr: 'Créative e-commerce dynamique avec variations d’accroches testées pour campagnes TikTok et Meta Ads.',
    folderId: 'e-commerce',
    client: 'TUCOSO / Stay in Media',
    tags: ['E-commerce', 'TikTok Ads', 'TUCOSO'],
    driveId: '16dJQgdZ12fdXmrBTxvduYkzpGbIZIKZY',
    published: true,
    order: 3,
  }),
  buildDriveProject({
    id: 'drive-tucoso-3',
    slug: 'tucoso-conversion-ad-03',
    titleEn: 'TUCOSO — Conversion Ad Cut #3',
    titleFr: 'TUCOSO — Publicité E-commerce #3',
    descEn: 'Benefit-driven social commercial structured around a clean problem-solution narrative in 9:16 vertical format.',
    descFr: 'Spot social axé bénéfices structuré autour d’une démonstration problème-solution efficace en format vertical.',
    folderId: 'e-commerce',
    client: 'TUCOSO / Stay in Media',
    tags: ['E-commerce', 'Direct Response', 'TUCOSO'],
    driveId: '1SLAmMXJFHmcaWsdZwKxKpVasdhoAB88Z',
    published: true,
    order: 4,
  }),
  buildDriveProject({
    id: 'drive-tucoso-4',
    slug: 'tucoso-conversion-ad-04',
    titleEn: 'TUCOSO — Conversion Ad Cut #4',
    titleFr: 'TUCOSO — Publicité E-commerce #4',
    descEn: 'Performance social ad leveraging punchy pattern interrupts, sound effects, and dynamic captions.',
    descFr: 'Publicité sociale exploitant des ruptures visuelles percutantes, effets sonores et sous-titrage dynamique.',
    folderId: 'e-commerce',
    client: 'TUCOSO / Stay in Media',
    tags: ['E-commerce', 'TUCOSO', 'Hook Pacing'],
    driveId: '1YECULus7yWqFnHrSFZGu7dBWoTHKjOA6',
    published: true,
    order: 5,
  }),
  buildDriveProject({
    id: 'drive-tucoso-5',
    slug: 'tucoso-conversion-ad-05',
    titleEn: 'TUCOSO — Conversion Ad Cut #5',
    titleFr: 'TUCOSO — Publicité E-commerce #5',
    descEn: 'High-retention paid social variation tailored to minimize CPA and hold viewer attention past the first 3 seconds.',
    descFr: 'Variation publicitaire à haute rétention conçue pour réduire le CPA et maintenir l’attention dès les 3 premières secondes.',
    folderId: 'e-commerce',
    client: 'TUCOSO / Stay in Media',
    tags: ['E-commerce', 'Paid Social', 'TUCOSO'],
    driveId: '1fxuXVwJTzuwg5MZdSQBsax4LmWRcCql0',
    published: true,
    order: 6,
  }),
  buildDriveProject({
    id: 'drive-tucoso-6',
    slug: 'tucoso-conversion-ad-06',
    titleEn: 'TUCOSO — Conversion Ad Cut #6',
    titleFr: 'TUCOSO — Publicité E-commerce #6',
    descEn: 'Direct-to-consumer commercial spot edited for rapid benefit articulation and strong CTA clarity.',
    descFr: 'Spot commercial D2C monté pour exposer rapidement la proposition de valeur et optimiser l’appel à l’action.',
    folderId: 'e-commerce',
    client: 'TUCOSO / Stay in Media',
    tags: ['E-commerce', 'D2C', 'TUCOSO'],
    driveId: '1w5lr3w4BrcZPvln-2lvOC7T_5kn77GQj',
    published: true,
    order: 7,
  }),
  buildDriveProject({
    id: 'drive-tucoso-8',
    slug: 'tucoso-conversion-ad-08',
    titleEn: 'TUCOSO — Conversion Ad Cut #8',
    titleFr: 'TUCOSO — Publicité E-commerce #8',
    descEn: 'Vertical UGC campaign cut designed for mobile feed impact with tight rhythm and animated text overlays.',
    descFr: 'Montage UGC vertical pensé pour l’impact mobile avec rythme serré et titrages animés.',
    folderId: 'e-commerce',
    client: 'TUCOSO / Stay in Media',
    tags: ['E-commerce', 'UGC', 'TUCOSO'],
    driveId: '16JfF7yuxhY9ttwhN8qBA09yiDxEWv7oN',
    published: true,
    order: 8,
  }),
  buildDriveProject({
    id: 'drive-tucoso-9',
    slug: 'tucoso-conversion-ad-09',
    titleEn: 'TUCOSO — Conversion Ad Cut #9',
    titleFr: 'TUCOSO — Publicité E-commerce #9',
    descEn: 'Conversion campaign edit focusing on clear testimonial pacing and sharp visual transitions.',
    descFr: 'Montage campagne conversion mettant en avant un témoignage fluide et des transitions nettes.',
    folderId: 'e-commerce',
    client: 'TUCOSO / Stay in Media',
    tags: ['E-commerce', 'Conversion', 'TUCOSO'],
    driveId: '15sY-wLGKvSVP2gW6OmTqMpNRSs75_UGh',
    published: true,
    order: 9,
  }),
  buildDriveProject({
    id: 'drive-naza-1',
    slug: 'naza-agency-performance-v1',
    titleEn: 'Naza Agency — Performance Creative V1',
    titleFr: 'Naza Agency — Créative Performance V1',
    descEn: 'Agency e-commerce video ad enhanced with glowing kinetic Arabic typography overlays and high-energy delivery.',
    descFr: 'Publicité e-commerce d’agence enrichie de typographie arabe cinétique lumineuse et d’un montage dynamique.',
    folderId: 'e-commerce',
    client: 'Naza Agency / Stay in Media',
    tags: ['E-commerce', 'Naza Agency', 'Kinetic Captions'],
    driveId: '17BicX9gjt1MLiTyOrZQw6yL0D3aVFh2p',
    published: true,
    order: 10,
  }),
  buildDriveProject({
    id: 'drive-naza-2',
    slug: 'naza-agency-performance-v2',
    titleEn: 'Naza Agency — Performance Creative V2',
    titleFr: 'Naza Agency — Créative Performance V2',
    descEn: 'High-retention agency campaign variant featuring tight breath-removal cuts and synchronized visual cues.',
    descFr: 'Variante publicitaire à haute rétention avec coupes resserrées et repères visuels synchronisés.',
    folderId: 'e-commerce',
    client: 'Naza Agency / Stay in Media',
    tags: ['E-commerce', 'Naza Agency', 'Social Ads'],
    driveId: '1a42dBXGptCJjupdd_KKb-2vWd85ZgTiS',
    published: true,
    order: 11,
  }),
  buildDriveProject({
    id: 'drive-naza-3',
    slug: 'naza-agency-performance-v3',
    titleEn: 'Naza Agency — Performance Creative V3',
    titleFr: 'Naza Agency — Créative Performance V3',
    descEn: 'Third iteration of the Naza Agency ad suite, crafted for systematic A/B creative testing across social channels.',
    descFr: 'Troisième itération publicitaire pour Naza Agency destinée à l’A/B testing créatif sur les réseaux sociaux.',
    folderId: 'e-commerce',
    client: 'Naza Agency / Stay in Media',
    tags: ['E-commerce', 'Naza Agency', 'A/B Testing'],
    driveId: '1JegyOBfIg56nOtEFIkzWQVcqrKNOCCTL',
    published: true,
    order: 12,
  }),
  buildDriveProject({
    id: 'drive-primple-1',
    slug: 'primple-maroc-cod-ecommerce-ad',
    titleEn: 'Primple Maroc — E-commerce & COD Campaign Ad',
    titleFr: 'Primple Maroc — Spot E-commerce & Livraison',
    descEn: 'Moroccan e-commerce commercial spotlighting order fulfillment clarity, custom branded captions, and clean studio framing.',
    descFr: 'Spot e-commerce marocain mettant en avant la gestion de commandes, avec sous-titres soignés et cadrage studio.',
    folderId: 'e-commerce',
    client: 'Primple Maroc',
    tags: ['E-commerce', 'COD', 'Commercial', 'Morocco'],
    driveId: '11_sj_2LTKxgtOY7rmrQSrG2cB2U7_Foi',
    published: true,
    order: 13,
  }),
  // (order: 14 is project-1: MAMA RAHIK — Product Launch Campaign)
  buildDriveProject({
    id: 'drive-mama-rahik-v2',
    slug: 'mama-rahik-product-launch-v2',
    titleEn: 'MAMA RAHIK — Product Launch Spot V2',
    titleFr: 'MAMA RAHIK — Spot Lancement Produit V2',
    descEn: 'Second commercial cut of the MAMA RAHIK campaign featuring animated waveform graphics and hook variation testing.',
    descFr: 'Deuxième montage commercial MAMA RAHIK intégrant des animations d’onde sonore et une variation d’accroche.',
    folderId: 'e-commerce',
    client: 'MAMA RAHIK / Stay in Media',
    tags: ['E-commerce', 'MAMA RAHIK', 'Waveform', 'Commercial'],
    driveId: '1tjQ3unRa3U4Mdak-zmrTS41LkjW10z7q',
    published: true,
    order: 15,
  }),
  buildDriveProject({
    id: 'drive-mama-rahik-v3',
    slug: 'mama-rahik-product-launch-v3',
    titleEn: 'MAMA RAHIK — Product Launch Spot V3',
    titleFr: 'MAMA RAHIK — Spot Lancement Produit V3',
    descEn: 'Third direct-response commercial spot for MAMA RAHIK pairing voiceover storytelling with tactile foley polish.',
    descFr: 'Troisième spot publicitaire MAMA RAHIK associant narration voix off et finitions sonores foley.',
    folderId: 'e-commerce',
    client: 'MAMA RAHIK / Stay in Media',
    tags: ['E-commerce', 'MAMA RAHIK', 'Product Ad'],
    driveId: '1_eLO9xzrcdQ3TGzBaMuxo-N0QYZs1FaG',
    published: true,
    order: 16,
  }),
  buildDriveProject({
    id: 'drive-talki-walkie-uhd',
    slug: 'talki-walkie-product-promo-uhd',
    titleEn: 'Talki Walkie — Product Promo (4K UHD)',
    titleFr: 'Talki Walkie — Spot Produit (4K UHD)',
    descEn: 'Dynamic handheld tech & mobile product commercial featuring layered motion text overlays across the talent frame.',
    descFr: 'Spot produit dynamique avec incrustations typographiques animées sur plan créateur en format vertical 4K UHD.',
    folderId: 'e-commerce',
    client: 'Talki Walkie',
    tags: ['E-commerce', 'Product Promo', '4K UHD', 'Motion Overlays'],
    driveId: '1KvFKgxdmjYGQwHqMu3e71OiW3U-4Iyya',
    published: true,
    order: 17,
  }),
  buildDriveProject({
    id: 'drive-talki-walkie-fhd',
    slug: 'talki-walkie-product-promo-fhd-draft',
    titleEn: 'Talki Walkie — Product Promo (FHD Alternate)',
    titleFr: 'Talki Walkie — Spot Produit (Version FHD)',
    descEn: 'Full HD export copy of the Talki Walkie commercial edit kept in Studio drafts alongside the 4K UHD master.',
    descFr: 'Export Full HD du spot Talki Walkie conservé en brouillon dans Studio aux côtés du master 4K UHD.',
    folderId: 'e-commerce',
    client: 'Talki Walkie',
    tags: ['E-commerce', 'FHD Export', 'Draft'],
    driveId: '1b_9v-L_T-C5xUM75Wq-0TRzpiqgzIGQm',
    published: false,
    order: 18,
  }),

  // ==================== MOTION GRAPHICS ====================
  buildDriveProject({
    id: 'drive-laalaj-ae-4',
    slug: 'laalaj-after-effects-motion-reel-04',
    titleEn: 'Laalaj — After Effects Motion Reel #4',
    titleFr: 'Laalaj — Montage Motion After Effects #4',
    descEn: 'After Effects enhanced short-form edit layering smooth kinetic callouts, speed ramps, and polished visual transitions.',
    descFr: 'Montage vertical enrichi sur After Effects intégrant des habillages cinétiques fluides, speed ramps et transitions graphiques.',
    folderId: 'motion-graphics',
    client: 'Laalaj',
    roleEn: 'Motion Designer & Video Editor',
    roleFr: 'Motion Designer & Monteur Vidéo',
    software: ['Adobe After Effects', 'Adobe Premiere Pro'],
    tags: ['Motion Graphics', 'After Effects', 'Kinetic Type', 'Laalaj'],
    driveId: '1pcQy2Wau2sqvsCEP3o5pyNYCR-HiczKB',
    published: true,
    featured: true, // Best One for Motion Graphics
    order: 19,
  }),
  buildDriveProject({
    id: 'drive-laalaj-ae-5',
    slug: 'laalaj-after-effects-motion-reel-05',
    titleEn: 'Laalaj — After Effects Motion Reel #5',
    titleFr: 'Laalaj — Montage Motion After Effects #5',
    descEn: 'After Effects motion compositing piece reinforcing spoken points with crisp animated graphics and ambient visual accents.',
    descFr: 'Séquence de compositing motion After Effects renforçant le propos par des incrustations animées précises.',
    folderId: 'motion-graphics',
    client: 'Laalaj',
    roleEn: 'Motion Designer & Video Editor',
    roleFr: 'Motion Designer & Monteur Vidéo',
    software: ['Adobe After Effects', 'Adobe Premiere Pro'],
    tags: ['Motion Graphics', 'After Effects', 'Laalaj'],
    driveId: '1-qKq9DOgOG79qNvlCr9N8DRe6dCXSUuz',
    published: true,
    order: 20,
  }),
  buildDriveProject({
    id: 'drive-laalaj-ae-6',
    slug: 'laalaj-after-effects-motion-reel-06',
    titleEn: 'Laalaj — After Effects Motion Reel #6',
    titleFr: 'Laalaj — Montage Motion After Effects #6',
    descEn: 'Custom After Effects motion polish edit with keyframed graphical emphasis and cohesive color harmony.',
    descFr: 'Montage peaufiné sur After Effects avec mise en relief graphique par images clés et harmonie colorimétrique.',
    folderId: 'motion-graphics',
    client: 'Laalaj',
    roleEn: 'Motion Designer & Video Editor',
    roleFr: 'Motion Designer & Monteur Vidéo',
    software: ['Adobe After Effects', 'Adobe Premiere Pro'],
    tags: ['Motion Graphics', 'After Effects', 'Laalaj'],
    driveId: '1FnNGyT7PLPmp038jdLYw-EWMoOgo_ZhX',
    published: true,
    order: 21,
  }),
  buildDriveProject({
    id: 'drive-oka-1',
    slug: 'oka-stylized-vfx-motion-reel',
    titleEn: 'Oka — Stylized VFX & Motion Edit',
    titleFr: 'Oka — Montage VFX & Motion Stylisé',
    descEn: 'Dynamic vertical showcase driven by inverted color flash effects, beat-synced VFX transitions, and punchy sound design.',
    descFr: 'Montage vertical dynamique rythmé par des effets visuels stylisés, flashs inversés et transitions synchronisées au son.',
    folderId: 'motion-graphics',
    client: 'Oka',
    roleEn: 'Motion Designer & Video Editor',
    roleFr: 'Motion Designer & Monteur Vidéo',
    software: ['Adobe After Effects', 'Adobe Premiere Pro'],
    tags: ['Motion Graphics', 'VFX', 'After Effects', 'Oka'],
    driveId: '1Kmq9iUYS8X1c03xBP7i2pRrvj3cuysjB',
    published: true,
    order: 22,
  }),
  buildDriveProject({
    id: 'drive-webrex-1',
    slug: 'webtrex-stylized-motion-reel',
    titleEn: 'Webtrex — Stylized VFX & Kinetic Edit',
    titleFr: 'Webtrex — Montage Motion & VFX Stylisé',
    descEn: 'High-impact motion-enhanced edit pairing crisp visual effects, rapid beat cuts, and modern lighting polish.',
    descFr: 'Montage à fort impact associant effets visuels précis, coupes rythmées et traitement lumineux moderne.',
    folderId: 'motion-graphics',
    client: 'Webtrex',
    roleEn: 'Motion Designer & Video Editor',
    roleFr: 'Motion Designer & Monteur Vidéo',
    software: ['Adobe After Effects', 'Adobe Premiere Pro'],
    tags: ['Motion Graphics', 'VFX', 'Webtrex'],
    driveId: '1zQsQI0-u6q94JssoE9kwWeQaWc1LgTGt',
    published: true,
    order: 23,
  }),

  // ==================== SHORTS ====================
  buildDriveProject({
    id: 'drive-mama-podcast',
    slug: 'allo-rahik-podcast-highlight',
    titleEn: 'Allo Rahik — Studio Podcast Highlight',
    titleFr: 'Allo Rahik — Extrait Podcast Studio',
    descEn: 'Flagship short-form studio podcast clip edited for maximum conversational flow, acoustic clarity, and vertical audience retention.',
    descFr: 'Extrait phare du podcast studio Allo Rahik monté pour une fluidité conversationnelle, une clarté audio optimale et une forte rétention.',
    folderId: 'shorts',
    client: 'MAMA RAHIK / Allo Rahik',
    roleEn: 'Video Editor & Sound Designer',
    roleFr: 'Monteur Vidéo & Sound Designer',
    software: ['Adobe Premiere Pro', 'Adobe After Effects'],
    tags: ['Shorts', 'Podcast Clip', 'Vertical Reel', 'Allo Rahik'],
    driveId: '17UwFURtotIXv_i6FboDxLLtaxejmiBbm',
    published: true,
    featured: true, // Best One for Shorts
    order: 24,
  }),
  buildDriveProject({
    id: 'drive-allo-ep2',
    slug: 'allo-rahik-episode-02',
    titleEn: 'Allo Rahik — Episode 2 Short',
    titleFr: 'Allo Rahik — Épisode 2 (Format Court)',
    descEn: 'Vertical episodic call-in format cut with snappy reaction timing and clean multicam pacing.',
    descFr: 'Format court épisodique monté avec un timing réactif précis et un rythme dynamique.',
    folderId: 'shorts',
    client: 'MAMA RAHIK / Allo Rahik',
    tags: ['Shorts', 'Reels', 'Allo Rahik'],
    driveId: '10Bd4XPGtgk9MeyU8Pyf_hk-Avsk1BI5S',
    published: true,
    order: 25,
  }),
  buildDriveProject({
    id: 'drive-allo-ep3',
    slug: 'allo-rahik-episode-03',
    titleEn: 'Allo Rahik — Episode 3 Short',
    titleFr: 'Allo Rahik — Épisode 3 (Format Court)',
    descEn: 'Short-form narrative segment maintaining dialogue momentum and visual rhythm across mobile feeds.',
    descFr: 'Capsule narrative verticale maintenant le dynamisme du dialogue et le rythme visuel.',
    folderId: 'shorts',
    client: 'MAMA RAHIK / Allo Rahik',
    tags: ['Shorts', 'Reels', 'Allo Rahik'],
    driveId: '1HpTld9O7wW0JlJ5CqBr-4Q-E7YZxRN9z',
    published: true,
    order: 26,
  }),
  buildDriveProject({
    id: 'drive-allo-ep4',
    slug: 'allo-rahik-episode-04',
    titleEn: 'Allo Rahik — Episode 4 Short',
    titleFr: 'Allo Rahik — Épisode 4 (Format Court)',
    descEn: 'Fourth episode of the Allo Rahik short-form series, structured with clean hook cuts and studio voice enhancement.',
    descFr: 'Quatrième épisode de la série Allo Rahik structuré avec une accroche nette et un traitement vocal studio.',
    folderId: 'shorts',
    client: 'MAMA RAHIK / Allo Rahik',
    tags: ['Shorts', 'Reels', 'Allo Rahik'],
    driveId: '1gWHWb0x9otqsLI5VZUWFexBpTcZ8l012',
    published: true,
    order: 27,
  }),
  buildDriveProject({
    id: 'drive-allo-clip-21',
    slug: 'allo-rahik-vertical-clip-02',
    titleEn: 'Allo Rahik — Vertical Clip #2',
    titleFr: 'Allo Rahik — Capsule Verticale #2',
    descEn: 'Tight vertical highlight edit extracting key audience storytelling moments for TikTok and Reels.',
    descFr: 'Montage vertical ciblé mettant en valeur les temps forts narratifs pour TikTok et Reels.',
    folderId: 'shorts',
    client: 'MAMA RAHIK / Allo Rahik',
    tags: ['Shorts', 'TikTok', 'Allo Rahik'],
    driveId: '1LZn0DR75JV9Qc8bcOHMENVeXMHAmV3TU',
    published: true,
    order: 28,
  }),
  buildDriveProject({
    id: 'drive-allo-clip-4',
    slug: 'allo-rahik-vertical-clip-04',
    titleEn: 'Allo Rahik — Vertical Clip #4',
    titleFr: 'Allo Rahik — Capsule Verticale #4',
    descEn: 'Retention-focused short edit removing dead air and sharpening punchline timing.',
    descFr: 'Montage court axé rétention avec suppression des temps morts et réglage précis du tempo.',
    folderId: 'shorts',
    client: 'MAMA RAHIK / Allo Rahik',
    tags: ['Shorts', 'TikTok', 'Allo Rahik'],
    driveId: '1bj26GF27mnG478PfQSCD1936SpMJgqru',
    published: true,
    order: 29,
  }),
  buildDriveProject({
    id: 'drive-joue-role-1',
    slug: 'mama-rahik-jeux-de-role-ep1',
    titleEn: 'Mama Rahik — Jeux de Rôle Skit V1',
    titleFr: 'Mama Rahik — Jeux de Rôle Épisode 1',
    descEn: 'Vertical comedy/roleplay skit edit featuring crisp comedic timing, reaction punch-ins, and foley accents.',
    descFr: 'Montage de sketch vertical avec sens du timing comique, zooms d’expression et effets sonores.',
    folderId: 'shorts',
    client: 'MAMA RAHIK',
    tags: ['Shorts', 'Roleplay Skit', 'Reels'],
    driveId: '1mZVwxyBcnyaJ1XoNM_qlstWtTn6TBHtm',
    published: true,
    order: 30,
  }),
  buildDriveProject({
    id: 'drive-joue-role-2',
    slug: 'mama-rahik-jeux-de-role-ep2',
    titleEn: 'Mama Rahik — Jeux de Rôle Skit V2',
    titleFr: 'Mama Rahik — Jeux de Rôle Épisode 2',
    descEn: 'Fast-cut roleplay episode edited to sustain dialogue rhythm across vertical mobile feeds.',
    descFr: 'Épisode de mise en scène rythmé pour maintenir la fluidité du dialogue sur mobile.',
    folderId: 'shorts',
    client: 'MAMA RAHIK',
    tags: ['Shorts', 'Roleplay Skit', 'Reels'],
    driveId: '13c9q329ajJKWB4RqF7ebPt9cuBwpze74',
    published: true,
    order: 31,
  }),
  buildDriveProject({
    id: 'drive-joue-role-3',
    slug: 'mama-rahik-jeux-de-role-ep3',
    titleEn: 'Mama Rahik — Jeux de Rôle Skit V3',
    titleFr: 'Mama Rahik — Jeux de Rôle Épisode 3',
    descEn: 'Third installment in the Jeux de Rôle series combining narrative clarity with snappy jump cuts.',
    descFr: 'Troisième volet de la série Jeux de Rôle alliant lisibilité narrative et coupes dynamiques.',
    folderId: 'shorts',
    client: 'MAMA RAHIK',
    tags: ['Shorts', 'Roleplay Skit', 'Reels'],
    driveId: '1xVtPbUeo6XLtOGd0KVOadLwnrRiwTyai',
    published: true,
    order: 32,
  }),
  buildDriveProject({
    id: 'drive-recette-ep1',
    slug: 'les-recettes-rahik-ep1',
    titleEn: 'Les Recettes Rahik — Episode 1 Reel',
    titleFr: 'Les Recettes Rahik — Épisode 1',
    descEn: 'Lifestyle recipe short-form episode balanced with warm studio color grading and clear instructional flow.',
    descFr: 'Épisode recette vertical combinant étalonnage chaleureux et narration fluide.',
    folderId: 'shorts',
    client: 'MAMA RAHIK',
    tags: ['Shorts', 'Reels', 'Lifestyle'],
    driveId: '1PTUAN4EWRr6YR00gf_Hyrz_VcJwfhwjw',
    published: true,
    order: 33,
  }),
  buildDriveProject({
    id: 'drive-recette-ep2',
    slug: 'les-recettes-rahik-ep2',
    titleEn: 'Les Recettes Rahik — Episode 2 Reel',
    titleFr: 'Les Recettes Rahik — Épisode 2',
    descEn: 'Engaging vertical lifestyle episode tailored for organic social reach and shareability.',
    descFr: 'Épisode court lifestyle conçu pour optimiser l’engagement organique et le partage.',
    folderId: 'shorts',
    client: 'MAMA RAHIK',
    tags: ['Shorts', 'Reels', 'Lifestyle'],
    driveId: '1DLoXetyUzSItf91irep_2Zz8rA6X-U6I',
    published: true,
    order: 34,
  }),
  buildDriveProject({
    id: 'drive-recette-ep3',
    slug: 'les-recettes-rahik-ep3',
    titleEn: 'Les Recettes Rahik — Episode 3 Reel',
    titleFr: 'Les Recettes Rahik — Épisode 3',
    descEn: 'Third episode in the Les Recettes series delivering crisp audio balancing and clean vertical composition.',
    descFr: 'Troisième épisode de la série Les Recettes avec mixage audio soigné et cadrage vertical épuré.',
    folderId: 'shorts',
    client: 'MAMA RAHIK',
    tags: ['Shorts', 'Reels', 'Lifestyle'],
    driveId: '1Gmh6kPqbCLamQkKbczVgrkaW-8m63DgX',
    published: true,
    order: 35,
  }),
  buildDriveProject({
    id: 'drive-zyad-1',
    slug: 'dr-zyad-laftimi-ophthalmology-reel-01',
    titleEn: 'Dr. Zyad Laftimi — Ophthalmology Reel #1',
    titleFr: 'Dr. Zyad Laftimi — Capsule Ophtalmologie #1',
    descEn: 'Educational eye-care vertical reel edited with crisp medical authority, clean pacing, and subtle visual retention cues.',
    descFr: 'Vidéo éducative en ophtalmologie montée avec précision éditoriale, rythme clair et repères visuels de rétention.',
    folderId: 'shorts',
    client: 'Dr. Zyad Laftimi (Ophtalmologue)',
    tags: ['Shorts', 'Medical', 'Ophthalmology', 'Educational'],
    driveId: '1SkhJN8zSKeGgj9DXOEfa1QpiiX89tQ-U',
    published: true,
    order: 36,
  }),
  buildDriveProject({
    id: 'drive-zyad-2',
    slug: 'dr-zyad-laftimi-ophthalmology-reel-02',
    titleEn: 'Dr. Zyad Laftimi — Ophthalmology Reel #2',
    titleFr: 'Dr. Zyad Laftimi — Capsule Ophtalmologie #2',
    descEn: 'Medical talking-head short turning clinical eye health guidance into approachable, high-retention social content.',
    descFr: 'Format court médical transformant des conseils ophtalmologiques en contenu social accessible à haute rétention.',
    folderId: 'shorts',
    client: 'Dr. Zyad Laftimi (Ophtalmologue)',
    tags: ['Shorts', 'Medical', 'Ophthalmology'],
    driveId: '1VRX_CJZP-aZUEE17bFZB6wv4t0S8QBeF',
    published: true,
    order: 37,
  }),
  buildDriveProject({
    id: 'drive-zyad-3',
    slug: 'dr-zyad-laftimi-ophthalmology-reel-03',
    titleEn: 'Dr. Zyad Laftimi — Ophthalmology Reel #3',
    titleFr: 'Dr. Zyad Laftimi — Capsule Ophtalmologie #3',
    descEn: 'Structured clinical awareness reel balancing tight cutaways with clean studio lighting and crisp dialogue.',
    descFr: 'Capsule de sensibilisation médicale associant plans de coupe nets et son clair.',
    folderId: 'shorts',
    client: 'Dr. Zyad Laftimi (Ophtalmologue)',
    tags: ['Shorts', 'Medical', 'Ophthalmology'],
    driveId: '1YIp3VMK5W1YjSxWkeUYT1rBzUQB6fNNf',
    published: true,
    order: 38,
  }),
  buildDriveProject({
    id: 'drive-zyad-4',
    slug: 'dr-zyad-laftimi-ophthalmology-reel-04',
    titleEn: 'Dr. Zyad Laftimi — Ophthalmology Reel #4',
    titleFr: 'Dr. Zyad Laftimi — Capsule Ophtalmologie #4',
    descEn: 'Educational specialist Reel edited for patient trust, clear pacing, and high completion rates.',
    descFr: 'Reel médical conçu pour renforcer la confiance des patients et maximiser la complétion.',
    folderId: 'shorts',
    client: 'Dr. Zyad Laftimi (Ophtalmologue)',
    tags: ['Shorts', 'Medical', 'Ophthalmology'],
    driveId: '1W5SNLIlExZGQDgdqVBRnuyKkM1KCywu8',
    published: true,
    order: 39,
  }),
  buildDriveProject({
    id: 'drive-zyad-5',
    slug: 'dr-zyad-laftimi-ophthalmology-reel-05',
    titleEn: 'Dr. Zyad Laftimi — Ophthalmology Reel #5',
    titleFr: 'Dr. Zyad Laftimi — Capsule Ophtalmologie #5',
    descEn: 'Fifth volume in Dr. Zyad Laftimi’s clinic awareness series featuring restrained lower-third motion emphasis.',
    descFr: 'Cinquième épisode de la série clinique du Dr Zyad Laftimi avec habillage sobre et ciblé.',
    folderId: 'shorts',
    client: 'Dr. Zyad Laftimi (Ophtalmologue)',
    tags: ['Shorts', 'Medical', 'Ophthalmology'],
    driveId: '1Pne2QH3xwJ3dL33uQg6obsw3oZusq1kr',
    published: true,
    order: 40,
  }),
  buildDriveProject({
    id: 'drive-zyad-6',
    slug: 'dr-zyad-laftimi-ophthalmology-reel-06',
    titleEn: 'Dr. Zyad Laftimi — Ophthalmology Reel #6',
    titleFr: 'Dr. Zyad Laftimi — Capsule Ophtalmologie #6',
    descEn: 'Vertical medical advisory reel engineered with snappy opening hooks and voiceover clarity.',
    descFr: 'Capsule médicale verticale structurée autour d’une accroche directe et d’une voix cristalline.',
    folderId: 'shorts',
    client: 'Dr. Zyad Laftimi (Ophtalmologue)',
    tags: ['Shorts', 'Medical', 'Ophthalmology'],
    driveId: '13FWb7BnLsZkYk85turLr3Zl6cd62p-yp',
    published: true,
    order: 41,
  }),
  buildDriveProject({
    id: 'drive-taymya-1',
    slug: 'dr-taymya-medical-short-01',
    titleEn: 'Dr. Taymya — Medical Educational Short #1',
    titleFr: 'Dr. Taymya — Capsule Éducative Médicale #1',
    descEn: 'High-clarity healthcare vertical video turning complex medical advice into crisp, engaging social storytelling.',
    descFr: 'Vidéo santé verticale vulgarisant les conseils médicaux avec dynamisme et clarté visuelle.',
    folderId: 'shorts',
    client: 'Dr. Taymya',
    tags: ['Shorts', 'Medical', 'Educational', 'Reels'],
    driveId: '17AK8u2umecGP9EpoxfWj_z0rRU8nQpdT',
    published: true,
    order: 42,
  }),
  buildDriveProject({
    id: 'drive-taymya-2',
    slug: 'dr-taymya-medical-short-02',
    titleEn: 'Dr. Taymya — Medical Educational Short #2',
    titleFr: 'Dr. Taymya — Capsule Éducative Médicale #2',
    descEn: 'Follow-up educational clinic Reel structured around brisk conversational cuts and subtle sound design.',
    descFr: 'Deuxième capsule éducative clinique montée avec des coupes vives et un habillage sonore subtil.',
    folderId: 'shorts',
    client: 'Dr. Taymya',
    tags: ['Shorts', 'Medical', 'Educational', 'Reels'],
    driveId: '1pvfohwkDJ-JENkIqEqqKkXYmLBqgoIjX',
    published: true,
    order: 43,
  }),
  buildDriveProject({
    id: 'drive-fatna-1',
    slug: 'dr-fatna-clinical-desk-final',
    titleEn: 'Dr. Fatna — Clinical Advisory Reel',
    titleFr: 'Dr. Fatna — Capsule Conseil Clinique',
    descEn: 'Vertical medical office reel blending authoritative clinical guidance with punchy visual transitions.',
    descFr: 'Reel médical en cabinet associant expertise clinique et transitions visuelles dynamiques.',
    folderId: 'shorts',
    client: 'Dr. Fatna',
    tags: ['Shorts', 'Medical', 'Clinical', 'Reels'],
    driveId: '1I3p6F58LUu2bCasmk-zwbJH3U2rurJxn',
    published: true,
    order: 44,
  }),
  buildDriveProject({
    id: 'drive-hicham-school',
    slug: 'hicham-school-educational-reel',
    titleEn: 'Hicham School — Educational Creator Reel',
    titleFr: 'Hicham School — Capsule Créateur Éducatif',
    descEn: 'Warm studio talking-head educational short crafted with clean audio isolation, expressive jump cuts, and dynamic pacing.',
    descFr: 'Capsule éducative en studio chaleureux avec traitement vocal soigné et rythme de coupe soutenu.',
    folderId: 'shorts',
    client: 'Hicham School',
    tags: ['Shorts', 'Education', 'Talking Head', 'Reels'],
    driveId: '1Ouc6roU5k63iEN5ELMPw3BdUEzyQKtlk',
    published: true,
    order: 45,
  }),
  buildDriveProject({
    id: 'drive-laalaj-1',
    slug: 'laalaj-talking-head-reel-01',
    titleEn: 'Laalaj — Studio Talking-Head Reel #1',
    titleFr: 'Laalaj — Reel Studio Face Caméra #1',
    descEn: 'Creator talking-head short edited for brisk social pacing, clean studio grade, and high viewer completion.',
    descFr: 'Reel créateur face caméra monté pour un rythme dynamique et un étalonnage studio homogène.',
    folderId: 'shorts',
    client: 'Laalaj',
    tags: ['Shorts', 'Creator', 'Reels', 'Laalaj'],
    driveId: '1QvvOUEXuZ52l_OYEojbDsbvlBYZ5WCyO',
    published: true,
    order: 46,
  }),
  buildDriveProject({
    id: 'drive-laalaj-2',
    slug: 'laalaj-talking-head-reel-02',
    titleEn: 'Laalaj — Studio Talking-Head Reel #2',
    titleFr: 'Laalaj — Reel Studio Face Caméra #2',
    descEn: 'Short-form creator monologue refined with punch-in emphasis cuts and balanced vocal presence.',
    descFr: 'Monologue vertical rythmé par des zooms d’emphase et une présence vocale équilibrée.',
    folderId: 'shorts',
    client: 'Laalaj',
    tags: ['Shorts', 'Creator', 'Reels', 'Laalaj'],
    driveId: '1_zIw0LUCjsGXYrkrCP884z_vt8Fouteb',
    published: true,
    order: 47,
  }),
  buildDriveProject({
    id: 'drive-laalaj-3',
    slug: 'laalaj-talking-head-reel-03',
    titleEn: 'Laalaj — Studio Talking-Head Reel #3',
    titleFr: 'Laalaj — Reel Studio Face Caméra #3',
    descEn: 'Retention-oriented creator short cutting out pauses while preserving natural storytelling cadence.',
    descFr: 'Montage créateur axé rétention préservant le naturel de la diction tout en accélérant le rythme.',
    folderId: 'shorts',
    client: 'Laalaj',
    tags: ['Shorts', 'Creator', 'Reels', 'Laalaj'],
    driveId: '1_H0I2XcY5aae555lC85CNOszyeb07YKc',
    published: true,
    order: 48,
  }),
  buildDriveProject({
    id: 'drive-laalaj-4',
    slug: 'laalaj-talking-head-reel-04',
    titleEn: 'Laalaj — Studio Talking-Head Reel #4',
    titleFr: 'Laalaj — Reel Studio Face Caméra #4',
    descEn: 'Base vertical cut of episode 4 tailored for crisp Instagram Reels and TikTok distribution.',
    descFr: 'Version éditoriale verticale de l’épisode 4 optimisée pour Instagram Reels et TikTok.',
    folderId: 'shorts',
    client: 'Laalaj',
    tags: ['Shorts', 'Creator', 'Reels', 'Laalaj'],
    driveId: '1NARy-3-r1PxjmU-OT5vIYMLLV5YRPKkj',
    published: true,
    order: 49,
  }),
  buildDriveProject({
    id: 'drive-laalaj-5',
    slug: 'laalaj-talking-head-reel-05',
    titleEn: 'Laalaj — Studio Talking-Head Reel #5',
    titleFr: 'Laalaj — Reel Studio Face Caméra #5',
    descEn: 'Base vertical cut of episode 5 engineered around visual beat cuts and conversational clarity.',
    descFr: 'Montage de l’épisode 5 structuré autour de coupes rythmiques et d’une diction claire.',
    folderId: 'shorts',
    client: 'Laalaj',
    tags: ['Shorts', 'Creator', 'Reels', 'Laalaj'],
    driveId: '1fBTT6ORLyXswQvxv7knbk1xK6ugwkjxZ',
    published: true,
    order: 50,
  }),
  buildDriveProject({
    id: 'drive-laalaj-6',
    slug: 'laalaj-talking-head-reel-06',
    titleEn: 'Laalaj — Studio Talking-Head Reel #6',
    titleFr: 'Laalaj — Reel Studio Face Caméra #6',
    descEn: 'Sixth studio Reel entry showcasing consistent color warmth and responsive social pacing.',
    descFr: 'Sixième capsule studio offrant une colorimétrie chaleureuse et un rythme social soutenu.',
    folderId: 'shorts',
    client: 'Laalaj',
    tags: ['Shorts', 'Creator', 'Reels', 'Laalaj'],
    driveId: '1NGU1tEnu4oBuEtn3O8n1KFIpwn-x53ac',
    published: true,
    order: 51,
  }),
  buildDriveProject({
    id: 'drive-voyage-1-ai',
    slug: 'voyage-abdelouahed-ai-travel-short-01',
    titleEn: 'Voyage Abdelouahed — AI-Enhanced Travel Short #1',
    titleFr: 'Voyage Abdelouahed — Reel Voyage Enrichi IA #1',
    descEn: 'Travel narrative Reel incorporating AI visual enhancements, cinematic atmosphere, and vertical storytelling pacing.',
    descFr: 'Reel voyage intégrant des enrichissements visuels par IA, une atmosphère cinématique et un rythme narratif vertical.',
    folderId: 'shorts',
    client: 'Voyage Abdelouahed',
    tags: ['Shorts', 'Travel', 'AI Visuals', 'Reels'],
    driveId: '1SEDdgioV7_qf9LCzguG7w8oPgRzyEZPK',
    published: true,
    order: 52,
  }),
  buildDriveProject({
    id: 'drive-voyage-2',
    slug: 'voyage-abdelouahed-travel-short-02',
    titleEn: 'Voyage Abdelouahed — Travel Narrative Short #2',
    titleFr: 'Voyage Abdelouahed — Reel Voyage #2',
    descEn: 'Second vertical travel campaign edit combining smooth destination pacing with crisp social storytelling.',
    descFr: 'Deuxième capsule voyage verticale mêlant rythme d’évasion fluide et narration sociale percutante.',
    folderId: 'shorts',
    client: 'Voyage Abdelouahed',
    tags: ['Shorts', 'Travel', 'Reels'],
    driveId: '1D9dlz4jN8g7Pr1MRW8-3bBXSDsEZZ_Ic',
    published: true,
    order: 53,
  }),

  // ==================== DRAFTS (WIP / PROCESSING / UNDER TEST / DUPLICATES) ====================
  buildDriveProject({
    id: 'drive-voyage-1-clean-draft',
    slug: 'voyage-abdelouahed-clean-cut-01-draft',
    titleEn: 'Voyage Abdelouahed — Travel Short #1 (Without AI)',
    titleFr: 'Voyage Abdelouahed — Reel Voyage #1 (Sans IA)',
    descEn: 'Alternate clean cut of Voyage #1 without AI visual overlays (kept as draft in Studio).',
    descFr: 'Version alternative sans effets IA du premier montage Voyage (conservée en brouillon).',
    folderId: 'shorts',
    client: 'Voyage Abdelouahed',
    tags: ['Shorts', 'Draft', 'Alternate Cut'],
    driveId: '19B9fULYVWy3c9AgqesGEb5QLCwP2eas2',
    published: false,
    order: 54,
  }),
  buildDriveProject({
    id: 'drive-allo-test-41',
    slug: 'allo-rahik-under-test-4-1-draft',
    titleEn: 'Allo Rahik — Test Revision 4_1',
    titleFr: 'Allo Rahik — Révision Test 4_1',
    descEn: 'Under-test edit variation from Allo Rahik (saved as unpublished draft).',
    descFr: 'Version en cours de test de la série Allo Rahik (brouillon non publié).',
    folderId: 'shorts',
    client: 'MAMA RAHIK / Allo Rahik',
    tags: ['Shorts', 'Draft', 'Under Test'],
    driveId: '1B2_vZasEqEtd7CrBel2ZRUh2Q1LBl0rQ',
    published: false,
    order: 55,
  }),
  buildDriveProject({
    id: 'drive-allo-test-5',
    slug: 'allo-rahik-under-test-5-draft',
    titleEn: 'Allo Rahik — Test Revision 5',
    titleFr: 'Allo Rahik — Révision Test 5',
    descEn: 'Under-test edit variation #5 from Allo Rahik (saved as unpublished draft).',
    descFr: 'Version en cours de test #5 de la série Allo Rahik (brouillon non publié).',
    folderId: 'shorts',
    client: 'MAMA RAHIK / Allo Rahik',
    tags: ['Shorts', 'Draft', 'Under Test'],
    driveId: '1a5wVfW1l_xAfcbZBK-hG_FMDjf9DoVOC',
    published: false,
    order: 56,
  }),
  buildDriveProject({
    id: 'drive-recette-modif-1',
    slug: 'les-recettes-rahik-modif-v1-draft',
    titleEn: 'Les Recettes Rahik — Modif V1 (Processing)',
    titleFr: 'Les Recettes Rahik — Modification V1',
    descEn: 'Processing revision pass for Les Recettes EP 1 (saved as unpublished draft).',
    descFr: 'Passe de modification pour Les Recettes EP 1 (brouillon non publié).',
    folderId: 'shorts',
    client: 'MAMA RAHIK',
    tags: ['Shorts', 'Draft', 'Processing'],
    driveId: '1EfZu1WkBWFwZxUJtDg4dPPiSKm8DdJ02',
    published: false,
    order: 57,
  }),
  buildDriveProject({
    id: 'drive-recette-modif-2',
    slug: 'les-recettes-rahik-modif-2-draft',
    titleEn: 'Les Recettes Rahik — Modif #2 (Processing)',
    titleFr: 'Les Recettes Rahik — Modification #2',
    descEn: 'Processing revision pass for Les Recettes EP 2 (saved as unpublished draft).',
    descFr: 'Passe de modification pour Les Recettes EP 2 (brouillon non publié).',
    folderId: 'shorts',
    client: 'MAMA RAHIK',
    tags: ['Shorts', 'Draft', 'Processing'],
    driveId: '1LQf8XmOukGedFUHA0GLRPJcMWj-_PtEb',
    published: false,
    order: 58,
  }),
  buildDriveProject({
    id: 'drive-recette-modif-3',
    slug: 'les-recettes-rahik-modif-3-draft',
    titleEn: 'Les Recettes Rahik — Modif #3 (Processing)',
    titleFr: 'Les Recettes Rahik — Modification #3',
    descEn: 'Processing revision pass A for Les Recettes EP 3 (saved as unpublished draft).',
    descFr: 'Passe de modification A pour Les Recettes EP 3 (brouillon non publié).',
    folderId: 'shorts',
    client: 'MAMA RAHIK',
    tags: ['Shorts', 'Draft', 'Processing'],
    driveId: '1Xhk-oWg5m5suG7euGoMmI6c-NXqtl9Ki',
    published: false,
    order: 59,
  }),
  buildDriveProject({
    id: 'drive-recette-modif-3-1',
    slug: 'les-recettes-rahik-modif-3-1-draft',
    titleEn: 'Les Recettes Rahik — Modif #3_1 (Processing)',
    titleFr: 'Les Recettes Rahik — Modification #3_1',
    descEn: 'Processing revision pass B for Les Recettes EP 3 (saved as unpublished draft).',
    descFr: 'Passe de modification B pour Les Recettes EP 3 (brouillon non publié).',
    folderId: 'shorts',
    client: 'MAMA RAHIK',
    tags: ['Shorts', 'Draft', 'Processing'],
    driveId: '1-X--Xtsrfe9qW5QCg7JZ6fwH2ENbfgw-',
    published: false,
    order: 60,
  }),
  buildDriveProject({
    id: 'drive-joue-role-processing-copy',
    slug: 'mama-rahik-joue-role-v1-processing-draft',
    titleEn: 'Mama Rahik — Jeux de Rôle V1 (Processing Copy)',
    titleFr: 'Mama Rahik — Jeux de Rôle V1 (Copie Processing)',
    descEn: 'Duplicate processing upload of Jeux de Rôle V1 (saved as unpublished draft).',
    descFr: 'Copie en traitement de Jeux de Rôle V1 (brouillon non publié).',
    folderId: 'shorts',
    client: 'MAMA RAHIK',
    tags: ['Shorts', 'Draft', 'Processing'],
    driveId: '1WGYbH_l_nCX9eLza5ZnonbZIqRhKPRja',
    published: false,
    order: 61,
  }),
];

const finalPayload = {
  settings: baseStore.settings,
  categories: CLEAN_CATEGORIES,
  folders: CLEAN_FOLDERS,
  services: baseStore.services,
  experiences: baseStore.experiences,
  education: baseStore.education,
  skills: baseStore.skills,
  languages: baseStore.languages,
  projects: [...driveProjects, ...preservedDraftProjects].sort((a, b) => a.order - b.order),
};

// Sanity checks before write
const slugSet = new Set();
for (const p of finalPayload.projects) {
  if (slugSet.has(p.slug)) {
    throw new Error(`Duplicate slug detected: ${p.slug}`);
  }
  slugSet.add(p.slug);
}

const publishedCounts = {
  'e-commerce': finalPayload.projects.filter(p => p.published && p.folderId === 'e-commerce').length,
  'shorts': finalPayload.projects.filter(p => p.published && p.folderId === 'shorts').length,
  'motion-graphics': finalPayload.projects.filter(p => p.published && p.folderId === 'motion-graphics').length,
};

const draftCount = finalPayload.projects.filter(p => !p.published).length;

console.log('Prepared Portfolio Payload:');
console.log('  Folders:', finalPayload.folders.map(f => f.id).join(', '));
console.log('  Total projects:', finalPayload.projects.length);
console.log('  Published counts:', publishedCounts);
console.log('  Draft count:', draftCount);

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

  // Read back and verify directly from Supabase!
  const { data: verifyRow, error: readErr } = await supabase
    .from('evoless_portfolio_store')
    .select('id, updated_at, data')
    .eq('id', 'main')
    .single();

  if (readErr || !verifyRow?.data) {
    console.error('Supabase Read-Back FAILED:', readErr);
    process.exit(1);
  }

  const stored = verifyRow.data;
  const featuredByFolder = {};
  for (const folder of stored.folders) {
    featuredByFolder[folder.id] = stored.projects
      .filter(p => p.folderId === folder.id && p.published && p.featured)
      .map(p => p.title.en);
  }

  console.log('\n[VERIFIED LIVE ON SUPABASE]');
  console.log('  Updated at:', verifyRow.updated_at);
  console.log('  Folders count:', stored.folders?.length);
  console.log('  Projects count:', stored.projects?.length);
  console.log('  Best One highlights:', featuredByFolder);
  console.log('  Settings brandName:', stored.settings?.brandName, '| Editor:', stored.settings?.editorName);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
