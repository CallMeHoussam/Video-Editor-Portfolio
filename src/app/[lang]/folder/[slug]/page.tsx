import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Locale } from '@/types/portfolio';
import {
  getCachedPortfolioData,
  selectFolderBySlug,
  selectProjectsInFolder,
  selectBestOneForFolder,
  selectSiteSettings,
} from '@/lib/cms-store';
import { getLocalizedText } from '@/lib/translations-helpers';
import { Navbar } from '@/components/Navbar';
import { FolderView } from '@/components/FolderView';
import { FloatingWhatsApp } from '@/components/FloatingWhatsApp';
import { Footer } from '@/components/Footer';

export const revalidate = 3600;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}): Promise<Metadata> {
  const { lang, slug } = await params;
  const data = await getCachedPortfolioData();
  const folder = selectFolderBySlug(data, slug);

  if (!folder) {
    return { title: 'Folder Not Found — Evoless' };
  }

  const locale: Locale = lang === 'fr' || lang === 'ar' ? lang : 'en';
  const folderName = getLocalizedText(folder.name, locale, folder.id);
  const description = getLocalizedText(
    folder.description,
    locale,
    `Video portfolio collection for ${folderName}`
  );

  return {
    title: `${folderName} — Evoless Portfolio`,
    description,
    alternates: {
      canonical: `/${lang}/folder/${slug}`,
      languages: {
        en: `/en/folder/${slug}`,
        fr: `/fr/folder/${slug}`,
        ar: `/ar/folder/${slug}`,
      },
    },
  };
}

export default async function FolderPage({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}) {
  const { lang, slug } = await params;

  if (lang !== 'en' && lang !== 'fr' && lang !== 'ar') {
    notFound();
  }

  const locale = lang as Locale;
  const data = await getCachedPortfolioData();
  const folder = selectFolderBySlug(data, slug);

  if (!folder) {
    notFound();
  }

  const projects = selectProjectsInFolder(data, folder.id, true);
  if (projects.length === 0) {
    notFound();
  }

  const bestOne = selectBestOneForFolder(data, folder.id) || projects[0];
  const settings = selectSiteSettings(data);

  return (
    <div className="flex flex-col min-h-screen">
      <Navbar locale={locale} settings={settings} />

      <main className="flex-1">
        <FolderView
          locale={locale}
          folder={folder}
          projects={projects}
          bestOne={bestOne}
        />
      </main>

      <FloatingWhatsApp locale={locale} settings={settings} />
      <Footer locale={locale} settings={settings} />
    </div>
  );
}
