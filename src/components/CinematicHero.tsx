'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Locale, Project, SiteSettings } from '@/types/portfolio';
import { translations } from '@/lib/translations';
import { getLocalizedText, pickByLocale } from '@/lib/translations-helpers';
import { VideoPlayer } from './VideoPlayer';
import { VideoThumbnail } from './VideoThumbnail';
import { Play, X, ArrowUpRight, ArrowDown } from 'lucide-react';

interface CinematicHeroProps {
  locale: Locale;
  settings: SiteSettings;
  featuredProjects?: Project[];
}

export function CinematicHero({ locale, settings, featuredProjects = [] }: CinematicHeroProps) {
  const t = translations[locale].hero;
  const [activeIndex, setActiveIndex] = useState(0);
  const [activeLightboxProject, setActiveLightboxProject] = useState<Project | null>(null);
  const [showreelOpen, setShowreelOpen] = useState(false);

  const hasCustomShowreel = Boolean(
    settings.showreel?.enabled &&
      settings.showreel?.videoUrl &&
      settings.showreel?.provider !== 'placeholder'
  );

  // Select 3 crisp flagship studio cuts for the Hero switcher,
  // ensuring the default #1 Hero flagship NEVER duplicates slot #1 (`drive-tucoso-7`) of Selected Work below.
  const HERO_PRIORITY_IDS = ['project-1', 'drive-mama-podcast', 'drive-zyad-1', 'drive-laalaj-1'];
  const nonLeadingFirstWork = featuredProjects.filter((p) => p.id !== 'drive-tucoso-7');
  const featuredList = nonLeadingFirstWork.filter((p) => p.featured);
  const prioritizedHero = HERO_PRIORITY_IDS.map((id) =>
    featuredList.find((p) => p.id === id)
  ).filter(Boolean) as Project[];

  const pool =
    prioritizedHero.length >= 3
      ? prioritizedHero
      : [
          ...prioritizedHero,
          ...featuredList.filter((p) => !prioritizedHero.some((h) => h.id === p.id)),
          ...nonLeadingFirstWork.filter((p) => !p.featured),
        ];

  const showcaseProjects: Project[] = [];
  const usedIds = new Set<string>();
  const usedCats = new Set<string>();

  for (const p of pool) {
    const primaryCat = p.categories?.[0] || 'other';
    if (!usedIds.has(p.id) && !usedCats.has(primaryCat)) {
      showcaseProjects.push(p);
      usedIds.add(p.id);
      usedCats.add(primaryCat);
    }
    if (showcaseProjects.length >= 3) break;
  }
  for (const p of pool) {
    if (showcaseProjects.length >= 3) break;
    if (!usedIds.has(p.id)) {
      showcaseProjects.push(p);
      usedIds.add(p.id);
    }
  }

  const activeProject = showcaseProjects[activeIndex] || showcaseProjects[0] || null;
  const headline = getLocalizedText(settings.heroHeadline, locale, t.headline);
  const subheadline = getLocalizedText(settings.heroSubheadline, locale, t.subheadline);
  const availabilityText = getLocalizedText(settings.availableBadge, locale, t.availableBadge);

  useEffect(() => {
    const isModalOpen = Boolean(activeLightboxProject || showreelOpen);
    if (!isModalOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveLightboxProject(null);
        setShowreelOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activeLightboxProject, showreelOpen]);

  return (
    <section
      id="top"
      className="relative pt-28 pb-16 sm:pt-36 sm:pb-24 lg:pt-40 lg:pb-28 overflow-x-clip"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Value Proposition & CRO Anchors */}
          <div className="lg:col-span-5 flex flex-col items-start">
            {/* Restrained Glass Availability Pill */}
            <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/80 backdrop-blur-md text-[11px] font-medium tracking-[0.04em] text-[var(--text-secondary)] mb-6">
              <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" aria-hidden="true" />
              <span className="text-[var(--text-primary)]">{availabilityText}</span>
              <span className="text-[var(--border-strong)]">·</span>
              <span>
                {locale === 'ar' ? t.locationBadge : settings.location}
              </span>
            </div>

            <h1 className="font-display text-[2.2rem] sm:text-5xl lg:text-[3.15rem] font-semibold tracking-[-0.03em] leading-[1.12] text-[var(--text-primary)] mb-5">
              {headline}
            </h1>

            <p className="text-base sm:text-[17px] text-[var(--text-secondary)] leading-relaxed max-w-md mb-8">
              {subheadline}
            </p>

            {/* Primary & Secondary CTAs (44px+ touch targets) */}
            <div className="flex flex-wrap items-center gap-3.5 w-full sm:w-auto">
              <Link
                href={`/${locale}#work`}
                className="min-h-[48px] px-6 py-3 rounded-full bg-[var(--cta-bg)] text-[var(--cta-text)] hover:bg-[var(--cta-hover-bg)] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors flex-1 sm:flex-initial"
              >
                <span>{t.exploreWork}</span>
                <ArrowDown className="w-4 h-4" />
              </Link>

              {hasCustomShowreel ? (
                <button
                  type="button"
                  onClick={() => setShowreelOpen(true)}
                  className="min-h-[48px] px-5 py-3 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)]/70 backdrop-blur-md text-sm font-medium text-[var(--text-primary)] hover:border-[var(--accent-border)] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer flex-1 sm:flex-initial"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>{t.watchShowreel}</span>
                </button>
              ) : activeProject ? (
                <button
                  type="button"
                  onClick={() => setActiveLightboxProject(activeProject)}
                  className="min-h-[48px] px-5 py-3 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)]/70 backdrop-blur-md text-sm font-medium text-[var(--text-primary)] hover:border-[var(--accent-border)] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer flex-1 sm:flex-initial"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>
                    {pickByLocale(locale, {
                      en: 'Play Flagship Cut',
                      fr: 'Lancer un aperçu',
                      ar: 'تشغيل العرض الرئيسي',
                    })}
                  </span>
                </button>
              ) : (
                <Link
                  href={`/${locale}#contact`}
                  className="min-h-[48px] px-5 py-3 rounded-full border border-[var(--border-strong)] text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <span>{t.talkCta}</span>
                  <ArrowUpRight className="w-4 h-4 rtl:-scale-x-100" />
                </Link>
              )}
            </div>

            {/* Quiet Track Record Anchor Row */}
            <div className="mt-9 pt-6 border-t border-[var(--border-subtle)] grid grid-cols-3 gap-5 w-full max-w-md text-xs">
              <div>
                <span className="block font-display text-lg sm:text-xl font-semibold text-[var(--text-primary)] tabular-nums">
                  100k+
                </span>
                <span className="text-[11px] text-[var(--text-muted)]">
                  {pickByLocale(locale, {
                    en: 'Organic Launch Views',
                    fr: 'Vues organiques',
                    ar: 'مشاهدة عضوية موثقة',
                  })}
                </span>
              </div>
              <div>
                <span className="block font-display text-lg sm:text-xl font-semibold text-[var(--text-primary)] tabular-nums">
                  5
                </span>
                <span className="text-[11px] text-[var(--text-muted)]">
                  {pickByLocale(locale, {
                    en: 'Core Pillars',
                    fr: 'Formats maîtrisés',
                    ar: 'تخصصات إنتاجية',
                  })}
                </span>
              </div>
              <div>
                <span className="block font-display text-lg sm:text-xl font-semibold text-[var(--text-primary)] tabular-nums">
                  24h
                </span>
                <span className="text-[11px] text-[var(--text-muted)]">
                  {pickByLocale(locale, {
                    en: 'Fast Turnaround',
                    fr: 'Réponse & devis',
                    ar: 'استجابة وتسليم سريع',
                  })}
                </span>
              </div>
            </div>
          </div>

          {/* Right Instant Playable Flagship Preview Card */}
          <div className="lg:col-span-7">
            {activeProject ? (
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-stretch bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-4 sm:p-5">
                {/* Instant Playable Frame honoring true project aspect ratio + Priority Loading */}
                <div className="sm:col-span-7 flex items-center justify-center bg-[#09090B] rounded-lg overflow-hidden border border-[var(--border-subtle)] p-2">
                  <button
                    type="button"
                    onClick={() => setActiveLightboxProject(activeProject)}
                    aria-label={`Play ${getLocalizedText(activeProject.title, locale)}`}
                    className={`group relative block w-full overflow-hidden rounded-md cursor-pointer ${
                      activeProject.aspectRatio === '9:16'
                        ? 'aspect-[9/16] max-h-[410px] max-w-[231px] mx-auto'
                        : activeProject.aspectRatio === '4:5'
                          ? 'aspect-[4/5] max-h-[400px] max-w-[320px] mx-auto'
                          : 'aspect-video'
                    }`}
                  >
                    <VideoThumbnail
                      thumbnailUrl={activeProject.thumbnail}
                      previewVideo={activeProject.previewVideo}
                      title={getLocalizedText(activeProject.title, locale)}
                      aspectRatio={activeProject.aspectRatio}
                      priority
                    />
                  </button>
                </div>

                {/* Flagship Cut Switcher */}
                <div className="sm:col-span-5 flex flex-col justify-between gap-4 py-1">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-[var(--text-muted)]">
                        {t.showreelBadge}
                      </p>
                      <span className="text-[10px] font-mono uppercase tracking-[0.1em] px-2 py-0.5 rounded-full border border-[var(--accent-border)] bg-[var(--accent-badge-bg)] text-[var(--accent)]">
                        Best One
                      </span>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      {showcaseProjects.map((project, idx) => {
                        const isSelected = idx === activeIndex;
                        const projTitle = getLocalizedText(project.title, locale);
                        return (
                          <button
                            key={project.id}
                            type="button"
                            onClick={() => setActiveIndex(idx)}
                            className={`w-full min-h-[56px] text-start p-3 rounded-lg border transition-all flex items-start justify-between gap-2.5 cursor-pointer ${
                              isSelected
                                ? 'border-[var(--accent-border)] bg-[var(--bg-surface-elevated)] text-[var(--text-primary)]'
                                : 'border-transparent hover:border-[var(--border-subtle)] hover:bg-[var(--bg-surface-elevated)]/50 text-[var(--text-secondary)]'
                            }`}
                          >
                            <div className="min-w-0">
                              <span className="block text-[11px] font-mono tabular-nums text-[var(--text-muted)] mb-0.5">
                                0{idx + 1} · {project.aspectRatio}
                              </span>
                              <span className="block text-sm font-medium leading-snug line-clamp-2">
                                {projTitle}
                              </span>
                            </div>
                            <span
                              className={`text-[10px] font-mono uppercase px-1.5 py-0.5 rounded shrink-0 mt-0.5 ${
                                isSelected
                                  ? 'bg-[var(--cta-bg)] text-[var(--cta-text)] font-semibold'
                                  : 'text-[var(--text-muted)]'
                              }`}
                            >
                              {isSelected
                                ? pickByLocale(locale, { en: 'Live', fr: 'Actif', ar: 'نشط' })
                                : pickByLocale(locale, { en: 'Select', fr: 'Choisir', ar: 'اختر' })}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-[var(--border-subtle)]">
                    <span className="text-xs text-[var(--text-muted)] truncate">
                      {activeProject.client}
                    </span>
                    <div className="flex items-center gap-3 shrink-0">
                      <button
                        type="button"
                        onClick={() => setActiveLightboxProject(activeProject)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)] hover:text-[var(--text-primary)] cursor-pointer transition-colors"
                      >
                        <Play className="w-3 h-3 fill-current" />
                        <span>
                          {pickByLocale(locale, { en: 'Play', fr: 'Lire', ar: 'تشغيل' })}
                        </span>
                      </button>
                      <Link
                        href={`/${locale}/work/${activeProject.slug}`}
                        className="inline-flex items-center gap-0.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
                      >
                        <span>
                          {pickByLocale(locale, { en: 'Details', fr: 'Fiche', ar: 'التفاصيل' })}
                        </span>
                        <ArrowUpRight className="w-3.5 h-3.5 rtl:-scale-x-100" />
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
                <VideoPlayer
                  provider={settings.showreel?.provider || 'placeholder'}
                  url={settings.showreel?.videoUrl || ''}
                  poster={settings.showreel?.poster}
                  bunnyLibraryId={settings.showreel?.bunnyLibraryId}
                  bunnyVideoId={settings.showreel?.bunnyVideoId}
                  aspectRatio="16:9"
                  title={getLocalizedText(settings.showreel?.title, locale, t.showreelTitle)}
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Inline Cinema Lightbox Modal */}
      {(activeLightboxProject || (showreelOpen && hasCustomShowreel)) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#09090B]/92 backdrop-blur-md animate-fade-in"
          role="dialog"
          aria-modal="true"
          aria-label={
            activeLightboxProject
              ? getLocalizedText(activeLightboxProject.title, locale)
              : t.showreelTitle
          }
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setActiveLightboxProject(null);
              setShowreelOpen(false);
            }
          }}
        >
          <div className="w-full max-w-4xl flex flex-col gap-3 max-h-[94dvh]">
            <div className="flex items-center justify-between gap-4 text-[#F4F4F5]">
              <div className="min-w-0">
                <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#A1A1AA]">
                  {activeLightboxProject
                    ? `${activeLightboxProject.client} · ${activeLightboxProject.aspectRatio}`
                    : settings.editorName}
                </p>
                <h3 className="font-display text-base sm:text-lg font-medium truncate">
                  {activeLightboxProject
                    ? getLocalizedText(activeLightboxProject.title, locale)
                    : getLocalizedText(settings.showreel?.title, locale, t.showreelTitle)}
                </h3>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                {activeLightboxProject && (
                  <Link
                    href={`/${locale}/work/${activeLightboxProject.slug}`}
                    onClick={() => setActiveLightboxProject(null)}
                    className="hidden sm:inline-flex items-center gap-1 min-h-[40px] px-3.5 rounded-full border border-white/15 bg-white/[0.04] backdrop-blur-md text-xs text-[#F4F4F5] hover:bg-white/10 transition-colors"
                  >
                    <span>
                      {pickByLocale(locale, {
                        en: 'Case Study',
                        fr: 'Étude de cas',
                        ar: 'دراسة الحالة',
                      })}
                    </span>
                    <ArrowUpRight className="w-3.5 h-3.5 rtl:-scale-x-100" />
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setActiveLightboxProject(null);
                    setShowreelOpen(false);
                  }}
                  aria-label="Close player"
                  className="w-11 h-11 flex items-center justify-center rounded-full border border-white/15 bg-white/[0.04] backdrop-blur-md hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {activeLightboxProject ? (
              <VideoPlayer
                provider={activeLightboxProject.videoProvider}
                url={activeLightboxProject.videoUrl}
                poster={activeLightboxProject.thumbnail}
                aspectRatio={activeLightboxProject.aspectRatio}
                title={getLocalizedText(activeLightboxProject.title, locale)}
                r2Key={activeLightboxProject.r2Key}
                bunnyLibraryId={activeLightboxProject.bunnyLibraryId}
                bunnyVideoId={activeLightboxProject.bunnyVideoId}
              />
            ) : (
              <VideoPlayer
                provider={settings.showreel.provider}
                url={settings.showreel.videoUrl}
                poster={settings.showreel.poster}
                bunnyLibraryId={settings.showreel.bunnyLibraryId}
                bunnyVideoId={settings.showreel.bunnyVideoId}
                aspectRatio="16:9"
                title={getLocalizedText(settings.showreel?.title, locale, t.showreelTitle)}
              />
            )}
          </div>
        </div>
      )}
    </section>
  );
}
