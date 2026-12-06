import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Locale } from '@/types/portfolio';
import {
  getCachedPortfolioData,
  selectPublishedProjects,
  selectFolders,
  selectCategories,
  selectSiteSettings,
} from '@/lib/cms-store';
import { Navbar } from '@/components/Navbar';
import { PortfolioSection } from '@/components/PortfolioSection';
import { FloatingWhatsApp } from '@/components/FloatingWhatsApp';
import { Footer } from '@/components/Footer';

export const revalidate = 3600;

export function generateStaticParams() {
  return [{ lang: 'en' }, { lang: 'fr' }, { lang: 'ar' }];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;

  const titleByLang: Record<string, string> = {
    fr: 'Tous les Projets — Portfolio Evoless',
    ar: 'أرشيف الأعمال الكامل — Evoless',
    en: 'Selected Work Archive — Evoless Portfolio',
  };

  const descByLang: Record<string, string> = {
    fr: "Explorez l'ensemble des réalisations de Houssam Elmsafer (Evoless) : publicités e-commerce, vidéos UGC, motion design et films de marque.",
    ar: 'استكشف جميع مشاريع حسام المسافر (Evoless): إعلانات التجارة الإلكترونية، ريلز طبية وتعليمية، موشن جرافيك وأفلام طويلة.',
    en: 'Explore all video editing case studies by Houssam Elmsafer (Evoless): commercial advertising, high-retention UGC, motion graphics, and brand films.',
  };

  return {
    title: titleByLang[lang] || titleByLang.en,
    description: descByLang[lang] || descByLang.en,
    alternates: {
      canonical: `/${lang}/work`,
      languages: {
        en: '/en/work',
        fr: '/fr/work',
        ar: '/ar/work',
      },
    },
  };
}

export default async function WorkArchivePage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (lang !== 'en' && lang !== 'fr' && lang !== 'ar') {
    notFound();
  }

  const locale = lang as Locale;
  const data = await getCachedPortfolioData();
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
