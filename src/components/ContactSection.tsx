'use client';

import React, { useState } from 'react';
import { Locale, SiteSettings } from '@/types/portfolio';
import { translations } from '@/lib/translations';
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
    settings.whatsappStarterMessage?.[locale] ||
    (locale === 'fr'
      ? "Bonjour Houssam, j'aimerais échanger avec vous au sujet d'un projet de montage vidéo."
      : "Hi Houssam, I'd like to discuss a video editing project.");

  const whatsappUrl = `https://wa.me/${settings.whatsappNumber}?text=${encodeURIComponent(
    whatsappStarter
  )}`;

  const availabilityText =
    settings.availableBadge?.[locale]?.trim() ||
    (locale === 'fr' ? 'Disponible pour nouveaux projets' : 'Booking New Projects');

  const handleCopyEmail = () => {
    navigator.clipboard?.writeText(settings.contactEmail).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }).catch(() => {});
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

              <h2 className="font-display text-3xl sm:text-5xl font-semibold tracking-[-0.025em] leading-[1.08] text-[var(--text-primary)] mb-4">
                {t.sectionTitle}
              </h2>

              <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed max-w-xl mb-8">
                {locale === 'fr'
                  ? 'Disponible pour des campagnes publicitaires, séries courtes à haute rétention ou films grand format. Envoyez votre brief ou lien vers vos rushs pour une réponse sous 24h.'
                  : 'Open for commercial spots, high-retention monthly retainers, and widescreen brand edits. Share your brief or footage link for a fast turnaround.'}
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
                  <ArrowUpRight className="w-4 h-4" />
                </a>

                <a
                  href={`mailto:${settings.contactEmail}`}
                  className="min-h-[48px] px-6 py-3 rounded-full border border-[var(--border-strong)] bg-[var(--bg-primary)] text-[var(--text-primary)] hover:border-[var(--accent-border)] text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <Mail className="w-4 h-4 text-[var(--accent)]" />
                  <span>{locale === 'fr' ? 'Envoyer un Email' : 'Send Email'}</span>
                  <ArrowUpRight className="w-4 h-4" />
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
                      <span>{locale === 'fr' ? 'Copié' : 'Copied'}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>{locale === 'fr' ? 'Copier email' : 'Copy email'}</span>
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
                    WhatsApp
                  </span>
                  <span className="text-sm sm:text-base font-medium text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors tabular-nums">
                    {settings.phone}
                  </span>
                </div>
                <ArrowUpRight className="w-4 h-4 text-[var(--text-muted)] group-hover:text-[var(--accent)] shrink-0 transition-colors" />
              </a>

              <a
                href={`mailto:${settings.contactEmail}`}
                className="py-4 flex items-center justify-between gap-4 group"
              >
                <div className="min-w-0">
                  <span className="block text-[11px] font-mono uppercase tracking-[0.12em] text-[var(--text-muted)] mb-0.5">
                    Email
                  </span>
                  <span className="text-sm sm:text-base font-medium text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors break-all">
                    {settings.contactEmail}
                  </span>
                </div>
                <ArrowUpRight className="w-4 h-4 text-[var(--text-muted)] group-hover:text-[var(--accent)] shrink-0 transition-colors" />
              </a>

              <div className="py-4 flex items-center justify-between gap-4">
                <div>
                  <span className="block text-[11px] font-mono uppercase tracking-[0.12em] text-[var(--text-muted)] mb-0.5">
                    {locale === 'fr' ? 'Localisation' : 'Studio Base'}
                  </span>
                  <span className="text-sm font-medium text-[var(--text-secondary)]">
                    {settings.location} · Remote Worldwide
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
