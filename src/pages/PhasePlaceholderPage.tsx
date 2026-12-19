import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { ButtonLink } from '../components/ui/Button';
import { Card } from '../components/ui/Card';

interface PhasePlaceholderPageProps {
  titleTh: string;
  titleEn: string;
  descriptionTh: string;
  descriptionEn: string;
  targetPhase: number;
}

/**
 * Clean, honest route scaffold for modules scheduled in Phases 2 and 4.
 * Prevents broken links during Phase 1 without fabricating mock business data.
 */
export function PhasePlaceholderPage({
  titleTh,
  titleEn,
  descriptionTh,
  descriptionEn,
  targetPhase,
}: PhasePlaceholderPageProps) {
  const { language, t } = useLanguage();

  const title = language === 'th' ? titleTh : titleEn;
  const description = language === 'th' ? descriptionTh : descriptionEn;

  return (
    <section className="py-20 lg:py-28">
      <div className="mx-auto w-full max-w-4xl px-5 sm:px-8">
        <Card variant="surface" className="p-8 sm:p-12">
          <p className="font-mono-tabular text-xs text-[#22D3EE]">
            Phase {targetPhase} · LOFT BAR Rama 5
          </p>
          <h1 className="mt-3 font-display text-3xl sm:text-4xl font-semibold text-[#F4F1EA]">
            {title}
          </h1>
          <p className="mt-4 text-base leading-relaxed text-[#B7B3A8]">{description}</p>
          <p className="mt-4 text-xs text-[#7C7A74]">{t.phaseShell.scheduledPrefix}</p>
          <div className="mt-8">
            <ButtonLink to="/" variant="primary" size="md">
              <ArrowLeft className="h-4 w-4" />
              <span>{t.phaseShell.backHome}</span>
            </ButtonLink>
          </div>
        </Card>
      </div>
    </section>
  );
}
