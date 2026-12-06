import { neon } from '@neondatabase/serverless';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { GetObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3';
import { PortfolioData } from '@/types/portfolio';
import { getR2Client } from './r2-client';

export type PersistentDbProvider =
  | 'supabase'
  | 'neon'
  | 'postgres'
  | 'upstash-kv'
  | 'cloudflare-r2'
  | 'local-json';

export interface DbConfigStatus {
  provider: PersistentDbProvider;
  isConfigured: boolean;
  connectionStringMasked?: string;
  tableName: string;
  label: string;
  isServiceRole?: boolean;
}

export type DbLoadResult =
  | { status: 'found'; data: PortfolioData; provider: PersistentDbProvider }
  | { status: 'empty'; provider: PersistentDbProvider }
  | { status: 'unconfigured' }
  | { status: 'error'; provider: PersistentDbProvider; error: string };

export interface DbSaveResult {
  ok: boolean;
  provider: PersistentDbProvider;
  error?: string;
}

const TABLE_NAME = 'evoless_portfolio_store';
const KV_KEY = 'evoless:portfolio_store:main';
const R2_STORE_KEY = 'cms/portfolio-store.json';

function getPostgresUrl(): string | null {
  return (
    process.env.POSTGRES_URL?.trim() ||
    process.env.DATABASE_URL?.trim() ||
    process.env.POSTGRES_PRISMA_URL?.trim() ||
    process.env.POSTGRES_URL_NON_POOLING?.trim() ||
    null
  );
}

function getSupabaseCreds(): { url: string; key: string; isServiceRole: boolean } | null {
  const url =
    process.env.SUPABASE_URL?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    process.env.SUPABASE_SECRET_KEY?.trim();
  const anonKey =
    process.env.SUPABASE_ANON_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  const key = serviceKey || anonKey;
  if (url && key) {
    return { url, key, isServiceRole: Boolean(serviceKey) };
  }
  return null;
}

function getKvCreds(): { url: string; token: string } | null {
  const url =
    process.env.KV_REST_API_URL?.trim() ||
    process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token =
    process.env.KV_REST_API_TOKEN?.trim() ||
    process.env.UPSTASH_REDIS_REST_TOKEN?.trim();

  if (url && token) {
    return { url: url.replace(/\/$/, ''), token };
  }
  return null;
}

function resolveSupabaseStatus(): DbConfigStatus | null {
  const supabase = getSupabaseCreds();
  if (!supabase) return null;
  return {
    provider: 'supabase',
    isConfigured: true,
    connectionStringMasked: supabase.url,
    tableName: TABLE_NAME,
    label: supabase.isServiceRole ? 'Supabase' : 'Supabase (Anon Key)',
    isServiceRole: supabase.isServiceRole,
  };
}

function resolvePostgresStatus(): DbConfigStatus | null {
  const postgresUrl = getPostgresUrl();
  if (!postgresUrl) return null;
  let masked = 'configured';
  try {
    const u = new URL(postgresUrl);
    masked = `${u.protocol}//${u.username ? '***@' : ''}${u.host}${u.pathname}`;
  } catch {
    // ignore parse error
  }
  const isNeon = postgresUrl.includes('neon.tech');
  return {
    provider: isNeon ? 'neon' : 'postgres',
    isConfigured: true,
    connectionStringMasked: masked,
    tableName: TABLE_NAME,
    label: isNeon ? 'Neon Postgres' : 'PostgreSQL',
  };
}

function resolveKvStatus(): DbConfigStatus | null {
  const kv = getKvCreds();
  if (!kv) return null;
  return {
    provider: 'upstash-kv',
    isConfigured: true,
    connectionStringMasked: kv.url,
    tableName: KV_KEY,
    label: 'Upstash / Vercel KV',
  };
}

function resolveR2Status(): DbConfigStatus | null {
  const r2 = getR2Client();
  if (!r2) return null;
  return {
    provider: 'cloudflare-r2',
    isConfigured: true,
    connectionStringMasked: `r2://${r2.config.bucketName}/${R2_STORE_KEY}`,
    tableName: R2_STORE_KEY,
    label: 'Cloudflare R2',
  };
}

/**
 * Returns active external persistent backend.
 * Prioritizes Supabase over leftover POSTGRES_URL/Neon env vars (unless CMS_DB_PROVIDER overrides).
 */
export function getDbConfigStatus(): DbConfigStatus {
  const forced = process.env.CMS_DB_PROVIDER?.trim().toLowerCase();

  if (forced === 'neon' || forced === 'postgres') {
    const pg = resolvePostgresStatus();
    if (pg) return pg;
  } else if (forced === 'supabase') {
    const sb = resolveSupabaseStatus();
    if (sb) return sb;
  } else if (forced === 'upstash-kv' || forced === 'kv') {
    const kv = resolveKvStatus();
    if (kv) return kv;
  } else if (forced === 'cloudflare-r2' || forced === 'r2') {
    const r2 = resolveR2Status();
    if (r2) return r2;
  }

  return (
    resolveSupabaseStatus() ||
    resolvePostgresStatus() ||
    resolveKvStatus() ||
    resolveR2Status() || {
      provider: 'local-json',
      isConfigured: false,
      tableName: TABLE_NAME,
      label: 'Local JSON File',
    }
  );
}

let neonQueryFn: ReturnType<typeof neon> | null = null;
let neonQueryUrl: string | null = null;
let supabaseClient: SupabaseClient | null = null;
let supabaseCachedClient: SupabaseClient | null = null;
let supabaseKeyPair: string | null = null;
let tableInitialized = false;

function getNeonQuery() {
  const url = getPostgresUrl();
  if (!url) return null;
  if (!neonQueryFn || neonQueryUrl !== url) {
    neonQueryFn = neon(url);
    neonQueryUrl = url;
    tableInitialized = false;
  }
  return neonQueryFn;
}

function getSupabase(noStore = true) {
  const creds = getSupabaseCreds();
  if (!creds) return null;
  const sig = `${creds.url}::${creds.key}`;
  if (supabaseKeyPair !== sig) {
    supabaseClient = null;
    supabaseCachedClient = null;
    supabaseKeyPair = sig;
  }

  if (noStore) {
    if (!supabaseClient) {
      supabaseClient = createClient(creds.url, creds.key, {
        auth: { persistSession: false },
        global: {
          // Bypass Next.js Data Cache for Studio & CMS write/read routes
          fetch: (input, init) => fetch(input, { ...init, cache: 'no-store' }),
        },
      });
    }
    return supabaseClient;
  }

  if (!supabaseCachedClient) {
    supabaseCachedClient = createClient(creds.url, creds.key, {
      auth: { persistSession: false },
      global: {
        // Allow Next.js Data Cache / ISR tag invalidation for fast edge-cached public renders
        fetch: (input, init) =>
          fetch(input, { ...init, next: { tags: ['portfolio-data'], revalidate: 3600 } }),
      },
    });
  }
  return supabaseCachedClient;
}

/**
 * Ensures the key-value/document store table exists on Neon / Postgres.
 */
async function ensurePostgresTable(): Promise<void> {
  if (tableInitialized) return;
  const sql = getNeonQuery();
  if (!sql) return;

  await sql`
    CREATE TABLE IF NOT EXISTS evoless_portfolio_store (
      id VARCHAR(64) PRIMARY KEY,
      data JSONB NOT NULL,
      updated_at TIMESTAMPTZ DEFAULT NOW()
    );
  `;
  tableInitialized = true;
}

function parseMaybePortfolioData(raw: unknown): PortfolioData | null {
  if (!raw) return null;
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? (parsed as PortfolioData) : null;
    } catch {
      return null;
    }
  }
  if (typeof raw === 'object') {
    return raw as PortfolioData;
  }
  return null;
}

/**
 * Reads portfolio data from the active persistent backend without caching.
 * Explicitly distinguishes between "empty" (safe to seed) and "error" (never overwrite).
 */
export async function loadPortfolioDataFromDb(options?: { noStore?: boolean }): Promise<DbLoadResult> {
  const status = getDbConfigStatus();
  if (!status.isConfigured) {
    return { status: 'unconfigured' };
  }

  const noStore = options?.noStore !== false;

  if (status.provider === 'supabase') {
    const supabase = getSupabase(noStore);
    if (!supabase) return { status: 'unconfigured' };
    try {
      const { data, error } = await supabase
        .from(TABLE_NAME)
        .select('data')
        .eq('id', 'main')
        .maybeSingle();

      if (error) {
        console.error('[Persistent DB - Supabase Load Error]:', error.message);
        return { status: 'error', provider: 'supabase', error: error.message };
      }

      const parsed = parseMaybePortfolioData(data?.data);
      if (parsed) {
        return { status: 'found', data: parsed, provider: 'supabase' };
      }
      return { status: 'empty', provider: 'supabase' };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('[Persistent DB - Supabase Load Exception]:', msg);
      return { status: 'error', provider: 'supabase', error: msg };
    }
  }

  if (status.provider === 'neon' || status.provider === 'postgres') {
    const sql = getNeonQuery();
    if (!sql) return { status: 'unconfigured' };
    try {
      await ensurePostgresTable();
      const rows = (await sql`
        SELECT data FROM evoless_portfolio_store WHERE id = 'main' LIMIT 1;
      `) as unknown as Array<{ data: unknown }>;

      if (Array.isArray(rows) && rows.length > 0 && rows[0]?.data) {
        const parsed = parseMaybePortfolioData(rows[0].data);
        if (parsed) {
          return { status: 'found', data: parsed, provider: status.provider };
        }
      }
      return { status: 'empty', provider: status.provider };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('[Persistent DB - Postgres Load Error]:', msg);
      return { status: 'error', provider: status.provider, error: msg };
    }
  }

  if (status.provider === 'upstash-kv') {
    const kv = getKvCreds();
    if (!kv) return { status: 'unconfigured' };
    try {
      const res = await fetch(`${kv.url}/get/${encodeURIComponent(KV_KEY)}`, {
        method: 'GET',
        headers: { Authorization: `Bearer ${kv.token}` },
        cache: 'no-store',
      });
      if (!res.ok) {
        const text = await res.text().catch(() => `HTTP ${res.status}`);
        return { status: 'error', provider: 'upstash-kv', error: text };
      }
      const json = (await res.json()) as { result?: unknown };
      if (json.result === null || json.result === undefined) {
        return { status: 'empty', provider: 'upstash-kv' };
      }
      const parsed = parseMaybePortfolioData(json.result);
      if (parsed) {
        return { status: 'found', data: parsed, provider: 'upstash-kv' };
      }
      return { status: 'empty', provider: 'upstash-kv' };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('[Persistent DB - KV Load Error]:', msg);
      return { status: 'error', provider: 'upstash-kv', error: msg };
    }
  }

  if (status.provider === 'cloudflare-r2') {
    const r2 = getR2Client();
    if (!r2) return { status: 'unconfigured' };
    try {
      const obj = await r2.client.send(
        new GetObjectCommand({
          Bucket: r2.config.bucketName,
          Key: R2_STORE_KEY,
        })
      );
      const bodyStr = await obj.Body?.transformToString?.('utf-8');
      const parsed = parseMaybePortfolioData(bodyStr);
      if (parsed) {
        return { status: 'found', data: parsed, provider: 'cloudflare-r2' };
      }
      return { status: 'empty', provider: 'cloudflare-r2' };
    } catch (err: unknown) {
      const errObj = err as { name?: string; $metadata?: { httpStatusCode?: number }; message?: string };
      if (errObj?.name === 'NoSuchKey' || errObj?.$metadata?.httpStatusCode === 404) {
        return { status: 'empty', provider: 'cloudflare-r2' };
      }
      const msg = errObj?.message || String(err);
      console.error('[Persistent DB - R2 Load Error]:', msg);
      return { status: 'error', provider: 'cloudflare-r2', error: msg };
    }
  }

  return { status: 'unconfigured' };
}

/**
 * Seeds initial portfolio data only if row does not exist yet (never overwrites production edits).
 */
export async function seedPortfolioDataInDbIfEmpty(data: PortfolioData): Promise<DbSaveResult> {
  const status = getDbConfigStatus();
  if (!status.isConfigured) {
    return { ok: false, provider: 'local-json', error: 'No persistent storage configured.' };
  }

  if (status.provider === 'neon' || status.provider === 'postgres') {
    const sql = getNeonQuery();
    if (!sql) return { ok: false, provider: status.provider, error: 'Missing Postgres connection string.' };
    try {
      await ensurePostgresTable();
      await sql`
        INSERT INTO evoless_portfolio_store (id, data, updated_at)
        VALUES ('main', ${JSON.stringify(data)}::jsonb, NOW())
        ON CONFLICT (id) DO NOTHING;
      `;
      return { ok: true, provider: status.provider };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('[Persistent DB - Postgres Seed Error]:', msg);
      return { ok: false, provider: status.provider, error: msg };
    }
  }

  // Supabase, KV, and R2: only called when load returned 'empty'
  return savePortfolioDataToDb(data);
}

/**
 * Persists portfolio data into the active persistent backend.
 * Survives Vercel redeployments, branch deploys, and serverless cold starts.
 */
export async function savePortfolioDataToDb(data: PortfolioData): Promise<DbSaveResult> {
  const status = getDbConfigStatus();
  if (!status.isConfigured) {
    return { ok: false, provider: 'local-json', error: 'No persistent storage configured.' };
  }

  if (status.provider === 'supabase') {
    const supabase = getSupabase();
    if (!supabase) return { ok: false, provider: 'supabase', error: 'Supabase credentials missing.' };
    try {
      const { error } = await supabase.from(TABLE_NAME).upsert({
        id: 'main',
        data,
        updated_at: new Date().toISOString(),
      });
      if (error) {
        console.error('[Persistent DB - Supabase Save Error]:', error.message);
        return { ok: false, provider: 'supabase', error: error.message };
      }
      return { ok: true, provider: 'supabase' };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('[Persistent DB - Supabase Save Exception]:', msg);
      return { ok: false, provider: 'supabase', error: msg };
    }
  }

  if (status.provider === 'neon' || status.provider === 'postgres') {
    const sql = getNeonQuery();
    if (!sql) return { ok: false, provider: status.provider, error: 'Missing Postgres connection string.' };
    try {
      await ensurePostgresTable();
      await sql`
        INSERT INTO evoless_portfolio_store (id, data, updated_at)
        VALUES ('main', ${JSON.stringify(data)}::jsonb, NOW())
        ON CONFLICT (id) DO UPDATE SET
          data = EXCLUDED.data,
          updated_at = NOW();
      `;
      return { ok: true, provider: status.provider };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('[Persistent DB - Postgres Save Error]:', msg);
      return { ok: false, provider: status.provider, error: msg };
    }
  }

  if (status.provider === 'upstash-kv') {
    const kv = getKvCreds();
    if (!kv) return { ok: false, provider: 'upstash-kv', error: 'Missing KV credentials.' };
    try {
      const res = await fetch(`${kv.url}/set/${encodeURIComponent(KV_KEY)}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${kv.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
        cache: 'no-store',
      });
      if (!res.ok) {
        const text = await res.text().catch(() => `HTTP ${res.status}`);
        return { ok: false, provider: 'upstash-kv', error: text };
      }
      return { ok: true, provider: 'upstash-kv' };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('[Persistent DB - KV Save Error]:', msg);
      return { ok: false, provider: 'upstash-kv', error: msg };
    }
  }

  if (status.provider === 'cloudflare-r2') {
    const r2 = getR2Client();
    if (!r2) return { ok: false, provider: 'cloudflare-r2', error: 'Missing R2 credentials.' };
    try {
      await r2.client.send(
        new PutObjectCommand({
          Bucket: r2.config.bucketName,
          Key: R2_STORE_KEY,
          Body: JSON.stringify(data, null, 2),
          ContentType: 'application/json',
          CacheControl: 'no-store',
        })
      );
      return { ok: true, provider: 'cloudflare-r2' };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('[Persistent DB - R2 Save Error]:', msg);
      return { ok: false, provider: 'cloudflare-r2', error: msg };
    }
  }

  return { ok: false, provider: 'local-json', error: 'No persistent storage configured.' };
}
