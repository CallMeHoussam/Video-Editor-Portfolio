'use client';

import React from 'react';
import {
  Locale,
  SiteSettings,
  WorkExperience,
  Education,
  SkillGroup,
  LanguageItem,
} from '@/types/portfolio';
import { translations } from '@/lib/translations';
import { getLocalizedList, getLocalizedText, pickByLocale } from '@/lib/translations-helpers';
import { Reveal } from './Reveal';
import { ArrowUpRight } from 'lucide-react';

interface AboutSectionProps {
  locale: Locale;
  settings: SiteSettings;
  experiences: WorkExperience[];
  education: Education[];
  skills: SkillGroup[];
  languages: LanguageItem[];
}

export function AboutSection({
  locale,
  settings,
  experiences,
  education,
  skills,
  languages,
}: AboutSectionProps) {
  const t = translations[locale].about;
  const cvHref =
    locale === 'fr'
      ? settings.cvFiles?.fr || '/files/cv/Houssam_CV_FRA.pdf'
      : settings.cvFiles?.en || '/files/cv/Houssam_CV_ENG.pdf';
  const cvFileName = locale === 'fr' ? 'Houssam_CV_FR.pdf' : 'Houssam_CV_ENG.pdf';

  return (
    <section id="about" className="section-rule py-16 sm:py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        {/* Compact Positioning Intro */}
        <Reveal>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center pb-14 border-b border-[var(--border-subtle)]">
            <div className="lg:col-span-4">
              <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] max-w-xs sm:max-w-sm">
                <img
                  src="/images/houssam-elmsafer.jpg"
                  alt={`${settings.editorName} — Evoless`}
                  className="w-full h-auto object-cover grayscale contrast-[1.06] hover:grayscale-0 transition-all duration-700"
                  loading="lazy"
                  decoding="async"
                />
                <div className="px-4 py-3 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs bg-[var(--bg-surface)]">
                  <span className="font-medium text-[var(--text-primary)]">
                    {locale === 'ar' ? 'حسام المسافر' : settings.editorName}
                  </span>
                  <span className="font-mono text-[11px] text-[var(--text-muted)]">
                    {locale === 'ar' ? 'الدار البيضاء' : settings.location}
                  </span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-8">
              <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-[var(--text-muted)] mb-2">
                {t.sectionTitle}
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-[-0.025em] text-[var(--text-primary)] mb-2">
                {locale === 'ar' ? 'حسام المسافر' : settings.editorName}
              </h2>
              <p className="text-sm font-medium text-[var(--accent)] mb-5">
                {getLocalizedText(settings.editorTitle, locale)}
              </p>

              <p className="text-base sm:text-[17px] text-[var(--text-secondary)] leading-relaxed max-w-2xl mb-7">
                {getLocalizedText(settings.bioSummary, locale)}
              </p>

              <div className="flex flex-wrap items-center gap-3.5 text-xs font-medium">
                <a
                  href={cvHref}
                  download={cvFileName}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[var(--cta-bg)] text-[var(--cta-text)] hover:bg-[var(--cta-hover-bg)] font-semibold transition-colors"
                >
                  <span>{locale === 'fr' ? t.downloadCvFr : t.downloadCvEn}</span>
                  <ArrowUpRight className="w-3.5 h-3.5 rtl:-scale-x-100" />
                </a>

                {settings.linkedInUrl && (
                  <a
                    href={settings.linkedInUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent-border)] transition-colors"
                  >
                    <span>LinkedIn</span>
                    <ArrowUpRight className="w-3.5 h-3.5 rtl:-scale-x-100" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </Reveal>

        {/* Single Unified Track Record Grid */}
        {settings.sectionsVisibility?.experience !== false && (
          <Reveal>
            <div
              id="experience"
              className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 pt-14"
            >
              {/* Experience Timeline */}
              <div className="lg:col-span-7">
                <h3 className="font-display text-xl sm:text-2xl font-semibold text-[var(--text-primary)] mb-6">
                  {t.experienceTitle}
                </h3>

                <div className="flex flex-col gap-4">
                  {experiences.map((exp) => (
                    <article
                      key={exp.id}
                      className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 mb-1">
                        <h4 className="font-display text-base sm:text-lg font-semibold text-[var(--text-primary)]">
                          {getLocalizedText(exp.title, locale)}
                        </h4>
                        <span dir="ltr" className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums shrink-0 text-start">
                          {exp.period}
                        </span>
                      </div>

                      <p className="text-xs text-[var(--accent)] font-medium mb-3">
                        {exp.company} · {exp.location}
                      </p>

                      <ul className="space-y-1.5 text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                        {getLocalizedList(exp.responsibilities, locale).map((resp, rIdx) => (
                          <li key={rIdx} className="flex items-start gap-2">
                            <span className="text-[var(--text-dim)]">—</span>
                            <span>{resp}</span>
                          </li>
                        ))}
                      </ul>

                      {getLocalizedText(exp.verifiedAchievement, locale) && (
                        <p className="mt-3 pt-3 border-t border-[var(--border-subtle)] text-xs text-[var(--text-primary)] font-medium">
                          {getLocalizedText(exp.verifiedAchievement, locale)}
                        </p>
                      )}
                    </article>
                  ))}
                </div>
              </div>

              {/* Right Unified Column */}
              <div className="lg:col-span-5 flex flex-col gap-8">
                {education.length > 0 && (
                  <div>
                    <h3 className="font-display text-xl sm:text-2xl font-semibold text-[var(--text-primary)] mb-6">
                      {t.educationTitle}
                    </h3>
                    <div className="flex flex-col gap-3">
                      {education.map((edu) => (
                        <div
                          key={edu.id}
                          className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 sm:p-5"
                        >
                          <span dir="ltr" className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums block mb-1 text-start">
                            {edu.period}
                          </span>
                          <h4 className="font-display text-sm sm:text-base font-medium text-[var(--text-primary)] mb-1">
                            {getLocalizedText(edu.program, locale)}
                          </h4>
                          <p className="text-xs text-[var(--text-secondary)] mb-1.5">
                            {edu.institution}
                          </p>
                          {getLocalizedList(edu.focusAreas, locale).length > 0 && (
                            <p className="text-[11px] text-[var(--text-muted)]">
                              {getLocalizedList(edu.focusAreas, locale).join(' · ')}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {skills.length > 0 && (
                  <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5">
                    <h3 className="font-display text-base font-semibold text-[var(--text-primary)] mb-4">
                      {t.skillsTitle}
                    </h3>
                    <div className="flex flex-col gap-4">
                      {skills.map((group) => (
                        <div key={group.id}>
                          <h4 className="text-[11px] font-mono uppercase tracking-[0.12em] text-[var(--text-muted)] mb-2">
                            {getLocalizedText(group.title, locale)}
                          </h4>
                          <div className="flex flex-wrap gap-1.5">
                            {group.skills.map((skill, sIdx) => (
                              <span
                                key={sIdx}
                                dir="ltr"
                                className="px-2.5 py-1 rounded-md text-xs bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-[var(--text-secondary)]"
                              >
                                {skill}
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {languages.length > 0 && (
                  <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5">
                    <h3 className="font-display text-base font-semibold text-[var(--text-primary)] mb-3">
                      {t.languagesTitle}
                    </h3>
                    <div className="divide-y divide-[var(--border-subtle)]">
                      {languages.map((langItem) => (
                        <div key={langItem.id} className="py-2.5 flex items-center justify-between text-xs sm:text-sm">
                          <span className="font-medium text-[var(--text-primary)]">
                            {getLocalizedText(langItem.name, locale)}
                          </span>
                          <span className="text-xs text-[var(--text-muted)]">
                            {getLocalizedText(langItem.level, locale)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="text-xs text-[var(--text-muted)]">
                  {pickByLocale(locale, {
                    en: 'Full verified references and raw timeline reels available upon request.',
                    fr: 'Références et rushs bruts disponibles sur simple demande.',
                    ar: 'يمكن تزويدكم بنماذج مقارنة قبل/بعد ومشاريع مشابهة لمجالكم عند الطلب.',
                  })}
                </div>
              </div>
            </div>
          </Reveal>
        )}
      </div>
    </section>
  );
}
