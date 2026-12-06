import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Locale } from '@/types/portfolio';
import {
  getCachedPortfolioData,
  selectPublishedProjects,
  selectFolders,
  selectCategories,
  selectServices,
  selectExperiences,
  selectEducation,
  selectSkills,
  selectSiteSettings,
} from '@/lib/cms-store';
import { Navbar } from '@/components/Navbar';
import { CinematicHero } from '@/components/CinematicHero';
import { PortfolioSection } from '@/components/PortfolioSection';
import { ServicesSection } from '@/components/ServicesSection';
import { AboutSection } from '@/components/AboutSection';
import { ContactSection } from '@/components/ContactSection';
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
    fr: 'Evoless — Monteur Vidéo Créatif & Motion Designer',
    ar: 'Evoless — مونتير فيديو إبداعي ومصمم موشن جرافيك',
    en: 'Evoless — Creative Video Editor & Motion Designer',
  };

  const descByLang: Record<string, string> = {
    fr: 'Portfolio de Houssam Elmsafer (Evoless). Montage vidéo professionnel, formats courts à haute rétention, spots publicitaires et motion design à Casablanca, Maroc.',
    ar: 'معرض أعمال حسام المسافر (Evoless). مونتاج فيديو احترافي، ريلز عالية الاستبقاء، إعلانات تجارية، وموشن جرافيك انطلاقاً من الدار البيضاء.',
    en: 'Portfolio of Houssam Elmsafer (Evoless). Professional video editing, high-retention social reels, commercial advertising, and motion design based in Casablanca, Morocco.',
  };

  const ogLocaleByLang: Record<string, string> = {
    fr: 'fr_FR',
    ar: 'ar_AR',
    en: 'en_US',
  };

  const title = titleByLang[lang] || titleByLang.en;
  const description = descByLang[lang] || descByLang.en;

  return {
    title,
    description,
    alternates: {
      canonical: `/${lang}`,
      languages: {
        en: '/en',
        fr: '/fr',
        ar: '/ar',
      },
    },
    openGraph: {
      title,
      description,
      locale: ogLocaleByLang[lang] || 'en_US',
      url: `https://evoless.com/${lang}`,
    },
  };
}

export default async function LocalizedHomePage({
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
  const services = selectServices(data);
  const experiences = selectExperiences(data);
  const education = selectEducation(data);
  const skills = selectSkills(data);

  return (
    <div className="flex flex-col min-h-screen">
      <Navbar locale={locale} settings={settings} />

      <main className="flex-1">
        {settings.sectionsVisibility?.hero !== false && (
          <CinematicHero locale={locale} settings={settings} featuredProjects={projects} />
        )}
        {settings.sectionsVisibility?.portfolio !== false && (
          <PortfolioSection
            locale={locale}
            projects={projects}
            folders={folders}
            categories={categories}
          />
        )}
        {settings.sectionsVisibility?.services !== false && (
          <ServicesSection locale={locale} services={services} />
        )}
        {settings.sectionsVisibility?.about !== false && (
          <AboutSection
            locale={locale}
            settings={settings}
            experiences={experiences}
            education={education}
            skills={skills}
            languages={data.languages}
          />
        )}
        {settings.sectionsVisibility?.contact !== false && (
          <ContactSection locale={locale} settings={settings} />
        )}
      </main>

      <FloatingWhatsApp locale={locale} settings={settings} />
      <Footer locale={locale} settings={settings} />
    </div>
  );
}
