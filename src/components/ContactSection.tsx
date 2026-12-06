'use client';

import React, { useState } from 'react';
import { Locale, SiteSettings } from '@/types/portfolio';
import { translations } from '@/lib/translations';
import { getLocalizedText, pickByLocale } from '@/lib/translations-helpers';
import { Reveal } from './Reveal';
import { ArrowUpRight, Check, Copy, Mail, MessageCircle } from 'lucide-react';

interface ContactSectionProps {
  locale: Locale;
  settings: SiteSettings;
}

export function ContactSection({ locale, settings }: ContactSectionProps) {
  const t = translations[locale].contact;
  const [copied, setCopied] = useState(false);

  const whatsappStarter =
    getLocalizedText(settings.whatsappStarterMessage, locale) ||
    pickByLocale(locale, {
      en: "Hi Houssam, I'd like to discuss a video editing project.",
      fr: "Bonjour Houssam, j'aimerais échanger avec vous au sujet d'un projet de montage vidéo.",
      ar: 'مرحباً حسام، أود التحدث معك بخصوص مشروع مونتاج فيديو.',
    });

  const whatsappUrl = `https://wa.me/${settings.whatsappNumber}?text=${encodeURIComponent(
    whatsappStarter
  )}`;

  const availabilityText = getLocalizedText(
    settings.availableBadge,
    locale,
    translations[locale].hero.availableBadge
  );

  const handleCopyEmail = () => {
    navigator.clipboard
      ?.writeText(settings.contactEmail)
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      })
      .catch(() => {});
  };

  return (
    <section id="contact" className="section-rule py-16 sm:py-24 bg-[var(--bg-secondary)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        <Reveal>
          <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-6 sm:p-10 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            {/* Left High-Converting Call To Action */}
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-[var(--accent-border)] bg-[var(--accent-badge-bg)] backdrop-blur-md text-[11px] font-medium text-[var(--accent)] mb-6">
                <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" aria-hidden="true" />
                <span>{availabilityText}</span>
              </div>

              <h2 className="font-display text-3xl sm:text-5xl font-semibold tracking-[-0.025em] leading-[1.12] text-[var(--text-primary)] mb-4">
                {t.sectionTitle}
              </h2>

              <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed max-w-xl mb-8">
                {pickByLocale(locale, {
                  en: 'Open for commercial spots, high-retention monthly retainers, and widescreen brand edits. Share your brief or footage link for a fast turnaround.',
                  fr: 'Disponible pour des campagnes publicitaires, séries courtes à haute rétention ou films grand format. Envoyez votre brief ou lien vers vos rushs pour une réponse sous 24h.',
                  ar: 'متاح للإعلانات التجارية، الباقات الشهرية لصناعة الريلز، وأفلام العلامات التجارية. شاركني رابط المواد الخام أو الموجز للحصول على رد خلال 24 ساعة.',
                })}
              </p>

              <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3.5">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[48px] px-6 py-3 rounded-full bg-[var(--cta-bg)] text-[var(--cta-text)] hover:bg-[var(--cta-hover-bg)] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>{t.optionABtn}</span>
                  <ArrowUpRight className="w-4 h-4 rtl:-scale-x-100" />
                </a>

                <a
                  href={`mailto:${settings.contactEmail}`}
                  className="min-h-[48px] px-6 py-3 rounded-full border border-[var(--border-strong)] bg-[var(--bg-primary)] text-[var(--text-primary)] hover:border-[var(--accent-border)] text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <Mail className="w-4 h-4 text-[var(--accent)]" />
                  <span>
                    {pickByLocale(locale, {
                      en: 'Send Email',
                      fr: 'Envoyer un Email',
                      ar: 'إرسال بريد إلكتروني',
                    })}
                  </span>
                  <ArrowUpRight className="w-4 h-4 rtl:-scale-x-100" />
                </a>

                <button
                  type="button"
                  onClick={handleCopyEmail}
                  aria-label="Copy email address"
                  className="min-h-[48px] px-4 py-3 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)]/60 text-xs font-mono text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>
                        {pickByLocale(locale, {
                          en: 'Copied',
                          fr: 'Copié',
                          ar: 'تم النسخ',
                        })}
                      </span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>
                        {pickByLocale(locale, {
                          en: 'Copy email',
                          fr: 'Copier email',
                          ar: 'نسخ البريد',
                        })}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Right Clean Direct Channels Ledger */}
            <div className="lg:col-span-5 divide-y divide-[var(--border-subtle)] border-t border-b border-[var(--border-subtle)]">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="py-4 flex items-center justify-between gap-4 group"
              >
                <div className="min-w-0">
                  <span className="block text-[11px] font-mono uppercase tracking-[0.12em] text-[var(--text-muted)] mb-0.5">
                    {pickByLocale(locale, {
                      en: 'WhatsApp',
                      fr: 'WhatsApp',
                      ar: 'واتساب المباشر',
                    })}
                  </span>
                  <span dir="ltr" className="inline-block text-sm sm:text-base font-medium text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors tabular-nums">
                    {settings.phone}
                  </span>
                </div>
                <ArrowUpRight className="w-4 h-4 text-[var(--text-muted)] group-hover:text-[var(--accent)] shrink-0 transition-colors rtl:-scale-x-100" />
              </a>

              <a
                href={`mailto:${settings.contactEmail}`}
                className="py-4 flex items-center justify-between gap-4 group"
              >
                <div className="min-w-0">
                  <span className="block text-[11px] font-mono uppercase tracking-[0.12em] text-[var(--text-muted)] mb-0.5">
                    {pickByLocale(locale, {
                      en: 'Email',
                      fr: 'Email',
                      ar: 'البريد الإلكتروني',
                    })}
                  </span>
                  <span dir="ltr" className="inline-block text-sm sm:text-base font-medium text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors break-all">
                    {settings.contactEmail}
                  </span>
                </div>
                <ArrowUpRight className="w-4 h-4 text-[var(--text-muted)] group-hover:text-[var(--accent)] shrink-0 transition-colors rtl:-scale-x-100" />
              </a>

              <div className="py-4 flex items-center justify-between gap-4">
                <div>
                  <span className="block text-[11px] font-mono uppercase tracking-[0.12em] text-[var(--text-muted)] mb-0.5">
                    {pickByLocale(locale, {
                      en: 'Studio Base',
                      fr: 'Localisation',
                      ar: 'مقر الاستوديو',
                    })}
                  </span>
                  <span className="text-sm font-medium text-[var(--text-secondary)]">
                    {pickByLocale(locale, {
                      en: `${settings.location} · Remote Worldwide`,
                      fr: `${settings.location} · Remote International`,
                      ar: 'الدار البيضاء، المغرب · العمل عن بُعد لجميع الدول',
                    })}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
