import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Locale } from '@/types/portfolio';
import {
  getCachedPortfolioData,
  selectProjectBySlug,
  selectCategories,
  selectRelatedProjects,
  selectSiteSettings,
} from '@/lib/cms-store';
import { getLocalizedText } from '@/lib/translations-helpers';
import { Navbar } from '@/components/Navbar';
import { CaseStudyDetail } from '@/components/CaseStudyDetail';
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
  const project = selectProjectBySlug(data, slug);

  if (!project) {
    return { title: 'Case Study Not Found' };
  }

  const locale: Locale = lang === 'fr' || lang === 'ar' ? lang : 'en';
  const titleText = getLocalizedText(project.title, locale);
  const title = `${titleText} — Case Study`;
  const description = getLocalizedText(project.shortDescription, locale);

  return {
    title,
    description,
    alternates: {
      canonical: `/${lang}/work/${slug}`,
      languages: {
        en: `/en/work/${slug}`,
        fr: `/fr/work/${slug}`,
        ar: `/ar/work/${slug}`,
      },
    },
    openGraph: {
      title,
      description,
      type: 'video.other',
      url: `https://evoless.com/${lang}/work/${slug}`,
      images: [
        {
          url: project.thumbnail || '/images/houssam-elmsafer.jpg',
          width: 1200,
          height: 675,
          alt: titleText,
        },
      ],
    },
  };
}

export default async function CaseStudyPage({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string; slug: string }>;
  searchParams?: Promise<{ preview?: string }>;
}) {
  const { lang, slug } = await params;
  const search = await searchParams;
  const isPreview = search?.preview === 'true';

  if (lang !== 'en' && lang !== 'fr' && lang !== 'ar') {
    notFound();
  }

  const data = await getCachedPortfolioData();
  const project = selectProjectBySlug(data, slug);
  if (!project) {
    notFound();
  }

  if (!project.published && !isPreview) {
    notFound();
  }

  const locale = lang as Locale;
  const categories = selectCategories(data);
  const settings = selectSiteSettings(data);
  const relatedProjects = selectRelatedProjects(data, project, 3);
  const localizedTitle = getLocalizedText(project.title, locale);
  const localizedDesc = getLocalizedText(project.shortDescription, locale);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    name: localizedTitle,
    description: localizedDesc,
    thumbnailUrl: project.thumbnail ? [project.thumbnail] : undefined,
    uploadDate: `${project.year}-01-01T00:00:00Z`,
    creator: {
      '@type': 'Person',
      name: 'Houssam Elmsafer',
      jobTitle: 'Video Editor & Motion Designer',
    },
  };

  return (
    <div className="flex flex-col min-h-screen">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Navbar locale={locale} settings={settings} />

      <main className="flex-1">
        <CaseStudyDetail
          locale={locale}
          project={project}
          categories={categories}
          relatedProjects={relatedProjects}
          settings={settings}
          isPreview={isPreview}
        />
      </main>

      <FloatingWhatsApp locale={locale} settings={settings} />
      <Footer locale={locale} settings={settings} />
    </div>
  );
}
