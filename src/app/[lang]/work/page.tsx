import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Locale } from '@/types/portfolio';
import {
  getPortfolioDataAsync,
  selectPublishedProjects,
  selectFolders,
  selectCategories,
  selectSiteSettings,
} from '@/lib/cms-store';
import { Navbar } from '@/components/Navbar';
import { PortfolioSection } from '@/components/PortfolioSection';
import { FloatingWhatsApp } from '@/components/FloatingWhatsApp';
import { Footer } from '@/components/Footer';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function generateMetadata({
  params
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const isFrench = lang === 'fr';

  const title = isFrench
    ? 'Tous les Projets — Portfolio Evoless'
    : 'Selected Work Archive — Evoless Portfolio';

  const description = isFrench
    ? 'Explorez l\'ensemble des réalisations de Houssam Elmsafer (Evoless) : publicités e-commerce, vidéos UGC, motion design et films de marque.'
    : 'Explore all video editing case studies by Houssam Elmsafer (Evoless): commercial advertising, high-retention UGC, motion graphics, and brand films.';

  return {
    title,
    description,
    alternates: {
      canonical: `/${lang}/work`,
      languages: {
        en: '/en/work',
        fr: '/fr/work'
      }
    }
  };
}

export default async function WorkArchivePage({
  params
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (lang !== 'en' && lang !== 'fr') {
    notFound();
  }

  const locale = lang as Locale;
  const data = await getPortfolioDataAsync();
  const settings = selectSiteSettings(data);
  const projects = selectPublishedProjects(data);
  const folders = selectFolders(data);
  const categories = selectCategories(data);

  return (
    <div className="flex flex-col min-h-screen">
      <Navbar locale={locale} settings={settings} />

      <main className="flex-1 pt-24">
        <PortfolioSection
          locale={locale}
          projects={projects}
          folders={folders}
          categories={categories}
        />
      </main>

      <FloatingWhatsApp locale={locale} settings={settings} />
      <Footer locale={locale} settings={settings} />
    </div>
  );
}
