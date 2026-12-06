import React from 'react';
import type { Metadata } from 'next';
import { StudioDashboard } from '@/components/StudioDashboard';
import { StudioLogin } from '@/components/StudioLogin';
import { checkIsAdminServerSide } from '@/lib/auth';
import { getPortfolioDataAsync, isVercelRuntime } from '@/lib/cms-store';
import { getDbConfigStatus } from '@/lib/persistent-db';

export const metadata: Metadata = {
  title: 'Evoless Studio CMS — Portfolio Management',
  description: 'Manage video projects, folders, and Best One highlights for Evoless portfolio.',
  robots: {
    index: false,
    follow: false,
  },
};

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default async function StudioPage() {
  const isAdmin = await checkIsAdminServerSide();

  if (!isAdmin) {
    return <StudioLogin />;
  }

  const data = await getPortfolioDataAsync({ noStore: true });
  const dbStatus = getDbConfigStatus();
  const onVercel = isVercelRuntime();
  const initialPersistence = {
    provider: dbStatus.provider,
    label: dbStatus.label,
    isPersistent: dbStatus.isConfigured,
    isVercel: onVercel,
    message: dbStatus.isConfigured
      ? `Connected to persistent ${dbStatus.label} storage (${dbStatus.tableName}).`
      : onVercel
        ? 'Production database is NOT configured. Add POSTGRES_URL (Neon) or SUPABASE_URL in Vercel Environment Variables so changes persist across redeployments.'
        : 'Running on local file storage (data/portfolio-store.json). Configure a persistent database before deploying to Vercel.',
  };

  return <StudioDashboard initialData={data} initialPersistence={initialPersistence} />;
}
