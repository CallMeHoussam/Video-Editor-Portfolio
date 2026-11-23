import { NextRequest, NextResponse } from 'next/server';
import { getPortfolioDataAsync, savePortfolioDataAsync, isVercelRuntime } from '@/lib/cms-store';
import { getDbConfigStatus } from '@/lib/persistent-db';
import { verifyAdminRequest } from '@/lib/auth';
import { revalidatePortfolioPaths } from '@/lib/revalidate-portfolio';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET() {
  const data = await getPortfolioDataAsync();
  const dbStatus = getDbConfigStatus();
  const onVercel = isVercelRuntime();

  return NextResponse.json(
    {
      ...data,
      _persistence: {
        provider: dbStatus.provider,
        label: dbStatus.label,
        isPersistent: dbStatus.isConfigured,
        isVercel: onVercel,
        message: dbStatus.isConfigured
          ? `Connected to persistent ${dbStatus.label} storage (${dbStatus.tableName}).`
          : onVercel
            ? 'Production persistence is NOT configured. Add POSTGRES_URL (Neon), SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY, KV_REST_API_URL, or R2 credentials in Vercel Environment Variables.'
            : 'Running on local file storage (data/portfolio-store.json). Configure a database env var before deploying to Vercel.',
      },
    },
    {
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
      },
    }
  );
}

export async function POST(req: NextRequest) {
  try {
    if (!verifyAdminRequest(req)) {
      return NextResponse.json(
        { success: false, message: 'Unauthorized. Admin authentication required.' },
        { status: 401 }
      );
    }

    const body = await req.json();
    if (!body || !body.settings || !Array.isArray(body.projects)) {
      return NextResponse.json({ success: false, message: 'Invalid portfolio data payload' }, { status: 400 });
    }

    // Strip internal diagnostic metadata before persisting
    const cleanPayload = { ...body };
    delete cleanPayload._persistence;

    const saveResult = await savePortfolioDataAsync(cleanPayload);
    if (!saveResult.success) {
      return NextResponse.json(
        {
          success: false,
          code: saveResult.code,
          message: saveResult.error || 'Failed to save portfolio data to persistent storage.',
        },
        { status: 503 }
      );
    }

    revalidatePortfolioPaths();

    return NextResponse.json({
      success: true,
      provider: saveResult.provider,
      message: 'Portfolio data updated and published successfully',
    });
  } catch (err) {
    console.error('Error saving portfolio data:', err);
    return NextResponse.json({ success: false, message: 'Failed to update data' }, { status: 500 });
  }
}
