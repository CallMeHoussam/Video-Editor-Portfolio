'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { Locale, Project, Folder, Category } from '@/types/portfolio';
import { translations } from '@/lib/translations';
import { getLocalizedText, pickByLocale } from '@/lib/translations-helpers';
import { VideoThumbnail } from './VideoThumbnail';
import { VideoPlayer } from './VideoPlayer';
import { ProjectCard } from './ProjectCard';
import { Reveal } from './Reveal';
import { ArrowLeft, ArrowRight, ArrowUpRight, FolderOpen, Play, X } from 'lucide-react';

interface PortfolioSectionProps {
  locale: Locale;
  projects: Project[];
  categories?: Category[];
  folders?: Folder[];
}

type CategoryTabId = 'all' | 'e-commerce' | 'educational' | 'shorts' | 'long' | 'motion-graphics';

interface FolderEntry {
  folder: Folder;
  projects: Project[];
  bestOne: Project;
  remaining: Project[];
  count: number;
  pillar: Exclude<CategoryTabId, 'all'>;
}

function inferProjectPillar(project: Project): Exclude<CategoryTabId, 'all'> {
  const cats = project.categories || [];
  if (project.aspectRatio === '16:9' || cats.includes('long')) {
    return 'long';
  }
  if (cats.includes('e-commerce')) return 'e-commerce';
  if (cats.includes('educational')) return 'educational';
  if (cats.includes('motion-graphics')) return 'motion-graphics';
  if (cats.includes('shorts')) return 'shorts';

  if (project.folderId) {
    const f = project.folderId.toLowerCase();
    if (f.includes('tucoso') || f.includes('naza') || f.includes('ajial') || f.includes('commercial')) {
      return 'e-commerce';
    }
    if (f.includes('motion') || f.includes('explainer')) return 'motion-graphics';
    if (f.includes('lionsgeek') || f.includes('widescreen')) return 'long';
    if (f === 'shorts') return 'shorts';
  }
  return 'educational';
}

export function PortfolioSection({
  locale,
  projects,
  folders = [],
}: PortfolioSectionProps) {
  const t = translations[locale].portfolio;
  const [activeTab, setActiveTab] = useState<CategoryTabId>('all');
  const [selectedFolderByTab, setSelectedFolderByTab] = useState<Record<string, string | null>>({});
  const [activeTheaterProject, setActiveTheaterProject] = useState<Project | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  useEffect(() => {
    if (!activeTheaterProject) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveTheaterProject(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activeTheaterProject]);

  // Organize folders and curate balanced 8 vertical (2x4) + 2 widescreen (1x2) flagship items in "All"
  const { folderEntries, folderNameMap, allLongProjects, allShortsProjects, flagshipHighlights } =
    useMemo(() => {
      const fMap = new Map<string, string>();
      folders.forEach((f) => fMap.set(f.id, getLocalizedText(f.name, locale)));

      const entries: FolderEntry[] = [];
      for (const folder of folders) {
        const folderProjects = projects.filter(
          (p) => p.folderId === folder.id || p.folderId === folder.slug
        );
        if (folderProjects.length === 0) continue;

        const bestOne = folderProjects.find((p) => p.featured) || folderProjects[0];
        const remaining = folderProjects.filter((p) => p.id !== bestOne.id);
        const pillar = inferProjectPillar(bestOne);

        entries.push({
          folder,
          projects: folderProjects,
          bestOne,
          remaining,
          count: folderProjects.length,
          pillar,
        });
      }

      const longItems = projects
        .filter((p) => inferProjectPillar(p) === 'long')
        .sort((a, b) => Number(b.featured) - Number(a.featured) || a.order - b.order);

      const shortsItems = projects
        .filter((p) => inferProjectPillar(p) === 'shorts')
        .sort((a, b) => Number(b.featured) - Number(a.featured) || a.order - b.order);

      // Executive "All" Curated Highlights: strictly 8 portrait 9:16 (2 balanced rows of 4) + 2 landscape 16:9 (1 row of 2).
      // Lead card #1 (`drive-tucoso-7`) is distinct from Hero's default lead (`project-1` MAMA RAHIK).
      const portraitPool: Project[] = [];
      const landscapePool: Project[] = [];

      const byPillar: Record<'e-commerce' | 'educational' | 'motion-graphics' | 'shorts', Project[]> = {
        'e-commerce': entries
          .filter((e) => e.pillar === 'e-commerce')
          .map((e) => e.bestOne)
          .sort((a, b) => (a.id === 'drive-tucoso-7' ? -1 : b.id === 'drive-tucoso-7' ? 1 : a.order - b.order)),
        educational: entries.filter((e) => e.pillar === 'educational').map((e) => e.bestOne),
        'motion-graphics': entries.filter((e) => e.pillar === 'motion-graphics').map((e) => e.bestOne),
        shorts: shortsItems.filter((p) => p.featured).length > 0
          ? [...shortsItems.filter((p) => p.featured), ...shortsItems.filter((p) => !p.featured)]
          : shortsItems,
      };

      // Guarantee diverse representation across all 4 vertical pillars to fill 2 crisp rows of 4 (= 8 items)
      const roundOrder: ('e-commerce' | 'educational' | 'motion-graphics' | 'shorts')[] = [
        'e-commerce',
        'educational',
        'motion-graphics',
        'shorts',
        'e-commerce',
        'educational',
        'motion-graphics',
        'e-commerce',
      ];
      const cursor: Record<string, number> = {
        'e-commerce': 0,
        educational: 0,
        'motion-graphics': 0,
        shorts: 0,
      };
      const usedHighlightIds = new Set<string>();

      // Put non-Hero-duplicate leads first (reserve project-1 for late/optional fill only if needed)
      for (const pKey of roundOrder) {
        const list = byPillar[pKey] || [];
        while (cursor[pKey] < list.length) {
          const candidate = list[cursor[pKey]++];
          if (
            portraitPool.length === 0 &&
            candidate.id === 'project-1'
          ) {
            continue;
          }
          if (!usedHighlightIds.has(candidate.id) && candidate.aspectRatio !== '16:9') {
            portraitPool.push(candidate);
            usedHighlightIds.add(candidate.id);
            break;
          }
        }
        if (portraitPool.length >= 8) break;
      }

      // Top up to 8 vertical cards from remaining vertical bestOnes if any pillar ran short
      if (portraitPool.length < 8) {
        const fallbackVertical = [
          ...entries.map((e) => e.bestOne),
          ...shortsItems,
          ...projects,
        ].filter((p) => p.aspectRatio !== '16:9');
        for (const p of fallbackVertical) {
          if (portraitPool.length >= 8) break;
          if (!usedHighlightIds.has(p.id)) {
            portraitPool.push(p);
            usedHighlightIds.add(p.id);
          }
        }
      }

      // 2 flagship 16:9 widescreen cuts (LionsGeek Documentary + Murafeqi UI)
      for (const longProj of longItems) {
        if (!usedHighlightIds.has(longProj.id)) {
          landscapePool.push(longProj);
          usedHighlightIds.add(longProj.id);
        }
        if (landscapePool.length >= 2) break;
      }

      return {
        folderEntries: entries,
        folderNameMap: fMap,
        allLongProjects: longItems,
        allShortsProjects: shortsItems,
        flagshipHighlights: [...portraitPool.slice(0, 8), ...landscapePool.slice(0, 2)],
      };
    }, [projects, folders, locale]);

  // Strictly 6 Top-Level Tabs Only
  const topTabs: { id: CategoryTabId; label: string }[] = [
    {
      id: 'all',
      label: pickByLocale(locale, { en: 'All', fr: 'Tout', ar: 'الكل' }),
    },
    {
      id: 'e-commerce',
      label: pickByLocale(locale, {
        en: 'E-commerce',
        fr: 'E-commerce',
        ar: 'التجارة الإلكترونية',
      }),
    },
    {
      id: 'educational',
      label: pickByLocale(locale, {
        en: 'Educational',
        fr: 'Éducatif',
        ar: 'تعليمي',
      }),
    },
    {
      id: 'shorts',
      label: pickByLocale(locale, { en: 'Shorts', fr: 'Shorts', ar: 'شورتس' }),
    },
    {
      id: 'long',
      label: pickByLocale(locale, {
        en: 'Long',
        fr: 'Long',
        ar: 'فيديوهات طويلة',
      }),
    },
    {
      id: 'motion-graphics',
      label: pickByLocale(locale, {
        en: 'Motion Graphics',
        fr: 'Motion Design',
        ar: 'موشن جرافيك',
      }),
    },
  ];

  const handleSelectTab = (tabId: CategoryTabId) => {
    setActiveTab(tabId);
  };

  const getFoldersForPillar = (pillar: Exclude<CategoryTabId, 'all'>) =>
    folderEntries.filter((e) => e.pillar === pillar);

  const renderVerticalGrid = (items: Project[], overrideFolderName?: string) => (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
      {items.map((proj) => (
        <ProjectCard
          key={proj.id}
          project={proj}
          locale={locale}
          folderName={overrideFolderName || (proj.folderId ? folderNameMap.get(proj.folderId) : undefined)}
          onQuickWatch={setActiveTheaterProject}
        />
      ))}
    </div>
  );

  const renderWidescreenGrid = (items: Project[]) => (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
      {items.map((proj) => (
        <ProjectCard
          key={proj.id}
          project={proj}
          locale={locale}
          folderName={proj.folderId ? folderNameMap.get(proj.folderId) : undefined}
          onQuickWatch={setActiveTheaterProject}
        />
      ))}
    </div>
  );

  const activeTabFolders =
    activeTab === 'e-commerce' || activeTab === 'educational' || activeTab === 'motion-graphics'
      ? getFoldersForPillar(activeTab)
      : [];

  const activeFolderId = selectedFolderByTab[activeTab] || null;
  const focusedFolderEntry = activeFolderId
    ? activeTabFolders.find((e) => e.folder.id === activeFolderId) || null
    : null;

  return (
    <section id="work" className="section-rule py-16 sm:py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        {/* Clean Editorial Header */}
        <Reveal>
          <div className="mb-8 sm:mb-10">
            <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-[var(--text-muted)] mb-2">
              {pickByLocale(locale, {
                en: 'Index · Selected Archive',
                fr: 'Portfolio · Archives Choisies',
                ar: 'أرشيف الأعمال المختارة',
              })}
            </p>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-[-0.025em] text-[var(--text-primary)]">
                  {t.sectionTitle}
                </h2>
                <p className="text-sm sm:text-base text-[var(--text-secondary)] mt-2 max-w-xl">
                  {t.sectionSubtitle}
                </p>
              </div>
              <span className="text-xs font-mono text-[var(--text-muted)] tabular-nums shrink-0">
                {projects.length}{' '}
                {pickByLocale(locale, {
                  en: 'published films',
                  fr: 'réalisations publiées',
                  ar: 'عملاً منشوراً',
                })}
              </span>
            </div>
          </div>

          {/* Tier 1: Strictly 6-Tab Single Non-Wrapping Category Bar */}
          <div className="w-full overflow-x-auto no-scrollbar mb-6">
            <div
              role="tablist"
              aria-label={pickByLocale(locale, {
                en: 'Portfolio categories',
                fr: 'Catégories du portfolio',
                ar: 'تصنيفات الأعمال',
              })}
              className="inline-flex flex-nowrap items-center gap-1.5 min-w-max p-1.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-subtle)] backdrop-blur-md"
            >
              {topTabs.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => handleSelectTab(tab.id)}
                    className={`min-h-[44px] px-4 sm:px-5 rounded-full text-xs sm:text-[13px] whitespace-nowrap transition-all cursor-pointer shrink-0 flex items-center justify-center ${
                      isActive
                        ? 'bg-[var(--cta-bg)] text-[var(--cta-text)] font-semibold shadow-sm'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-elevated)] font-medium'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tier 2: Secondary Client Folder Switcher (E-commerce / Educational / Motion Graphics only) */}
          {(activeTab === 'e-commerce' ||
            activeTab === 'educational' ||
            activeTab === 'motion-graphics') &&
            activeTabFolders.length > 0 && (
              <div className="w-full overflow-x-auto no-scrollbar mb-10 pb-1">
                <div className="inline-flex flex-nowrap items-center gap-2 min-w-max">
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedFolderByTab((prev) => ({ ...prev, [activeTab]: null }))
                    }
                    className={`min-h-[42px] px-4 rounded-full text-xs whitespace-nowrap border transition-colors cursor-pointer shrink-0 flex items-center gap-2 ${
                      !activeFolderId
                        ? 'border-[var(--accent-border)] bg-[var(--accent-badge-bg)] text-[var(--accent)] font-semibold backdrop-blur-md'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-hover)]'
                    }`}
                  >
                    <span>
                      {pickByLocale(locale, {
                        en: `All Series (${activeTabFolders.length})`,
                        fr: `Toutes les séries (${activeTabFolders.length})`,
                        ar: `جميع السلاسل (${activeTabFolders.length})`,
                      })}
                    </span>
                  </button>

                  {activeTabFolders.map(({ folder, count }) => {
                    const isFocused = activeFolderId === folder.id;
                    return (
                      <button
                        key={folder.id}
                        type="button"
                        onClick={() =>
                          setSelectedFolderByTab((prev) => ({
                            ...prev,
                            [activeTab]: folder.id,
                          }))
                        }
                        className={`min-h-[42px] px-4 rounded-full text-xs whitespace-nowrap border transition-colors cursor-pointer shrink-0 flex items-center gap-1.5 ${
                          isFocused
                            ? 'border-[var(--accent-border)] bg-[var(--accent-badge-bg)] text-[var(--accent)] font-semibold backdrop-blur-md'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-hover)]'
                        }`}
                      >
                        <span>{getLocalizedText(folder.name, locale)}</span>
                        <span className="font-mono text-[11px] opacity-65 tabular-nums">
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
        </Reveal>

        {/* TAB BODY RENDERER */}
        {projects.length === 0 ? (
          <div className="py-20 text-center border border-[var(--border-subtle)] rounded-xl bg-[var(--bg-surface)]">
            <h3 className="font-display text-lg font-medium text-[var(--text-primary)] mb-2">
              {t.emptyTitle}
            </h3>
            <p className="text-sm text-[var(--text-secondary)] max-w-md mx-auto">
              {t.emptySubtitle}
            </p>
          </div>
        ) : activeTab === 'all' ? (
          /* ============================================== */
          /* TAB 1: CURATED FLAGSHIP "ALL" (8 PORTRAIT + 2 WIDESCREEN) */
          /* ============================================== */
          <div className="flex flex-col gap-12 pt-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
              <span>
                {pickByLocale(locale, {
                  en: `Executive highlight reel — 8 vertical & 2 widescreen flagship cuts across every discipline.`,
                  fr: `Sélection exécutive — 8 formats verticaux et 2 films grand format couvrant chaque spécialité.`,
                  ar: `مختارات تنفيذية — 8 أعمال عمودية بارزة وفيلمان بالشاشة العريضة تغطي كافة التخصصات.`,
                })}
              </span>
              <span dir="ltr" className="font-mono text-[11px] text-[var(--accent)]">
                8× 9:16 + 2× 16:9
              </span>
            </div>

            {flagshipHighlights.some((p) => p.aspectRatio !== '16:9') && (
              <div>
                {renderVerticalGrid(
                  flagshipHighlights.filter((p) => p.aspectRatio !== '16:9')
                )}
              </div>
            )}

            {flagshipHighlights.some((p) => p.aspectRatio === '16:9') && (
              <div className="pt-8 border-t border-[var(--border-subtle)]">
                <div className="flex items-center justify-between mb-6">
                  <p className="text-xs font-mono uppercase tracking-[0.14em] text-[var(--text-muted)]">
                    {pickByLocale(locale, {
                      en: 'Widescreen 16:9 Highlights',
                      fr: 'Grand Format 16:9 (Documentaire & UI)',
                      ar: 'أبرز الإنتاجات بالشاشة العريضة 16:9',
                    })}
                  </p>
                  <button
                    type="button"
                    onClick={() => handleSelectTab('long')}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:text-[var(--text-primary)] cursor-pointer transition-colors"
                  >
                    <span>
                      {pickByLocale(locale, {
                        en: 'Explore Long',
                        fr: 'Voir les formats Long',
                        ar: 'استكشف الفيديوهات الطويلة',
                      })}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
                  </button>
                </div>
                {renderWidescreenGrid(
                  flagshipHighlights.filter((p) => p.aspectRatio === '16:9')
                )}
              </div>
            )}
          </div>
        ) : activeTab === 'long' ? (
          /* ============================================== */
          /* TAB 5: LONG (16:9 WIDESCREEN SHOWCASE ONLY)    */
          /* ============================================== */
          <div className="pt-2">
            <p className="text-xs text-[var(--text-muted)] mb-8">
              {pickByLocale(locale, {
                en: 'Dedicated 16:9 widescreen showcase: documentary editing, LionsGeek broadcast news segments, and commercial UI films.',
                fr: 'Toutes les réalisations grand format 16:9 : documentaires, journaux télévisés LionsGeek et présentations cinématiques.',
                ar: 'معرض مخصص لأعمال الشاشة العريضة 16:9: أفلام وثائقية، نشرات وتقارير تلفزيونية، وعروض واجهات سينمائية.',
              })}
            </p>
            {renderWidescreenGrid(allLongProjects)}
          </div>
        ) : activeTab === 'shorts' ? (
          /* ============================================== */
          /* TAB 4: SHORTS (9:16 STANDALONE CUTS ONLY)      */
          /* ============================================== */
          <div className="pt-2">
            <p className="text-xs text-[var(--text-muted)] mb-8">
              {pickByLocale(locale, {
                en: 'Standalone one-off 9:16 vertical cuts crafted outside multi-video client series.',
                fr: 'Vidéos verticales 9:16 autonomes (hors séries clients récurrentes).',
                ar: 'مقاطع عمودية مستقلة 9:16 أُنتجت كمشاريع فردية خارج سلاسل العملاء المتكررة.',
              })}
            </p>
            {renderVerticalGrid(allShortsProjects)}
          </div>
        ) : focusedFolderEntry ? (
          /* ============================================== */
          /* CLIENT FOLDER SERIES FOCUS VIEW                */
          /* ============================================== */
          <div className="flex flex-col gap-10 animate-fade-in">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[var(--border-subtle)]">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    setSelectedFolderByTab((prev) => ({ ...prev, [activeTab]: null }))
                  }
                  className="min-h-[42px] px-3.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-hover)] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" />
                  <span>
                    {pickByLocale(locale, {
                      en: 'All Series',
                      fr: 'Toutes les séries',
                      ar: 'جميع السلاسل',
                    })}
                  </span>
                </button>
                <div>
                  <h3 className="font-display text-xl sm:text-2xl font-semibold text-[var(--text-primary)]">
                    {getLocalizedText(focusedFolderEntry.folder.name, locale)}
                  </h3>
                  {focusedFolderEntry.folder.description && (
                    <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
                      {getLocalizedText(focusedFolderEntry.folder.description, locale)}
                    </p>
                  )}
                </div>
              </div>

              <Link
                href={`/${locale}/folder/${focusedFolderEntry.folder.slug}`}
                className="min-h-[40px] px-4 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-border)] inline-flex items-center gap-1.5 transition-colors"
              >
                <span>
                  {pickByLocale(locale, {
                    en: 'Open Folder Page',
                    fr: 'Page du dossier',
                    ar: 'فتح صفحة المجلد',
                  })}
                </span>
                <ArrowUpRight className="w-3.5 h-3.5 rtl:-scale-x-100" />
              </Link>
            </div>

            {/* Folder Spotlight ("Best One") */}
            {(() => {
              const { bestOne, folder } = focusedFolderEntry;
              const bestTitle = getLocalizedText(bestOne.title, locale);
              const bestSummary = getLocalizedText(bestOne.shortDescription, locale);
              const folderLabel = getLocalizedText(folder.name, locale);

              return (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-center bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-4 sm:p-7">
                  <div
                    className="lg:col-span-5 flex justify-center bg-[#09090B] rounded-lg p-4 border border-[var(--border-subtle)]"
                    onMouseEnter={() => setHoveredId(bestOne.id)}
                    onMouseLeave={() => setHoveredId(null)}
                  >
                    <button
                      type="button"
                      onClick={() => setActiveTheaterProject(bestOne)}
                      aria-label={`Play ${bestTitle}`}
                      className={`group relative block w-full overflow-hidden rounded-md cursor-pointer border border-[var(--border-subtle)] hover:border-[var(--border-hover)] transition-colors ${
                        bestOne.aspectRatio === '9:16'
                          ? 'aspect-[9/16] max-w-[260px]'
                          : 'aspect-video'
                      }`}
                    >
                      <VideoThumbnail
                        thumbnailUrl={bestOne.thumbnail}
                        previewVideo={bestOne.previewVideo}
                        title={bestTitle}
                        folderName={folderLabel}
                        aspectRatio={bestOne.aspectRatio}
                        isHovering={hoveredId === bestOne.id}
                      />
                    </button>
                  </div>

                  <div className="lg:col-span-7">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-mono uppercase tracking-[0.12em] border border-[var(--accent-border)] bg-[var(--accent-badge-bg)] backdrop-blur-md text-[var(--accent)] mb-4">
                      {t.featuredBadge}
                    </span>

                    <h4 className="font-display text-xl sm:text-2xl font-semibold tracking-[-0.015em] text-[var(--text-primary)] leading-snug mb-3">
                      <Link
                        href={`/${locale}/work/${bestOne.slug}`}
                        className="hover:text-[var(--accent)] transition-colors"
                      >
                        {bestTitle}
                      </Link>
                    </h4>

                    {bestSummary && (
                      <p className="text-sm text-[var(--text-secondary)] leading-relaxed mb-6 max-w-xl">
                        {bestSummary}
                      </p>
                    )}

                    <dl className="grid grid-cols-2 sm:grid-cols-3 gap-4 py-4 border-t border-b border-[var(--border-subtle)] text-xs mb-6">
                      <div>
                        <dt className="text-[var(--text-muted)] mb-0.5">
                          {pickByLocale(locale, { en: 'Role', fr: 'Rôle', ar: 'الدور' })}
                        </dt>
                        <dd className="text-[var(--text-primary)] font-medium truncate">
                          {getLocalizedText(bestOne.role, locale)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[var(--text-muted)] mb-0.5">
                          {pickByLocale(locale, { en: 'Format', fr: 'Format', ar: 'المقاس' })}
                        </dt>
                        <dd dir="ltr" className="text-[var(--text-primary)] font-medium text-start">
                          {bestOne.aspectRatio || '9:16'}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[var(--text-muted)] mb-0.5">
                          {pickByLocale(locale, { en: 'Year', fr: 'Année', ar: 'السنة' })}
                        </dt>
                        <dd className="text-[var(--text-primary)] font-medium tabular-nums">
                          {bestOne.year}
                        </dd>
                      </div>
                    </dl>

                    <div className="flex flex-wrap items-center gap-3.5">
                      <button
                        type="button"
                        onClick={() => setActiveTheaterProject(bestOne)}
                        className="min-h-[44px] px-5 py-2.5 rounded-full bg-[var(--cta-bg)] text-[var(--cta-text)] hover:bg-[var(--cta-hover-bg)] text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>
                          {pickByLocale(locale, {
                            en: 'Watch Film',
                            fr: 'Lire la vidéo',
                            ar: 'مشاهدة الفيديو',
                          })}
                        </span>
                      </button>

                      <Link
                        href={`/${locale}/work/${bestOne.slug}`}
                        className="min-h-[44px] px-4 py-2.5 rounded-full border border-[var(--border-strong)] text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-border)] inline-flex items-center gap-1.5 transition-colors"
                      >
                        <span>{t.viewProject}</span>
                        <ArrowUpRight className="w-3.5 h-3.5 rtl:-scale-x-100" />
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Remaining Cuts in Selected Client Series */}
            {focusedFolderEntry.remaining.length > 0 && (
              <div>
                <h4 className="text-xs font-mono uppercase tracking-[0.14em] text-[var(--text-muted)] mb-5">
                  {pickByLocale(locale, {
                    en: `Remaining cuts in this series (${focusedFolderEntry.remaining.length})`,
                    fr: `Autres vidéos de la série (${focusedFolderEntry.remaining.length})`,
                    ar: `بقية الفيديوهات في هذه السلسلة (${focusedFolderEntry.remaining.length})`,
                  })}
                </h4>
                {renderVerticalGrid(
                  focusedFolderEntry.remaining,
                  getLocalizedText(focusedFolderEntry.folder.name, locale)
                )}
              </div>
            )}
          </div>
        ) : (
          /* ============================================== */
          /* CATEGORY FOLDER OVERVIEW CARDS GRID            */
          /* ============================================== */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
            {activeTabFolders.map(({ folder, bestOne, count }, idx) => {
              const folderName = getLocalizedText(folder.name, locale);
              const folderDesc = getLocalizedText(folder.description, locale);
              const bestTitle = getLocalizedText(bestOne.title, locale);

              return (
                <article
                  key={folder.id}
                  onMouseEnter={() => setHoveredId(folder.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  className="group flex flex-col rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--border-hover)] hover:bg-[var(--bg-surface-elevated)] transition-all duration-300 p-3"
                >
                  <button
                    type="button"
                    onClick={() => setActiveTheaterProject(bestOne)}
                    aria-label={`Play ${bestTitle}`}
                    className="relative block w-full aspect-[9/16] overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[#09090B] cursor-pointer text-start"
                  >
                    <VideoThumbnail
                      thumbnailUrl={bestOne.thumbnail}
                      previewVideo={bestOne.previewVideo}
                      title={bestTitle}
                      folderName={folderName}
                      aspectRatio={bestOne.aspectRatio}
                      isHovering={hoveredId === folder.id}
                    />
                  </button>

                  <div className="pt-3.5 px-1 pb-1 flex flex-col flex-1 justify-between gap-3">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                          {String(idx + 1).padStart(2, '0')} · {count}{' '}
                          {pickByLocale(locale, {
                            en: count > 1 ? 'cuts' : 'cut',
                            fr: count > 1 ? 'vidéos' : 'vidéo',
                            ar: count > 1 ? 'مقاطع' : 'مقطع',
                          })}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-[0.1em] border border-[var(--accent-border)] bg-[var(--accent-badge-bg)] text-[var(--accent)]">
                          Best One Lead
                        </span>
                      </div>

                      <h3 className="font-display text-base sm:text-lg font-semibold text-[var(--text-primary)] leading-snug mb-1">
                        {folderName}
                      </h3>

                      {folderDesc && (
                        <p className="text-xs text-[var(--text-secondary)] leading-relaxed line-clamp-2">
                          {folderDesc}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-3 border-t border-[var(--border-subtle)]">
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedFolderByTab((prev) => ({
                            ...prev,
                            [activeTab]: folder.id,
                          }))
                        }
                        className="min-h-[40px] flex-1 px-3 rounded-full bg-[var(--bg-primary)] border border-[var(--border-strong)] hover:border-[var(--accent-border)] text-xs font-medium text-[var(--text-primary)] hover:text-[var(--accent)] inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <FolderOpen className="w-3.5 h-3.5" />
                        <span>
                          {pickByLocale(locale, {
                            en: `Explore Series (${count})`,
                            fr: `Ouvrir la série (${count})`,
                            ar: `استعراض السلسلة (${count})`,
                          })}
                        </span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Controlled Responsive Cinema Lightbox Player Modal */}
      {activeTheaterProject && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#09090B]/92 backdrop-blur-md animate-fade-in"
          role="dialog"
          aria-modal="true"
          aria-label={getLocalizedText(activeTheaterProject.title, locale)}
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveTheaterProject(null);
          }}
        >
          <div className="w-full max-w-4xl flex flex-col gap-3 max-h-[94dvh]">
            <div className="flex items-center justify-between gap-4 text-[#F4F4F5]">
              <div className="min-w-0">
                <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#A1A1AA]">
                  {activeTheaterProject.client} · {activeTheaterProject.aspectRatio} ·{' '}
                  {activeTheaterProject.year}
                </p>
                <h3 className="font-display text-base sm:text-lg font-medium truncate">
                  {getLocalizedText(activeTheaterProject.title, locale)}
                </h3>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <Link
                  href={`/${locale}/work/${activeTheaterProject.slug}`}
                  onClick={() => setActiveTheaterProject(null)}
                  className="hidden sm:inline-flex items-center gap-1 min-h-[40px] px-3.5 rounded-full border border-white/15 bg-white/[0.04] backdrop-blur-md text-xs text-[#F4F4F5] hover:bg-white/10 transition-colors"
                >
                  <span>{t.viewProject}</span>
                  <ArrowUpRight className="w-3.5 h-3.5 rtl:-scale-x-100" />
                </Link>
                <button
                  type="button"
                  onClick={() => setActiveTheaterProject(null)}
                  aria-label="Close player"
                  className="w-11 h-11 flex items-center justify-center rounded-full border border-white/15 bg-white/[0.04] backdrop-blur-md hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <VideoPlayer
              provider={activeTheaterProject.videoProvider}
              url={activeTheaterProject.videoUrl}
              poster={activeTheaterProject.thumbnail}
              aspectRatio={activeTheaterProject.aspectRatio}
              title={getLocalizedText(activeTheaterProject.title, locale)}
              r2Key={activeTheaterProject.r2Key}
              bunnyLibraryId={activeTheaterProject.bunnyLibraryId}
              bunnyVideoId={activeTheaterProject.bunnyVideoId}
            />
          </div>
        </div>
      )}
    </section>
  );
}
