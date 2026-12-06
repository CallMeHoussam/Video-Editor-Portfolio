'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Locale, Project } from '@/types/portfolio';
import { getLocalizedText, pickByLocale } from '@/lib/translations-helpers';
import { VideoThumbnail } from './VideoThumbnail';
import { ArrowUpRight } from 'lucide-react';

interface ProjectCardProps {
  project: Project;
  locale: Locale;
  folderName?: string;
  showBestOneBadge?: boolean;
  onQuickWatch?: (project: Project) => void;
}

export function ProjectCard({
  project,
  locale,
  folderName,
  showBestOneBadge = false,
  onQuickWatch,
}: ProjectCardProps) {
  const [isHovered, setIsHovered] = useState(false);

  const aspectClass =
    {
      '9:16': 'aspect-[9/16]',
      '16:9': 'aspect-video',
      '1:1': 'aspect-square',
      '4:5': 'aspect-[4/5]',
    }[project.aspectRatio || '16:9'] || 'aspect-video';

  const title = getLocalizedText(project.title, locale);
  const role = getLocalizedText(project.role, locale);

  const handleFrameClick = (e: React.MouseEvent) => {
    if (onQuickWatch) {
      e.preventDefault();
      onQuickWatch(project);
    }
  };

  return (
    <article
      className="group flex flex-col rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--border-hover)] hover:bg-[var(--bg-surface-elevated)] transition-all duration-300 p-3"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Pure Video Thumbnail Container (lazy below the fold) */}
      <Link
        href={`/${locale}/work/${project.slug}`}
        onClick={handleFrameClick}
        className={`relative block w-full overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[#09090B] ${aspectClass}`}
      >
        <VideoThumbnail
          thumbnailUrl={project.thumbnail}
          previewVideo={project.previewVideo}
          title={title}
          folderName={folderName}
          aspectRatio={project.aspectRatio}
          isHovering={isHovered}
        />
      </Link>

      {/* Clean Elevated Metadata Block */}
      <div className="pt-3.5 px-1 pb-1 flex flex-col flex-1 justify-between gap-2.5">
        <div>
          {(showBestOneBadge || project.featured) && (
            <div className="mb-2">
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-[0.12em] border border-[var(--accent-border)] bg-[var(--accent-badge-bg)] backdrop-blur-md text-[var(--accent)]">
                Best One
              </span>
            </div>
          )}

          <Link
            href={`/${locale}/work/${project.slug}`}
            className="font-display text-[15px] sm:text-base font-medium leading-snug text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors line-clamp-2 block text-start"
          >
            {title}
          </Link>
        </div>

        <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-subtle)] text-xs text-[var(--text-muted)]">
          <span className="truncate">{project.client || role}</span>
          <Link
            href={`/${locale}/work/${project.slug}`}
            className="inline-flex items-center gap-0.5 font-mono text-[11px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] shrink-0 transition-colors"
            title={pickByLocale(locale, {
              en: 'Case Study',
              fr: 'Étude de cas',
              ar: 'دراسة الحالة',
            })}
          >
            <span dir="ltr">{project.aspectRatio || '16:9'}</span>
            <ArrowUpRight className="w-3 h-3 rtl:-scale-x-100" />
          </Link>
        </div>
      </div>
    </article>
  );
}
