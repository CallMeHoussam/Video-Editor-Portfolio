import { revalidatePath, revalidateTag } from 'next/cache';

const SUPPORTED_LOCALES = ['en', 'fr', 'ar'] as const;

/**
 * Revalidates all cached public portfolio routes, tags, and localized segments
 * so newly published Studio CMS changes propagate immediately without a rebuild.
 */
export function revalidatePortfolioPaths(options?: { projectSlug?: string; folderSlug?: string }) {
  try {
    revalidateTag('portfolio-data', { expire: 0 });
    revalidatePath('/', 'layout');
    revalidatePath('/[lang]', 'layout');

    for (const lang of SUPPORTED_LOCALES) {
      revalidatePath(`/${lang}`, 'page');
      revalidatePath(`/${lang}/work`, 'page');

      if (options?.projectSlug) {
        revalidatePath(`/${lang}/work/${options.projectSlug}`, 'page');
      }

      if (options?.folderSlug) {
        revalidatePath(`/${lang}/folder/${options.folderSlug}`, 'page');
      }
    }

    revalidatePath('/studio', 'page');
    revalidatePath('/sitemap.xml');
  } catch (err) {
    console.warn('[Revalidate Portfolio Paths] Warning:', err);
  }
}
