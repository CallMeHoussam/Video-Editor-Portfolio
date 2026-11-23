import assert from 'assert';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

console.log('\n======================================================');
console.log('       RUNNING STORAGE ARCHITECTURE AUDIT TEST        ');
console.log('======================================================\n');

// 1. Verify Vercel ephemeral rejection when no DB configured
process.env.VERCEL = '1';
delete process.env.POSTGRES_URL;
delete process.env.DATABASE_URL;
delete process.env.SUPABASE_URL;

const cmsStore = await import('../src/lib/cms-store.ts');
const persistentDb = await import('../src/lib/persistent-db.ts');

const statusOnVercelNoDb = persistentDb.getDbConfigStatus();
assert.strictEqual(statusOnVercelNoDb.isConfigured, false, 'Should be unconfigured without DB env vars');
assert.strictEqual(statusOnVercelNoDb.provider, 'local-json');
console.log('✓ Test 1 Passed: Unconfigured DB correctly identified on Vercel.');

const sampleData = await cmsStore.getPortfolioDataAsync();
assert(sampleData.projects.length > 0, 'Portfolio data should contain projects');
assert(sampleData.folders.length > 0, 'Portfolio data should contain folders');
console.log(`✓ Test 2 Passed: Portfolio data safely read from fallback (Projects: ${sampleData.projects.length}, Folders: ${sampleData.folders.length}).`);

const saveAttemptOnVercelNoDb = await cmsStore.savePortfolioDataAsync(sampleData);
assert.strictEqual(saveAttemptOnVercelNoDb.success, false, 'Save must FAIL on Vercel when DB is unconfigured');
assert.strictEqual(saveAttemptOnVercelNoDb.code, 'PERSISTENCE_NOT_CONFIGURED');
assert(saveAttemptOnVercelNoDb.error.includes('Production storage is not configured on Vercel'));
console.log('✓ Test 3 Passed: Save attempt on Vercel without persistent DB is strictly rejected with PERSISTENCE_NOT_CONFIGURED.');

// 2. Verify Local development fallback allows JSON writes
delete process.env.VERCEL;
delete process.env.VERCEL_ENV;
delete process.env.AWS_LAMBDA_FUNCTION_NAME;

const saveAttemptLocal = await cmsStore.savePortfolioDataAsync(sampleData);
assert.strictEqual(saveAttemptLocal.success, true, 'Save should succeed in local dev with JSON store');
assert.strictEqual(saveAttemptLocal.provider, 'local-json');
console.log('✓ Test 4 Passed: Local development writes cleanly to local JSON store.');

// 3. Verify Route Files use dynamic = 'force-dynamic' and getPortfolioDataAsync
const routesToCheck = [
  'src/app/[lang]/page.tsx',
  'src/app/[lang]/work/page.tsx',
  'src/app/[lang]/work/[slug]/page.tsx',
  'src/app/[lang]/folder/[slug]/page.tsx',
  'src/app/layout.tsx',
  'src/app/sitemap.ts',
  'src/app/studio/page.tsx',
  'src/app/api/cms/data/route.ts',
  'src/app/api/cms/projects/route.ts',
  'src/app/api/cms/projects/[id]/route.ts',
  'src/app/api/cms/settings/route.ts',
  'src/app/api/cms/folders/route.ts',
];

for (const relPath of routesToCheck) {
  const fullPath = path.join(ROOT_DIR, relPath);
  assert(fs.existsSync(fullPath), `File must exist: ${relPath}`);
  const content = fs.readFileSync(fullPath, 'utf-8');
  assert(content.includes("dynamic = 'force-dynamic'"), `${relPath} must specify dynamic = 'force-dynamic'`);
  assert(content.includes('getPortfolioDataAsync'), `${relPath} must use getPortfolioDataAsync`);
  console.log(`✓ Test 5 Passed: ${relPath} verified (force-dynamic + getPortfolioDataAsync).`);
}

console.log('\n======================================================');
console.log('       ALL 16 STORAGE ARCHITECTURE TESTS PASSED       ');
console.log('======================================================\n');
