import React from 'react';
import { ShieldAlert } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { Button } from '../ui/Button';

/**
 * Configurable 20+ Age Verification Modal.
 * Disabled by default; activates only when enabled via Admin Settings.
 */
export function AgeVerificationModal() {
  const { t } = useLanguage();
  const { settings, ageVerified, ageDeclined, confirmAge, declineAge } = useSiteConfig();

  if (!settings.age_verification_enabled || ageVerified) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="age-gate-heading"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#07080B]/90 backdrop-blur-xl p-5"
    >
      <div className="w-full max-w-md rounded-2xl bg-[#0F1117] border border-white/15 p-7 sm:p-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#E5A93C]/12 text-[#E5A93C]">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <p className="mt-4 font-display text-sm font-semibold tracking-[0.14em] text-[#E5A93C]">
          {settings.brand_name}
        </p>
        <h2
          id="age-gate-heading"
          className="mt-2 font-display text-2xl font-semibold text-[#F4F1EA]"
        >
          {t.ageGate.title}
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-[#B7B3A8]">
          {ageDeclined ? t.ageGate.declinedNotice : t.ageGate.description}
        </p>

        <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Button variant="primary" size="md" onClick={confirmAge} className="w-full sm:w-auto">
            {t.ageGate.confirm}
          </Button>
          <Button variant="secondary" size="md" onClick={declineAge} className="w-full sm:w-auto">
            {t.ageGate.decline}
          </Button>
        </div>
      </div>
    </div>
  );
}
