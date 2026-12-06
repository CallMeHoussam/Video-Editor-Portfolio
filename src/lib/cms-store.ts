import fs from 'fs';
import path from 'path';
import { unstable_cache } from 'next/cache';
import {
  PortfolioData,
  Project,
  Folder,
  SiteSettings,
  Category,
  Service,
  WorkExperience,
  Education,
  SkillGroup
} from '@/types/portfolio';
import { initialPortfolioData } from '@/data/initial-data';
import {
  loadPortfolioDataFromDb,
  savePortfolioDataToDb,
  seedPortfolioDataInDbIfEmpty,
  getDbConfigStatus,
  PersistentDbProvider
} from './persistent-db';

const DATA_FILE_PATH = path.join(process.cwd(), 'data', 'portfolio-store.json');

// Memory cache only used within an active runtime when DB is unavailable
let memoryStore: PortfolioData | null = null;

export interface SavePortfolioResult {
  success: boolean;
  provider: PersistentDbProvider;
  code?: 'PERSISTENCE_NOT_CONFIGURED' | 'PERSISTENCE_WRITE_FAILED' | 'READ_ONLY_FS';
  error?: string;
}

const DEFAULT_FOLDERS: Folder[] = [
  {
    id: 'tucoso',
    slug: 'tucoso',
    name: { en: 'TUCOSO', fr: 'TUCOSO' },
    description: {
      en: 'High-CTR e-commerce & commercial video edits engineered for conversion.',
      fr: 'Montages publicitaires et e-commerce haute conversion.'
    },
    order: 1
  },
  {
    id: 'naza-agency',
    slug: 'naza-agency',
    name: { en: 'NAZA AGENCY', fr: 'AGENCE NAZA' },
    description: {
      en: 'Creative agency collaborations, brand spots, and performance campaigns.',
      fr: 'Collaborations agence, spots publicitaires et campagnes de performance.'
    },
    order: 2
  },
  {
    id: 'mama-rahik',
    slug: 'mama-rahik',
    name: { en: 'MAMA RAHIK', fr: 'MAMA RAHIK' },
    description: {
      en: 'Flagship product launch campaign with 100k+ organic views.',
      fr: 'Campagne de lancement produit ayant généré plus de 100 000 vues organiques.'
    },
    order: 3
  },
  {
    id: 'personal-projects',
    slug: 'personal-projects',
    name: { en: 'PERSONAL PROJECTS', fr: 'PROJETS PERSONNELS' },
    description: {
      en: 'Creative explorations, voice talent series, and kinetic experiments.',
      fr: 'Explorations créatives, séries voix off et expérimentations cinétiques.'
    },
    order: 4
  },
  {
    id: 'motion-graphics',
    slug: 'motion-graphics',
    name: { en: 'MOTION GRAPHICS', fr: 'MOTION DESIGN' },
    description: {
      en: 'Visual enhancements, kinetic typography, and animated overlays.',
      fr: 'Habillage visuel, typographie dynamique et incrustations animées.'
    },
    order: 5
  },
  {
    id: 'brand-films',
    slug: 'brand-films',
    name: { en: 'BRAND FILMS', fr: 'FILMS DE MARQUE' },
    description: {
      en: 'Cinematic corporate and architectural showcases.',
      fr: 'Films institutionnels et présentations architecturales cinématographiques.'
    },
    order: 6
  }
];

export function isVercelRuntime(): boolean {
  return Boolean(process.env.VERCEL || process.env.VERCEL_ENV || process.env.AWS_LAMBDA_FUNCTION_NAME);
}

function ensureFoldersAndMigration(data: PortfolioData, allowDiskWrite = false): PortfolioData {
  let needsSave = false;

  if (!data.folders || !Array.isArray(data.folders) || data.folders.length === 0) {
    data.folders = JSON.parse(JSON.stringify(DEFAULT_FOLDERS));
    needsSave = true;
  }

  const validFolderIds = new Set((data.folders || []).map((f) => f.id));
  (data.projects || []).forEach(project => {
    const hasValidFolder = project.folderId === 'general' || (project.folderId && validFolderIds.has(project.folderId));
    if (!hasValidFolder) {
      if (project.slug.includes('mama-rahik') && validFolderIds.has('mama-rahik')) {
        project.folderId = 'mama-rahik';
      } else if (project.slug.includes('tucoso') && validFolderIds.has('tucoso')) {
        project.folderId = 'tucoso';
      } else if ((project.slug.includes('sidepark') || project.slug.includes('attijariwafa')) && validFolderIds.has('brand-films')) {
        project.folderId = 'brand-films';
      } else {
        const categoryAsFolder = project.categories?.find((c) => validFolderIds.has(c));
        project.folderId = categoryAsFolder || 'general';
      }
      needsSave = true;
    }
  });

  if (needsSave && allowDiskWrite && !isVercelRuntime()) {
    try {
      fs.writeFileSync(DATA_FILE_PATH, JSON.stringify(data, null, 2), 'utf-8');
    } catch {
      // Ignore in read-only environments
    }
  }

  return data;
}

function readLocalJsonOrInitial(): PortfolioData {
  try {
    if (fs.existsSync(DATA_FILE_PATH)) {
      const fileContent = fs.readFileSync(DATA_FILE_PATH, 'utf-8');
      const parsed = JSON.parse(fileContent);
      return ensureFoldersAndMigration(parsed, true);
    }
  } catch (err) {
    console.warn('[CMS Store] Failed to read local JSON data file:', err);
  }

  const fallback = JSON.parse(JSON.stringify(initialPortfolioData));
  return ensureFoldersAndMigration(fallback, false);
}

/**
 * Synchronous getter (for local dev / legacy callers).
 * NOTE: Server Components & API routes MUST use getPortfolioDataAsync() so DB changes are reflected.
 */
export function getPortfolioData(): PortfolioData {
  // If DB is configured and we already loaded fresh DB data into memoryStore, prefer memoryStore over stale JSON
  const dbStatus = getDbConfigStatus();
  if (dbStatus.isConfigured && memoryStore) {
    return memoryStore;
  }

  try {
    if (fs.existsSync(DATA_FILE_PATH)) {
      const fileContent = fs.readFileSync(DATA_FILE_PATH, 'utf-8');
      const parsed = JSON.parse(fileContent);
      const migrated = ensureFoldersAndMigration(parsed, true);
      memoryStore = migrated;
      return migrated;
    } else if (!isVercelRuntime()) {
      const dir = path.dirname(DATA_FILE_PATH);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      const initial = JSON.parse(JSON.stringify(initialPortfolioData));
      const migrated = ensureFoldersAndMigration(initial, true);
      fs.writeFileSync(DATA_FILE_PATH, JSON.stringify(migrated, null, 2), 'utf-8');
      memoryStore = migrated;
      return memoryStore;
    }
  } catch (err) {
    console.warn('[CMS Store] Failed to read data file, using fallback:', err);
  }

  if (memoryStore) {
    return memoryStore;
  }

  const fallback = JSON.parse(JSON.stringify(initialPortfolioData));
  memoryStore = ensureFoldersAndMigration(fallback, false);
  return memoryStore;
}

/**
 * Async loader — Reads live data from persistent cloud DB.
 * Pass `{ noStore: false }` for ISR/cached public rendering; omit for live Studio/CMS operations.
 */
export async function getPortfolioDataAsync(options?: { noStore?: boolean }): Promise<PortfolioData> {
  const dbStatus = getDbConfigStatus();
  if (dbStatus.isConfigured) {
    const loadResult = await loadPortfolioDataFromDb({ noStore: options?.noStore ?? true });

    if (loadResult.status === 'found') {
      const migrated = ensureFoldersAndMigration(loadResult.data, false);
      memoryStore = migrated;
      return migrated;
    }

    if (loadResult.status === 'empty') {
      // Safe first-run seed ONLY when DB row genuinely does not exist yet
      const seedSource = readLocalJsonOrInitial();
      const seedRes = await seedPortfolioDataInDbIfEmpty(seedSource);
      if (seedRes.ok) {
        const verifyLoad = await loadPortfolioDataFromDb({ noStore: true });
        if (verifyLoad.status === 'found') {
          const migrated = ensureFoldersAndMigration(verifyLoad.data, false);
          memoryStore = migrated;
          return migrated;
        }
      }
      memoryStore = seedSource;
      return seedSource;
    }

    if (loadResult.status === 'error') {
      console.error('[CMS Store] Persistent DB read error (preserving DB, using fallback for render):', loadResult.error);
      if (memoryStore) return memoryStore;
      return readLocalJsonOrInitial();
    }
  }

  const localData = readLocalJsonOrInitial();
  memoryStore = localData;
  return localData;
}

/**
 * Cached loader for public portfolio pages — edge cached up to 1h and invalidated immediately on Studio save.
 */
export const getCachedPortfolioData = unstable_cache(
  async (): Promise<PortfolioData> => {
    return getPortfolioDataAsync({ noStore: false });
  },
  ['portfolio-data-store'],
  {
    tags: ['portfolio-data'],
    revalidate: 3600,
  }
);

/**
 * Persists portfolio changes safely.
 * Never claims success if persistent DB write fails OR if running on Vercel without a persistent backend!
 */
export async function savePortfolioDataAsync(data: PortfolioData): Promise<SavePortfolioResult> {
  const normalized = ensureFoldersAndMigration(JSON.parse(JSON.stringify(data)), false);
  const dbStatus = getDbConfigStatus();

  if (dbStatus.isConfigured) {
    const dbRes = await savePortfolioDataToDb(normalized);
    if (!dbRes.ok) {
      return {
        success: false,
        provider: dbRes.provider,
        code: 'PERSISTENCE_WRITE_FAILED',
        error: `Failed to persist changes to ${dbStatus.label}: ${dbRes.error || 'Unknown database error.'}`,
      };
    }

    memoryStore = normalized;

    // Best-effort sync to local JSON file during local development only
    if (!isVercelRuntime()) {
      try {
        const dir = path.dirname(DATA_FILE_PATH);
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(DATA_FILE_PATH, JSON.stringify(normalized, null, 2), 'utf-8');
      } catch {
        // Ignore in read-only runtimes; cloud DB save already succeeded
      }
    }

    return {
      success: true,
      provider: dbRes.provider,
    };
  }

  // No cloud DB configured:
  // Refuse to fake-save on Vercel serverless where the filesystem is ephemeral/read-only.
  if (isVercelRuntime()) {
    return {
      success: false,
      provider: 'local-json',
      code: 'PERSISTENCE_NOT_CONFIGURED',
      error:
        'Production storage is not configured on Vercel. Add Neon Postgres (POSTGRES_URL), Supabase (SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY), Vercel KV/Upstash, or Cloudflare R2 credentials in Vercel Environment Variables so published changes persist.',
    };
  }

  // Local development filesystem write
  try {
    const dir = path.dirname(DATA_FILE_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(DATA_FILE_PATH, JSON.stringify(normalized, null, 2), 'utf-8');
    memoryStore = normalized;
    return {
      success: true,
      provider: 'local-json',
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error('[CMS Store] Failed to write local JSON file:', msg);
    return {
      success: false,
      provider: 'local-json',
      code: 'READ_ONLY_FS',
      error: `Filesystem is read-only and no database is configured (${msg}).`,
    };
  }
}

export function savePortfolioData(data: PortfolioData): boolean {
  memoryStore = data;

  const dbStatus = getDbConfigStatus();
  if (dbStatus.isConfigured) {
    savePortfolioDataToDb(data).catch((err) => {
      console.error('[CMS Store Background Sync Error]:', err);
    });
  }

  if (isVercelRuntime() && !dbStatus.isConfigured) {
    return false;
  }

  try {
    const dir = path.dirname(DATA_FILE_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(DATA_FILE_PATH, JSON.stringify(data, null, 2), 'utf-8');
    return true;
  } catch (err) {
    console.warn('[CMS Store] Failed to write data file to disk:', err);
    return dbStatus.isConfigured;
  }
}

// ==========================================
// PURE DATA SELECTORS (SAFE FOR ASYNC SSR)
// ==========================================

export function selectFolders(data: PortfolioData): Folder[] {
  const folders = data.folders || [];
  return [...folders].sort((a, b) => a.order - b.order);
}

export function selectFolderBySlug(data: PortfolioData, slug: string): Folder | undefined {
  const folders = selectFolders(data);
  return folders.find(f => f.slug === slug || f.id === slug);
}

export function selectPublishedProjects(data: PortfolioData): Project[] {
  return (data.projects || [])
    .filter(p => p.published)
    .sort((a, b) => a.order - b.order);
}

export function selectAllProjects(data: PortfolioData): Project[] {
  return [...(data.projects || [])].sort((a, b) => a.order - b.order);
}

export function selectProjectBySlug(data: PortfolioData, slug: string): Project | undefined {
  return (data.projects || []).find(p => p.slug === slug);
}

export function selectProjectsInFolder(data: PortfolioData, folderId: string, onlyPublished = true): Project[] {
  const projects = (data.projects || []).filter(p => p.folderId === folderId);
  const filtered = onlyPublished ? projects.filter(p => p.published) : projects;
  return filtered.sort((a, b) => a.order - b.order);
}

export function selectBestOneForFolder(data: PortfolioData, folderId: string): Project | undefined {
  const folderProjects = selectProjectsInFolder(data, folderId, true);
  if (folderProjects.length === 0) return undefined;
  return folderProjects.find(p => p.featured) || folderProjects[0];
}

export function selectPublishedFolders(data: PortfolioData): {
  folder: Folder;
  projects: Project[];
  bestOne: Project;
  count: number;
}[] {
  const folders = selectFolders(data);
  const publishedProjects = selectPublishedProjects(data);

  const results: {
    folder: Folder;
    projects: Project[];
    bestOne: Project;
    count: number;
  }[] = [];

  for (const folder of folders) {
    const folderProjects = publishedProjects.filter(p => p.folderId === folder.id || p.folderId === folder.slug);
    if (folderProjects.length > 0) {
      const bestOne = folderProjects.find(p => p.featured) || folderProjects[0];
      results.push({
        folder,
        projects: folderProjects,
        bestOne,
        count: folderProjects.length
      });
    }
  }

  return results;
}

export function selectRelatedProjects(data: PortfolioData, currentProject: Project, limit = 3): Project[] {
  const all = selectPublishedProjects(data).filter(p => p.id !== currentProject.id);

  const scored = all.map(p => {
    let score = 0;
    if (p.folderId && currentProject.folderId && p.folderId === currentProject.folderId) {
      score += 5;
    }
    const sharedCategories = (p.categories || []).filter(c => (currentProject.categories || []).includes(c));
    score += sharedCategories.length * 3;

    if (p.aspectRatio === currentProject.aspectRatio) {
      score += 1;
    }

    return { project: p, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map(item => item.project);
}

export function selectCategories(data: PortfolioData): Category[] {
  return [...(data.categories || [])].sort((a, b) => a.order - b.order);
}

export function selectServices(data: PortfolioData): Service[] {
  return [...(data.services || [])].sort((a, b) => a.order - b.order);
}

export function selectExperiences(data: PortfolioData): WorkExperience[] {
  return [...(data.experiences || [])].sort((a, b) => a.order - b.order);
}

export function selectEducation(data: PortfolioData): Education[] {
  return [...(data.education || [])].sort((a, b) => a.order - b.order);
}

export function selectSkills(data: PortfolioData): SkillGroup[] {
  return [...(data.skills || [])].sort((a, b) => a.order - b.order);
}

export function selectSiteSettings(data: PortfolioData): SiteSettings {
  return data.settings;
}

// ==========================================
// LEGACY SYNCHRONOUS WRAPPERS
// ==========================================

export function getFolders(): Folder[] {
  return selectFolders(getPortfolioData());
}

export function getFolderBySlug(slug: string): Folder | undefined {
  return selectFolderBySlug(getPortfolioData(), slug);
}

export function getPublishedFolders() {
  return selectPublishedFolders(getPortfolioData());
}

export function getProjectsInFolder(folderId: string, onlyPublished = true): Project[] {
  return selectProjectsInFolder(getPortfolioData(), folderId, onlyPublished);
}

export function getBestOneForFolder(folderId: string): Project | undefined {
  return selectBestOneForFolder(getPortfolioData(), folderId);
}

export function getGeneralProjects(onlyPublished = true): Project[] {
  const data = getPortfolioData();
  const projects = data.projects.filter(p => !p.folderId || p.folderId === 'general');
  const filtered = onlyPublished ? projects.filter(p => p.published) : projects;
  return filtered.sort((a, b) => a.order - b.order);
}

export function getPublishedProjects(): Project[] {
  return selectPublishedProjects(getPortfolioData());
}

export function getAllProjects(): Project[] {
  return selectAllProjects(getPortfolioData());
}

export function getProjectBySlug(slug: string): Project | undefined {
  return selectProjectBySlug(getPortfolioData(), slug);
}

export function getRelatedProjects(currentProject: Project, limit = 3): Project[] {
  return selectRelatedProjects(getPortfolioData(), currentProject, limit);
}

export function getCategories(): Category[] {
  return selectCategories(getPortfolioData());
}

export function getServices(): Service[] {
  return selectServices(getPortfolioData());
}

export function getExperiences(): WorkExperience[] {
  return selectExperiences(getPortfolioData());
}

export function getEducation(): Education[] {
  return selectEducation(getPortfolioData());
}

export function getSkills(): SkillGroup[] {
  return selectSkills(getPortfolioData());
}

export function getSiteSettings(): SiteSettings {
  return selectSiteSettings(getPortfolioData());
}
