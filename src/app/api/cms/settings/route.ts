import { NextRequest, NextResponse } from 'next/server';
import { getPortfolioDataAsync, savePortfolioDataAsync } from '@/lib/cms-store';
import { SiteSettings } from '@/types/portfolio';
import { verifyAdminRequest } from '@/lib/auth';
import { parseVideoUrl, normalizeVideoProvider } from '@/lib/video-utils';
import { revalidatePortfolioPaths } from '@/lib/revalidate-portfolio';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function PUT(req: NextRequest) {
  try {
    if (!verifyAdminRequest(req)) {
      return NextResponse.json(
        { success: false, message: 'Unauthorized. Admin authentication required.' },
        { status: 401 }
      );
    }

    const settingsUpdate: Partial<SiteSettings> = await req.json();
    const data = await getPortfolioDataAsync();

    if (settingsUpdate.showreel?.videoUrl) {
      const envLib = process.env.BUNNY_STREAM_LIBRARY_ID?.trim() || undefined;
      const parsed = parseVideoUrl(
        settingsUpdate.showreel.videoUrl,
        settingsUpdate.showreel.bunnyLibraryId || envLib
      );
      if (parsed.valid) {
        settingsUpdate.showreel.provider = normalizeVideoProvider(parsed.provider);
        settingsUpdate.showreel.videoUrl = parsed.directUrl || parsed.embedUrl || settingsUpdate.showreel.videoUrl;
        if (parsed.provider === 'bunny') {
          settingsUpdate.showreel.bunnyLibraryId =
            parsed.libraryId || settingsUpdate.showreel.bunnyLibraryId || envLib;
          settingsUpdate.showreel.bunnyVideoId =
            parsed.bunnyVideoId || settingsUpdate.showreel.bunnyVideoId;
        }
      }
    }

    // Deep-merge sectionsVisibility if provided partially
    const mergedSectionsVisibility = settingsUpdate.sectionsVisibility
      ? {
          ...(data.settings.sectionsVisibility || {}),
          ...settingsUpdate.sectionsVisibility,
        }
      : data.settings.sectionsVisibility;

    data.settings = {
      ...data.settings,
      ...settingsUpdate,
      sectionsVisibility: mergedSectionsVisibility,
    };

    const saveResult = await savePortfolioDataAsync(data);
    if (!saveResult.success) {
      return NextResponse.json(
        {
          success: false,
          code: saveResult.code,
          message: saveResult.error || 'Failed to persist settings.',
        },
        { status: 503 }
      );
    }

    revalidatePortfolioPaths();

    return NextResponse.json({
      success: true,
      provider: saveResult.provider,
      settings: data.settings,
    });
  } catch (err) {
    console.error('Error updating settings:', err);
    return NextResponse.json({ success: false, message: 'Failed to update settings' }, { status: 500 });
  }
}
