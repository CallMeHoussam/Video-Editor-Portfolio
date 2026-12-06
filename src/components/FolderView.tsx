'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Locale, Folder, Project } from '@/types/portfolio';
import { getLocalizedText, pickByLocale } from '@/lib/translations-helpers';
import { VideoPlayer } from './VideoPlayer';
import { ProjectCard } from './ProjectCard';
import { ArrowLeft, ArrowUpRight, Play } from 'lucide-react';

interface FolderViewProps {
  locale: Locale;
  folder: Folder;
  projects: Project[];
  bestOne: Project;
}

export function FolderView({
  locale,
  folder,
  projects,
  bestOne,
}: FolderViewProps) {
  const [activeVideo, setActiveVideo] = useState<Project>(bestOne);

  const folderName = getLocalizedText(folder.name, locale);
  const folderDesc = getLocalizedText(folder.description, locale);
  const remainingVideos = projects.filter((p) => p.id !== bestOne.id);
  const activeTitle = getLocalizedText(activeVideo.title, locale);
  const activeDesc = getLocalizedText(activeVideo.shortDescription, locale);

  return (
    <div className="pt-28 pb-20 sm:pt-36 sm:pb-28">
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        {/* Top Back Navigation */}
        <div className="mb-8">
          <Link
            href={`/${locale}#work`}
            className="inline-flex items-center gap-2 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors min-h-[40px]"
          >
            <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" />
            <span>
              {pickByLocale(locale, {
                en: 'Back to Selected Work',
                fr: 'Retour aux projets',
                ar: 'العودة إلى الأعمال المختارة',
              })}
            </span>
          </Link>
        </div>

        {/* Folder Editorial Header */}
        <header className="pb-10 border-b border-[var(--border-subtle)] mb-12 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-[var(--text-muted)] mb-2">
              {pickByLocale(locale, {
                en: 'Client Folder',
                fr: 'Dossier Client',
                ar: 'ملف العميل',
              })}
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-semibold tracking-[-0.025em] text-[var(--text-primary)]">
              {folderName}
            </h1>
            {folderDesc && (
              <p className="text-sm sm:text-base text-[var(--text-secondary)] mt-3 max-w-2xl">
                {folderDesc}
              </p>
            )}
          </div>

          <div className="text-xs text-[var(--text-muted)] tabular-nums shrink-0">
            {projects.length}{' '}
            {pickByLocale(locale, {
              en: projects.length > 1 ? 'published films' : 'published film',
              fr: projects.length > 1 ? 'vidéos publiées' : 'vidéo publiée',
              ar: projects.length > 1 ? 'أعمال منشورة' : 'عمل منشور',
            })}
          </div>
        </header>

        {/* Active Theater / Best One Stage */}
        <section className="mb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-5 sm:p-8">
            <div className="lg:col-span-7 flex justify-center bg-[#09090B] rounded-lg p-3 sm:p-5 border border-[var(--border-subtle)]">
              <VideoPlayer
                key={activeVideo.id}
                provider={activeVideo.videoProvider}
                url={activeVideo.videoUrl}
                poster={activeVideo.thumbnail}
                aspectRatio={activeVideo.aspectRatio}
                title={activeTitle}
                r2Key={activeVideo.r2Key}
                bunnyLibraryId={activeVideo.bunnyLibraryId}
                bunnyVideoId={activeVideo.bunnyVideoId}
              />
            </div>

            <div className="lg:col-span-5 flex flex-col justify-between">
              <div>
                {activeVideo.id === bestOne.id && (
                  <div className="mb-3">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-mono uppercase tracking-[0.12em] border border-[var(--accent-border)] bg-[var(--accent-badge-bg)] backdrop-blur-md text-[var(--accent)]">
                      Best One
                    </span>
                  </div>
                )}

                <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[var(--text-primary)] leading-snug mb-3">
                  {activeTitle}
                </h2>

                {activeDesc && (
                  <p className="text-sm text-[var(--text-secondary)] leading-relaxed mb-6">
                    {activeDesc}
                  </p>
                )}

                <dl className="divide-y divide-[var(--border-subtle)] border-t border-b border-[var(--border-subtle)] text-xs mb-6">
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-[var(--text-muted)]">
                      {pickByLocale(locale, { en: 'Client', fr: 'Client', ar: 'العميل' })}
                    </dt>
                    <dd className="text-[var(--text-primary)] font-medium text-end">
                      {activeVideo.client || folderName}
                    </dd>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-[var(--text-muted)]">
                      {pickByLocale(locale, { en: 'Role', fr: 'Rôle', ar: 'الدور' })}
                    </dt>
                    <dd className="text-[var(--text-primary)] font-medium text-end">
                      {getLocalizedText(activeVideo.role, locale)}
                    </dd>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-[var(--text-muted)]">
                      {pickByLocale(locale, { en: 'Format', fr: 'Format', ar: 'المقاس' })}
                    </dt>
                    <dd dir="ltr" className="text-[var(--text-primary)] font-medium text-end">
                      {activeVideo.format || activeVideo.aspectRatio}
                    </dd>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-[var(--text-muted)]">
                      {pickByLocale(locale, { en: 'Year', fr: 'Année', ar: 'السنة' })}
                    </dt>
                    <dd className="text-[var(--text-primary)] font-medium tabular-nums">
                      {activeVideo.year}
                    </dd>
                  </div>
                </dl>

                <div className="flex flex-wrap items-center gap-4">
                  {activeVideo.id !== bestOne.id && (
                    <button
                      type="button"
                      onClick={() => setActiveVideo(bestOne)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>
                        {pickByLocale(locale, {
                          en: 'Back to Best One',
                          fr: 'Revenir à Best One',
                          ar: 'العودة إلى العمل الأبرز',
                        })}
                      </span>
                    </button>
                  )}

                  <Link
                    href={`/${locale}/work/${activeVideo.slug}`}
                    className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[var(--border-strong)] text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent-border)] transition-colors"
                  >
                    <span>
                      {pickByLocale(locale, {
                        en: 'Open Full Case Study',
                        fr: 'Ouvrir la fiche complète',
                        ar: 'فتح دراسة الحالة الكاملة',
                      })}
                    </span>
                    <ArrowUpRight className="w-3.5 h-3.5 rtl:-scale-x-100" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Remaining Folder Videos Strictly Below Best One */}
        {remainingVideos.length > 0 && (
          <section className="pt-10 border-t border-[var(--border-subtle)]">
            <div className="flex items-baseline justify-between mb-8">
              <h3 className="font-display text-xl sm:text-2xl font-semibold text-[var(--text-primary)]">
                {pickByLocale(locale, {
                  en: 'More in this folder',
                  fr: 'Autres vidéos du dossier',
                  ar: 'أعمال أخرى في هذا المجلد',
                })}
              </h3>
              <span className="text-xs text-[var(--text-muted)] tabular-nums">
                {remainingVideos.length}
              </span>
            </div>

            <div
              className={
                remainingVideos.every((p) => p.aspectRatio === '16:9')
                  ? 'grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8'
                  : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6'
              }
            >
              {remainingVideos.map((proj) => (
                <div
                  key={proj.id}
                  className={
                    activeVideo.id === proj.id
                      ? 'ring-1 ring-[var(--accent)] rounded-xl p-1 -m-1 transition-all'
                      : ''
                  }
                >
                  <ProjectCard
                    project={proj}
                    locale={locale}
                    folderName={folderName}
                    onQuickWatch={(selected) => {
                      setActiveVideo(selected);
                      window.scrollTo({ top: 140, behavior: 'smooth' });
                    }}
                  />
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
