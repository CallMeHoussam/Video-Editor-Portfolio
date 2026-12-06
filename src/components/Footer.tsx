'use client';

import React from 'react';
import Link from 'next/link';
import { Locale, SiteSettings } from '@/types/portfolio';
import { translations } from '@/lib/translations';
import { LinkedInIcon, InstagramIcon, XIcon, YouTubeIcon } from './SocialIcons';
import { ArrowUp } from 'lucide-react';

interface FooterProps {
  locale: Locale;
  settings: SiteSettings;
}

export function Footer({ locale, settings }: FooterProps) {
  const t = translations[locale].footer;
  const tNav = translations[locale].nav;

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cvHref =
    locale === 'fr'
      ? settings.cvFiles?.fr || '/files/cv/Houssam_CV_FRA.pdf'
      : settings.cvFiles?.en || '/files/cv/Houssam_CV_ENG.pdf';
  const cvFileName = locale === 'fr' ? 'Houssam_CV_FR.pdf' : 'Houssam_CV_ENG.pdf';

  return (
    <footer className="bg-[var(--bg-primary)] border-t border-[var(--border-subtle)] py-10 sm:py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-8 pb-8 border-b border-[var(--border-subtle)]">
          {/* Brand Identity */}
          <div>
            <Link
              href={`/${locale}`}
              className="inline-flex items-center gap-2 font-display text-lg font-semibold tracking-[-0.025em] text-[var(--text-primary)] mb-1.5"
            >
              <span>Evoless</span>
              <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-[var(--text-muted)]">
                Studio
              </span>
            </Link>
            <p className="text-xs text-[var(--text-secondary)] max-w-xs">
              {t.brandTagline}
            </p>
          </div>

          {/* Streamlined Navigation Links */}
          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[var(--text-secondary)]"
          >
            <Link href={`/${locale}#work`} className="hover:text-[var(--text-primary)] transition-colors py-1">
              {tNav.work}
            </Link>
            <Link href={`/${locale}#services`} className="hover:text-[var(--text-primary)] transition-colors py-1">
              {tNav.services}
            </Link>
            <Link href={`/${locale}#about`} className="hover:text-[var(--text-primary)] transition-colors py-1">
              {tNav.about}
            </Link>
            <a
              href={cvHref}
              download={cvFileName}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[var(--text-primary)] transition-colors py-1"
            >
              {tNav.downloadCv}
            </a>
          </nav>

          {/* Compact Social Bar */}
          <div className="flex items-center gap-2 text-[var(--text-muted)]">
            {settings.linkedInUrl && (
              <a
                href={settings.linkedInUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="LinkedIn"
                className="w-10 h-10 flex items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:text-[var(--text-primary)] hover:border-[var(--border-hover)] transition-colors"
              >
                <LinkedInIcon className="w-3.5 h-3.5" />
              </a>
            )}
            {settings.instagramUrl && (
              <a
                href={settings.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="w-10 h-10 flex items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:text-[var(--text-primary)] hover:border-[var(--border-hover)] transition-colors"
              >
                <InstagramIcon className="w-3.5 h-3.5" />
              </a>
            )}
            {settings.xUrl && (
              <a
                href={settings.xUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="X"
                className="w-10 h-10 flex items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:text-[var(--text-primary)] hover:border-[var(--border-hover)] transition-colors"
              >
                <XIcon className="w-3.5 h-3.5" />
              </a>
            )}
            {settings.youtubeUrl && (
              <a
                href={settings.youtubeUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="YouTube"
                className="w-10 h-10 flex items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:text-[var(--text-primary)] hover:border-[var(--border-hover)] transition-colors"
              >
                <YouTubeIcon className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </div>

        {/* Bottom Copyright & Discreet Studio Access */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[var(--text-muted)]">
          <Link
            id="copyright-admin-link"
            href="/studio"
            className="text-inherit hover:text-[var(--text-secondary)] transition-colors cursor-pointer select-none py-1"
          >
            © {new Date().getFullYear()} Evoless · {locale === 'ar' ? 'حسام المسافر' : 'Houssam Elmsafer'}. {t.rights}
          </Link>

          <button
            type="button"
            onClick={scrollToTop}
            className="min-h-[40px] px-3.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] inline-flex items-center gap-1.5 hover:text-[var(--text-primary)] hover:border-[var(--border-hover)] transition-colors cursor-pointer"
          >
            <span>{t.backToTop}</span>
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </footer>
  );
}
