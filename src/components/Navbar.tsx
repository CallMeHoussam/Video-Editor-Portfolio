'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Locale, SiteSettings } from '@/types/portfolio';
import { translations } from '@/lib/translations';
import { pickByLocale } from '@/lib/translations-helpers';
import { useTheme } from './ThemeProvider';
import { Moon, Sun, Menu, X, ArrowUpRight } from 'lucide-react';

interface NavbarProps {
  locale: Locale;
  settings?: SiteSettings;
}

export function Navbar({ locale, settings }: NavbarProps) {
  const t = translations[locale].nav;
  const { theme, toggleTheme } = useTheme();
  const pathname = usePathname();

  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Sync document lang & RTL/LTR direction dynamically on client-side navigation between locales
  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
  }, [locale]);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 24);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileMenuOpen]);

  const getOppositeLocaleHref = (targetLocale: Locale) => {
    if (!pathname) return `/${targetLocale}`;
    const segments = pathname.split('/').filter(Boolean);
    if (segments.length === 0) return `/${targetLocale}`;
    if (segments[0] === 'en' || segments[0] === 'fr' || segments[0] === 'ar') {
      segments[0] = targetLocale;
      return `/${segments.join('/')}`;
    }
    return `/${targetLocale}/${segments.join('/')}`;
  };

  const handleLogoClick = (e: React.MouseEvent) => {
    const isHome = pathname === `/${locale}` || pathname === `/${locale}/`;
    setMobileMenuOpen(false);
    if (isScrolled && isHome) {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const cvHref =
    locale === 'fr'
      ? settings?.cvFiles?.fr || '/files/cv/Houssam_CV_FRA.pdf'
      : settings?.cvFiles?.en || '/files/cv/Houssam_CV_ENG.pdf';
  const cvFileName = locale === 'fr' ? 'Houssam_CV_FR.pdf' : 'Houssam_CV_ENG.pdf';

  const navLinks = [
    { label: t.work, href: `/${locale}#work` },
    { label: t.services, href: `/${locale}#services` },
    { label: t.about, href: `/${locale}#about` },
    { label: t.contact, href: `/${locale}#contact` },
  ];

  const whatsappStarter =
    settings?.whatsappStarterMessage?.[locale] ||
    pickByLocale(locale, {
      en: "Hi Houssam, I'd like to discuss a video editing project.",
      fr: "Bonjour Houssam, j'aimerais échanger avec vous au sujet d'un projet de montage vidéo.",
      ar: 'مرحباً حسام، أود التحدث معك بخصوص مشروع مونتاج فيديو.',
    });

  const whatsappUrl = settings?.whatsappNumber
    ? `https://wa.me/${settings.whatsappNumber}?text=${encodeURIComponent(whatsappStarter)}`
    : `/${locale}#contact`;

  const localeOptions: { code: Locale; label: string; fullLabel: string }[] = [
    { code: 'en', label: 'EN', fullLabel: 'English' },
    { code: 'fr', label: 'FR', fullLabel: 'Français' },
    { code: 'ar', label: 'عربي', fullLabel: 'العربية' },
  ];

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
        isScrolled
          ? 'py-2.5 glass-nav'
          : 'py-4 sm:py-5 bg-gradient-to-b from-[var(--bg-primary)]/85 to-transparent'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-8 flex items-center justify-between gap-4">
        {/* Clean Editorial Wordmark */}
        <Link
          href={`/${locale}`}
          onClick={handleLogoClick}
          className="inline-flex items-center gap-2.5 min-h-[44px] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent)] rounded-md px-1 shrink-0"
          aria-label={isScrolled ? 'Return to top' : 'Evoless Homepage'}
        >
          <span className="font-display text-xl sm:text-[22px] font-semibold tracking-[-0.03em] text-[var(--text-primary)]">
            Evoless
          </span>
          <span className="hidden sm:inline-block text-[10px] font-mono uppercase tracking-[0.18em] px-2 py-0.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)]/70 backdrop-blur-md text-[var(--text-secondary)]">
            Studio
          </span>
        </Link>

        {/* Primary Desktop Navigation */}
        <nav
          aria-label="Primary Navigation"
          className="hidden md:flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-glass)] backdrop-blur-md px-2 py-1"
        >
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="px-4 py-2 rounded-full text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-elevated)] transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent)]"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Utility & Action Controls */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          {/* Language Pill: EN | FR | عربي */}
          <div className="hidden sm:flex items-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-glass)] backdrop-blur-md p-0.5 text-[11px] font-medium">
            {localeOptions.map((opt) => (
              <Link
                key={opt.code}
                href={getOppositeLocaleHref(opt.code)}
                className={`px-2.5 py-1.5 rounded-full transition-colors ${
                  locale === opt.code
                    ? 'bg-[var(--cta-bg)] text-[var(--cta-text)] font-semibold'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {opt.label}
              </Link>
            ))}
          </div>

          <a
            href={cvHref}
            download={cvFileName}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden lg:inline-flex items-center justify-center min-h-[38px] px-3.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-glass)] backdrop-blur-md text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-hover)] transition-colors"
          >
            {t.downloadCv}
          </a>

          <button
            id="theme-toggle-btn"
            type="button"
            onClick={toggleTheme}
            aria-label={t.themeToggle}
            className="w-11 h-11 sm:w-9 sm:h-9 flex items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-glass)] backdrop-blur-md text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-hover)] transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent)] cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <Link
            href={`/${locale}#contact`}
            className="hidden md:inline-flex items-center gap-1.5 min-h-[38px] px-4 rounded-full bg-[var(--cta-bg)] text-[var(--cta-text)] hover:bg-[var(--cta-hover-bg)] text-xs font-semibold transition-colors"
          >
            <span>
              {pickByLocale(locale, {
                en: "Let's Talk",
                fr: 'Discuter',
                ar: 'ابدأ الآن',
              })}
            </span>
            <ArrowUpRight className="w-3.5 h-3.5 rtl:-scale-x-100" />
          </Link>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? t.menuClose : t.menuOpen}
            aria-expanded={mobileMenuOpen}
            className="md:hidden w-11 h-11 flex items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-glass)] backdrop-blur-md text-[var(--text-primary)] cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Full-Width Responsive Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-x-0 top-[68px] bottom-0 bg-[var(--bg-primary)]/95 backdrop-blur-xl border-t border-[var(--border-subtle)] px-5 py-6 flex flex-col justify-between gap-6 animate-fade-in z-50 overflow-y-auto">
          <nav className="flex flex-col divide-y divide-[var(--border-subtle)]">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="min-h-[52px] flex items-center justify-between font-display text-xl font-medium text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors"
              >
                <span>{link.label}</span>
                <ArrowUpRight className="w-4 h-4 text-[var(--text-muted)] rtl:-scale-x-100" />
              </Link>
            ))}
          </nav>

          <div className="flex flex-col gap-4 pt-4 border-t border-[var(--border-subtle)]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1 text-xs">
                {localeOptions.map((opt) => (
                  <Link
                    key={opt.code}
                    href={getOppositeLocaleHref(opt.code)}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`min-h-[38px] px-3.5 flex items-center rounded-full ${
                      locale === opt.code
                        ? 'bg-[var(--cta-bg)] text-[var(--cta-text)] font-semibold'
                        : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {opt.fullLabel}
                  </Link>
                ))}
              </div>

              <a
                href={cvHref}
                download={cvFileName}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] px-4 inline-flex items-center rounded-full border border-[var(--border-strong)] text-xs font-medium text-[var(--text-primary)]"
              >
                {t.downloadCv}
              </a>
            </div>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[48px] w-full flex items-center justify-center gap-2 rounded-full bg-[var(--cta-bg)] text-[var(--cta-text)] text-sm font-semibold"
            >
              <span>
                {pickByLocale(locale, {
                  en: 'Chat on WhatsApp',
                  fr: 'Discuter sur WhatsApp',
                  ar: 'تواصل عبر واتساب',
                })}
              </span>
              <ArrowUpRight className="w-4 h-4 rtl:-scale-x-100" />
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
