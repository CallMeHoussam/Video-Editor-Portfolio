import { revalidatePath } from 'next/cache';

/**
 * Revalidates all public portfolio routes and localized segments so newly
 * published CMS changes appear immediately without a redeployment.
 */
export function revalidatePortfolioPaths(options?: { projectSlug?: string; folderSlug?: string }) {
  try {
    revalidatePath('/', 'layout');
    revalidatePath('/[lang]', 'layout');
    revalidatePath('/en', 'page');
    revalidatePath('/fr', 'page');
    revalidatePath('/en/work', 'page');
    revalidatePath('/fr/work', 'page');
    revalidatePath('/studio', 'page');
    revalidatePath('/sitemap.xml');

    if (options?.projectSlug) {
      revalidatePath(`/en/work/${options.projectSlug}`, 'page');
      revalidatePath(`/fr/work/${options.projectSlug}`, 'page');
    }

    if (options?.folderSlug) {
      revalidatePath(`/en/folder/${options.folderSlug}`, 'page');
      revalidatePath(`/fr/folder/${options.folderSlug}`, 'page');
    }
  } catch (err) {
    console.warn('[Revalidate Portfolio Paths] Warning:', err);
  }
}
