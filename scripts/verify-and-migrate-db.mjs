#!/usr/bin/env node

/**
 * Evoless Database Verification & Migration Tool
 * 
 * Tests persistent database connection (Neon Postgres or Supabase),
 * ensures table existence (`evoless_portfolio_store`),
 * safely seeds or verifies portfolio content, and tests read/write permissions.
 * 
 * Usage:
 *   node scripts/verify-and-migrate-db.mjs
 *   node scripts/verify-and-migrate-db.mjs --url "postgres://user:pass@host/db?sslmode=require"
 *   node scripts/verify-and-migrate-db.mjs --seed-force
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { neon, neonConfig } from '@neondatabase/serverless';
import { createClient } from '@supabase/supabase-js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const LOCAL_STORE_PATH = path.join(ROOT_DIR, 'data', 'portfolio-store.json');
const ENV_LOCAL_PATH = path.join(ROOT_DIR, '.env.local');

// Quick .env parser without external dependencies
function loadEnvLocal() {
  if (fs.existsSync(ENV_LOCAL_PATH)) {
    const lines = fs.readFileSync(ENV_LOCAL_PATH, 'utf-8').split('\n');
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
}

loadEnvLocal();

const args = process.argv.slice(2);
let customUrl = null;
let forceSeed = false;

for (let i = 0; i < args.length; i++) {
  if (args[i] === '--url' || args[i] === '-u') {
    customUrl = args[++i];
  } else if (args[i] === '--seed-force') {
    forceSeed = true;
  }
}

const postgresUrl =
  customUrl ||
  process.env.POSTGRES_URL?.trim() ||
  process.env.DATABASE_URL?.trim() ||
  process.env.POSTGRES_PRISMA_URL?.trim() ||
  process.env.POSTGRES_URL_NON_POOLING?.trim() ||
  null;

const supabaseUrl = process.env.SUPABASE_URL?.trim() || process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || process.env.SUPABASE_ANON_KEY?.trim();

function maskUrl(raw) {
  try {
    const u = new URL(raw);
    return `${u.protocol}//${u.username ? '***@' : ''}${u.host}${u.pathname}`;
  } catch {
    return 'configured';
  }
}

console.log('\n======================================================');
console.log('       EVOLESS PORTFOLIO DATABASE AUDIT & MIGRATION    ');
console.log('======================================================\n');

if (!postgresUrl && (!supabaseUrl || !supabaseKey)) {
  console.log('[STATUS] No persistent database environment variables detected.');
  console.log('Checked:');
  console.log('  - POSTGRES_URL / DATABASE_URL: (not set)');
  console.log('  - SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY: (not set)\n');
  console.log('To connect Neon Serverless Postgres:');
  console.log('  1. On Vercel: go to Storage -> Create Database -> Neon (Postgres free tier).');
  console.log('  2. For local verification: add POSTGRES_URL="postgres://..." to .env.local');
  console.log('     or run: node scripts/verify-and-migrate-db.mjs --url "your_connection_string"\n');
  process.exit(0);
}

// Read local data source
let localStoreData = null;
if (fs.existsSync(LOCAL_STORE_PATH)) {
  try {
    localStoreData = JSON.parse(fs.readFileSync(LOCAL_STORE_PATH, 'utf-8'));
    console.log(`[LOCAL STORE] Loaded ${LOCAL_STORE_PATH}`);
    console.log(`  - Projects: ${localStoreData.projects?.length || 0}`);
    console.log(`  - Folders:  ${localStoreData.folders?.length || 0}`);
  } catch (err) {
    console.error('[LOCAL STORE ERROR] Could not parse local store JSON:', err);
  }
}

async function verifyPostgres(url) {
  console.log(`\n[POSTGRES] Testing connection: ${maskUrl(url)}`);
  neonConfig.fetchConnectionCache = true;
  const sql = neon(url);

  try {
    // 1. Connection ping
    const pingRes = await sql`SELECT NOW() as current_time, version();`;
    console.log(`  ✓ Connected successfully at ${pingRes[0].current_time}`);

    // 2. Ensure table exists
    console.log('  -> Ensuring table "evoless_portfolio_store" exists...');
    await sql`
      CREATE TABLE IF NOT EXISTS evoless_portfolio_store (
        id VARCHAR(64) PRIMARY KEY,
        data JSONB NOT NULL,
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );
    `;
    console.log('  ✓ Table "evoless_portfolio_store" verified.');

    // 3. Inspect existing record
    const rows = await sql`
      SELECT id, updated_at, data FROM evoless_portfolio_store WHERE id = 'main' LIMIT 1;
    `;

    if (rows && rows.length > 0 && !forceSeed) {
      const storedData = rows[0].data;
      console.log(`\n  ✓ Found existing production data record (Updated: ${rows[0].updated_at}):`);
      console.log(`    - Editor:   ${storedData?.settings?.editorName || 'Unknown'}`);
      console.log(`    - Projects: ${storedData?.projects?.length || 0}`);
      console.log(`    - Folders:  ${storedData?.folders?.length || 0}`);
      console.log(`    - Services: ${storedData?.services?.length || 0}`);
      console.log(`    - Experiences: ${storedData?.experiences?.length || 0}`);
    } else {
      if (!localStoreData) {
        console.error('  ✗ No local store data found to seed database!');
        return;
      }
      console.log(`  -> Database is empty or --seed-force active. Seeding from local store...`);
      await sql`
        INSERT INTO evoless_portfolio_store (id, data, updated_at)
        VALUES ('main', ${JSON.stringify(localStoreData)}::jsonb, NOW())
        ON CONFLICT (id) DO UPDATE SET
          data = EXCLUDED.data,
          updated_at = NOW();
      `;
      console.log('  ✓ Database seeded successfully with all local projects, folders, and settings!');
    }

    // 4. Test safe write update
    await sql`
      UPDATE evoless_portfolio_store
      SET updated_at = NOW()
      WHERE id = 'main';
    `;
    console.log('  ✓ Read & Write permissions verified.');
    console.log('\n[SUCCESS] Neon PostgreSQL is 100% configured and operational for production publishing!');
  } catch (err) {
    console.error('\n[ERROR] PostgreSQL Verification failed:', err);
    process.exit(1);
  }
}

async function verifySupabase(url, key) {
  console.log(`\n[SUPABASE] Testing connection: ${url}`);
  const supabase = createClient(url, key, { auth: { persistSession: false } });

  try {
    const { data, error } = await supabase
      .from('evoless_portfolio_store')
      .select('id, updated_at, data')
      .eq('id', 'main')
      .maybeSingle();

    if (error) {
      console.error('  ✗ Supabase query returned error:', error.message);
      console.log('  Please ensure the table "evoless_portfolio_store" has been created in your Supabase SQL editor:');
      console.log(`
        CREATE TABLE IF NOT EXISTS evoless_portfolio_store (
          id VARCHAR(64) PRIMARY KEY,
          data JSONB NOT NULL,
          updated_at TIMESTAMPTZ DEFAULT NOW()
        );
      `);
      return;
    }

    if (data && data.data && !forceSeed) {
      console.log(`  ✓ Found existing production data record (Updated: ${data.updated_at}):`);
      console.log(`    - Projects: ${data.data?.projects?.length || 0}`);
      console.log(`    - Folders:  ${data.data?.folders?.length || 0}`);
    } else {
      if (!localStoreData) {
        console.error('  ✗ No local store data found to seed database!');
        return;
      }
      console.log('  -> Database record empty or --seed-force. Seeding from local store...');
      const { error: insertErr } = await supabase.from('evoless_portfolio_store').upsert({
        id: 'main',
        data: localStoreData,
        updated_at: new Date().toISOString(),
      });
      if (insertErr) {
        console.error('  ✗ Failed to seed Supabase:', insertErr.message);
        return;
      }
      console.log('  ✓ Supabase seeded successfully!');
    }

    console.log('\n[SUCCESS] Supabase is 100% configured and operational for production publishing!');
  } catch (err) {
    console.error('\n[ERROR] Supabase verification failed:', err);
    process.exit(1);
  }
}

async function main() {
  if (postgresUrl) {
    await verifyPostgres(postgresUrl);
  } else if (supabaseUrl && supabaseKey) {
    await verifySupabase(supabaseUrl, supabaseKey);
  }
}

main().catch(console.error);
