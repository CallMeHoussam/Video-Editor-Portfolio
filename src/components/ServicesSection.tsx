'use client';

import React from 'react';
import { Locale, Service } from '@/types/portfolio';
import { translations } from '@/lib/translations';
import { getLocalizedList, getLocalizedText, pickByLocale } from '@/lib/translations-helpers';
import { Reveal } from './Reveal';
import { ArrowUpRight, Check } from 'lucide-react';

interface ServicesSectionProps {
  locale: Locale;
  services: Service[];
  onSelectService?: (serviceTitle: string) => void;
}

export function ServicesSection({ locale, services, onSelectService }: ServicesSectionProps) {
  const t = translations[locale].services;

  const handleInquireService = (title: string) => {
    if (onSelectService) {
      onSelectService(title);
    }
    const contactElem = document.getElementById('contact');
    if (contactElem) {
      contactElem.scrollIntoView({ behavior: 'smooth' });
    }
  };

  if (services.length === 0) return null;

  const visibleServices = services.slice(0, 4);

  return (
    <section id="services" className="section-rule py-16 sm:py-24 bg-[var(--bg-secondary)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        <Reveal>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10 sm:mb-12">
            <div>
              <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-[var(--text-muted)] mb-2">
                {pickByLocale(locale, {
                  en: 'Capabilities',
                  fr: 'Prestations',
                  ar: 'القدرات الإنتاجية',
                })}
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-[-0.025em] text-[var(--text-primary)]">
                {t.sectionTitle}
              </h2>
            </div>
            <p className="text-sm sm:text-base text-[var(--text-secondary)] max-w-md">
              {t.sectionSubtitle}
            </p>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
          {visibleServices.map((service, idx) => {
            const num = String(service.order || idx + 1).padStart(2, '0');
            const title = getLocalizedText(service.title, locale);
            const tagline = getLocalizedText(service.tagline, locale);
            const description = getLocalizedText(service.description, locale);
            const highlight = getLocalizedText(service.highlight, locale);
            const deliverables = getLocalizedList(service.deliverables, locale).slice(0, 4);

            return (
              <Reveal key={service.id} delayMs={Math.min(idx * 60, 180)}>
                <article className="h-full rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--border-hover)] hover:bg-[var(--bg-surface-elevated)] transition-all duration-300 p-6 sm:p-7 flex flex-col justify-between gap-6">
                  <div>
                    <div className="flex items-center justify-between gap-3 mb-4">
                      <span className="font-mono text-xs tabular-nums text-[var(--text-muted)]">
                        {num}
                      </span>
                      {highlight && (
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono tracking-wide border border-[var(--accent-border)] bg-[var(--accent-badge-bg)] backdrop-blur-md text-[var(--accent)] truncate max-w-[260px]">
                          {highlight}
                        </span>
                      )}
                    </div>

                    <h3 className="font-display text-xl sm:text-2xl font-semibold tracking-[-0.015em] text-[var(--text-primary)] mb-2">
                      {title}
                    </h3>

                    {tagline && (
                      <p className="text-sm font-medium text-[var(--text-primary)]/90 mb-2">
                        {tagline}
                      </p>
                    )}

                    {description && (
                      <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed mb-5">
                        {description}
                      </p>
                    )}

                    {deliverables.length > 0 && (
                      <ul className="space-y-2 pt-4 border-t border-[var(--border-subtle)]">
                        {deliverables.map((del, dIdx) => (
                          <li
                            key={dIdx}
                            className="flex items-start gap-2.5 text-xs sm:text-sm text-[var(--text-secondary)]"
                          >
                            <Check className="w-3.5 h-3.5 text-[var(--accent)] shrink-0 mt-0.5" />
                            <span>{del}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="pt-4 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3">
                    {service.tools && service.tools.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {service.tools.slice(0, 3).map((tool) => (
                          <span
                            key={tool}
                            dir="ltr"
                            className="px-2 py-0.5 rounded text-[11px] font-mono bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-[var(--text-muted)]"
                          >
                            {tool}
                          </span>
                        ))}
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => handleInquireService(title)}
                      className="min-h-[40px] px-4 rounded-full border border-[var(--border-strong)] bg-[var(--bg-primary)] hover:border-[var(--accent-border)] text-xs font-medium text-[var(--text-primary)] hover:text-[var(--accent)] inline-flex items-center gap-1.5 transition-colors cursor-pointer ms-auto"
                    >
                      <span>{t.bookService}</span>
                      <ArrowUpRight className="w-3.5 h-3.5 rtl:-scale-x-100" />
                    </button>
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
