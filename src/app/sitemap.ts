import { MetadataRoute } from 'next';
import { getCachedPortfolioData, selectPublishedProjects } from '@/lib/cms-store';

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://evoless.com';
  const data = await getCachedPortfolioData();
  const projects = selectPublishedProjects(data);

  const locales = ['en', 'fr', 'ar'] as const;

  const entries: MetadataRoute.Sitemap = locales.map((lang) => ({
    url: `${baseUrl}/${lang}`,
    lastModified: new Date(),
    changeFrequency: 'weekly',
    priority: 1.0,
    alternates: {
      languages: {
        en: `${baseUrl}/en`,
        fr: `${baseUrl}/fr`,
        ar: `${baseUrl}/ar`,
      },
    },
  }));

  projects.forEach((proj) => {
    locales.forEach((lang) => {
      entries.push({
        url: `${baseUrl}/${lang}/work/${proj.slug}`,
        lastModified: new Date(),
        changeFrequency: 'monthly',
        priority: 0.8,
        alternates: {
          languages: {
            en: `${baseUrl}/en/work/${proj.slug}`,
            fr: `${baseUrl}/fr/work/${proj.slug}`,
            ar: `${baseUrl}/ar/work/${proj.slug}`,
          },
        },
      });
    });
  });

  return entries;
}
