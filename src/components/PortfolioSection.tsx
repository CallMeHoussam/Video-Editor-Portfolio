'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { Locale, Project, Folder, Category } from '@/types/portfolio';
import { translations } from '@/lib/translations';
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

  // Close lightbox on Escape & lock background scroll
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

  // Organize folders and match every published project cleanly by pillar
  const { folderEntries, folderNameMap, allLongProjects, allShortsProjects, flagshipHighlights } =
    useMemo(() => {
      const fMap = new Map<string, string>();
      folders.forEach((f) => fMap.set(f.id, f.name[locale] || f.name.en));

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

      // Widescreen 16:9 showcase strictly for Long tab
      const longItems = projects
        .filter((p) => inferProjectPillar(p) === 'long')
        .sort((a, b) => Number(b.featured) - Number(a.featured) || a.order - b.order);

      // Standalone 9:16 one-offs strictly for Shorts tab
      const shortsItems = projects
        .filter((p) => inferProjectPillar(p) === 'shorts')
        .sort((a, b) => Number(b.featured) - Number(a.featured) || a.order - b.order);

      // Executive "All" Curated Highlights: 1 flagship Best One per major series/pillar (8 max: 6 portrait + 2 widescreen)
      const portraitPool: Project[] = [];
      const landscapePool: Project[] = [];

      const byPillar: Record<Exclude<CategoryTabId, 'all'>, Project[]> = {
        'e-commerce': entries.filter((e) => e.pillar === 'e-commerce').map((e) => e.bestOne),
        educational: entries.filter((e) => e.pillar === 'educational').map((e) => e.bestOne),
        'motion-graphics': entries.filter((e) => e.pillar === 'motion-graphics').map((e) => e.bestOne),
        shorts: shortsItems.filter((p) => p.featured).length > 0
          ? shortsItems.filter((p) => p.featured)
          : shortsItems.slice(0, 1),
        long: longItems,
      };

      // Guarantee each vertical pillar gets a flagship lead first, then fill up to 6 portrait leads
      const usedHighlightIds = new Set<string>();
      const roundOrder: ('e-commerce' | 'educational' | 'motion-graphics' | 'shorts')[] = [
        'e-commerce',
        'educational',
        'motion-graphics',
        'shorts',
        'e-commerce',
        'educational',
      ];
      const cursor: Record<string, number> = {
        'e-commerce': 0,
        educational: 0,
        'motion-graphics': 0,
        shorts: 0,
      };

      for (const pKey of roundOrder) {
        const list = byPillar[pKey] || [];
        while (cursor[pKey] < list.length) {
          const candidate = list[cursor[pKey]++];
          if (!usedHighlightIds.has(candidate.id) && candidate.aspectRatio !== '16:9') {
            portraitPool.push(candidate);
            usedHighlightIds.add(candidate.id);
            break;
          }
        }
        if (portraitPool.length >= 6) break;
      }

      // Take up to 2 flagship 16:9 widescreen cuts so total All Showcase stays strictly 6-8 highlights
      for (const longProj of byPillar.long) {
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
        flagshipHighlights: [...portraitPool, ...landscapePool].slice(0, 8),
      };
    }, [projects, folders, locale]);

  // Strictly 6 Top-Level Tabs Only
  const topTabs: { id: CategoryTabId; label: string }[] = [
    { id: 'all', label: locale === 'fr' ? 'Tout' : 'All' },
    { id: 'e-commerce', label: 'E-commerce' },
    { id: 'educational', label: locale === 'fr' ? 'Éducatif' : 'Educational' },
    { id: 'shorts', label: 'Shorts' },
    { id: 'long', label: 'Long' },
    { id: 'motion-graphics', label: locale === 'fr' ? 'Motion Design' : 'Motion Graphics' },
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

  // Selected client folder within E-commerce / Educational / Motion Graphics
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
              {locale === 'fr' ? 'Portfolio' : 'Index · Selected Archive'}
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
                {locale === 'fr' ? 'réalisations publiées' : 'published films'}
              </span>
            </div>
          </div>

          {/* Tier 1: Strictly 6-Tab Single Non-Wrapping Category Bar */}
          <div className="w-full overflow-x-auto no-scrollbar mb-6">
            <div
              role="tablist"
              aria-label={locale === 'fr' ? 'Catégories du portfolio' : 'Portfolio categories'}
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
                      {locale === 'fr'
                        ? `Toutes les séries (${activeTabFolders.length})`
                        : `All Series (${activeTabFolders.length})`}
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
                        <span>{folder.name[locale] || folder.name.en}</span>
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
          /* TAB 1: CURATED FLAGSHIP "ALL" (6-8 CUTS MAX)   */
          /* ============================================== */
          <div className="flex flex-col gap-12 pt-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
              <span>
                {locale === 'fr'
                  ? `Sélection exécutive — ${flagshipHighlights.length} réalisations représentatives couvrant chaque format.`
                  : `Executive highlight reel — ${flagshipHighlights.length} flagship cuts representing every category.`}
              </span>
              <span className="font-mono text-[11px] text-[var(--accent)]">
                9:16 Vertical &amp; 16:9 Widescreen
              </span>
            </div>

            {/* Vertical 9:16 Flagship Highlights */}
            {flagshipHighlights.some((p) => p.aspectRatio !== '16:9') && (
              <div>
                {renderVerticalGrid(
                  flagshipHighlights.filter((p) => p.aspectRatio !== '16:9')
                )}
              </div>
            )}

            {/* Widescreen 16:9 Flagship Highlights */}
            {flagshipHighlights.some((p) => p.aspectRatio === '16:9') && (
              <div className="pt-8 border-t border-[var(--border-subtle)]">
                <div className="flex items-center justify-between mb-6">
                  <p className="text-xs font-mono uppercase tracking-[0.14em] text-[var(--text-muted)]">
                    {locale === 'fr'
                      ? 'Grand Format 16:9 (Documentaire & UI)'
                      : 'Widescreen 16:9 Highlights'}
                  </p>
                  <button
                    type="button"
                    onClick={() => handleSelectTab('long')}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:text-[var(--text-primary)] cursor-pointer transition-colors"
                  >
                    <span>{locale === 'fr' ? 'Voir tous les formats Long' : 'Explore Long'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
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
              {locale === 'fr'
                ? 'Toutes les réalisations grand format 16:9 : documentaires, journaux télévisés LionsGeek et présentations cinématiques.'
                : 'Dedicated 16:9 widescreen showcase: documentary editing, LionsGeek broadcast news segments, and commercial UI films.'}
            </p>
            {renderWidescreenGrid(allLongProjects)}
          </div>
        ) : activeTab === 'shorts' ? (
          /* ============================================== */
          /* TAB 4: SHORTS (9:16 STANDALONE CUTS ONLY)      */
          /* ============================================== */
          <div className="pt-2">
            <p className="text-xs text-[var(--text-muted)] mb-8">
              {locale === 'fr'
                ? 'Vidéos verticales 9:16 autonomes (hors séries clients récurrentes).'
                : 'Standalone one-off 9:16 vertical cuts crafted outside multi-video client series.'}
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
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>{locale === 'fr' ? 'Toutes les séries' : 'All Series'}</span>
                </button>
                <div>
                  <h3 className="font-display text-xl sm:text-2xl font-semibold text-[var(--text-primary)]">
                    {focusedFolderEntry.folder.name[locale] ||
                      focusedFolderEntry.folder.name.en}
                  </h3>
                  {(focusedFolderEntry.folder.description?.[locale] ||
                    focusedFolderEntry.folder.description?.en) && (
                    <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
                      {focusedFolderEntry.folder.description[locale] ||
                        focusedFolderEntry.folder.description.en}
                    </p>
                  )}
                </div>
              </div>

              <Link
                href={`/${locale}/folder/${focusedFolderEntry.folder.slug}`}
                className="min-h-[40px] px-4 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-border)] inline-flex items-center gap-1.5 transition-colors"
              >
                <span>{locale === 'fr' ? 'Page du dossier' : 'Open Folder Page'}</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {/* Folder Spotlight ("Best One") */}
            {(() => {
              const { bestOne, folder } = focusedFolderEntry;
              const bestTitle = bestOne.title[locale] || bestOne.title.en;
              const bestSummary =
                bestOne.shortDescription?.[locale] || bestOne.shortDescription?.en;
              const folderLabel = folder.name[locale] || folder.name.en;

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
                          {locale === 'fr' ? 'Rôle' : 'Role'}
                        </dt>
                        <dd className="text-[var(--text-primary)] font-medium truncate">
                          {bestOne.role[locale] || bestOne.role.en}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[var(--text-muted)] mb-0.5">Format</dt>
                        <dd className="text-[var(--text-primary)] font-medium">
                          {bestOne.aspectRatio || '9:16'}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[var(--text-muted)] mb-0.5">
                          {locale === 'fr' ? 'Année' : 'Year'}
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
                        <span>{locale === 'fr' ? 'Lire la vidéo' : 'Watch Film'}</span>
                      </button>

                      <Link
                        href={`/${locale}/work/${bestOne.slug}`}
                        className="min-h-[44px] px-4 py-2.5 rounded-full border border-[var(--border-strong)] text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-border)] inline-flex items-center gap-1.5 transition-colors"
                      >
                        <span>{t.viewProject}</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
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
                  {locale === 'fr'
                    ? `Autres vidéos de la série (${focusedFolderEntry.remaining.length})`
                    : `Remaining cuts in this series (${focusedFolderEntry.remaining.length})`}
                </h4>
                {renderVerticalGrid(
                  focusedFolderEntry.remaining,
                  focusedFolderEntry.folder.name[locale] ||
                    focusedFolderEntry.folder.name.en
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
              const folderName = folder.name[locale] || folder.name.en;
              const folderDesc = folder.description?.[locale] || folder.description?.en;
              const bestTitle = bestOne.title[locale] || bestOne.title.en;

              return (
                <article
                  key={folder.id}
                  onMouseEnter={() => setHoveredId(folder.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  className="group flex flex-col rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--border-hover)] hover:bg-[var(--bg-surface-elevated)] transition-all duration-300 p-3"
                >
                  {/* Best One Lead Preview */}
                  <button
                    type="button"
                    onClick={() => setActiveTheaterProject(bestOne)}
                    aria-label={`Play ${bestTitle}`}
                    className="relative block w-full aspect-[9/16] overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[#09090B] cursor-pointer text-left"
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

                  {/* Folder Identity & Series Action */}
                  <div className="pt-3.5 px-1 pb-1 flex flex-col flex-1 justify-between gap-3">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                          {String(idx + 1).padStart(2, '0')} · {count}{' '}
                          {locale === 'fr' ? (count > 1 ? 'vidéos' : 'vidéo') : count > 1 ? 'cuts' : 'cut'}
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
                          {locale === 'fr' ? `Ouvrir la série (${count})` : `Explore Series (${count})`}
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
          aria-label={activeTheaterProject.title[locale] || activeTheaterProject.title.en}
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
                  {activeTheaterProject.title[locale] || activeTheaterProject.title.en}
                </h3>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <Link
                  href={`/${locale}/work/${activeTheaterProject.slug}`}
                  onClick={() => setActiveTheaterProject(null)}
                  className="hidden sm:inline-flex items-center gap-1 min-h-[40px] px-3.5 rounded-full border border-white/15 bg-white/[0.04] backdrop-blur-md text-xs text-[#F4F4F5] hover:bg-white/10 transition-colors"
                >
                  <span>{t.viewProject}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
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
              title={activeTheaterProject.title[locale] || activeTheaterProject.title.en}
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
