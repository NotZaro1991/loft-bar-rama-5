import React from 'react';
import { ShieldCheck, X } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { Button } from '../ui/Button';

/**
 * Thailand PDPA-compliant Cookie Consent Banner.
 * Positioned on the bottom-left with enlarged, comfortable typography so it stays
 * clear of the bottom-right music player and remains effortless to read.
 */
export function CookieConsentBanner() {
  const { t } = useLanguage();
  const { pathname } = useLocation();
  const {
    cookieConsent,
    cookieBannerOpen,
    acceptAllCookies,
    acceptEssentialCookies,
    closeCookiePreferences,
  } = useSiteConfig();

  if (!cookieBannerOpen) {
    return null;
  }

  const isBudgetPage = pathname === '/budget';

  return (
    <aside
      role="dialog"
      aria-label={t.cookie.title}
      className={`fixed ${
        isBudgetPage ? 'bottom-[120px] md:bottom-6' : 'bottom-[64px] md:bottom-6'
      } left-3 sm:left-6 right-3 sm:right-auto sm:w-[440px] md:w-[468px] z-50 rounded-2xl loft-glass-elevated border border-[#35E8FF]/30 p-6 shadow-[0_20px_50px_-16px_rgba(0,0,0,0.92),0_0_28px_-10px_rgba(53,232,255,0.35)] animate-loft-slide`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5 text-base sm:text-lg font-bold text-[#F4F1EA] leading-snug">
          <ShieldCheck className="h-5 w-5 text-[#35E8FF] shrink-0" />
          <span>{t.cookie.title}</span>
        </div>
        {cookieConsent !== 'pending' && (
          <button
            type="button"
            onClick={closeCookiePreferences}
            aria-label="Close"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/[0.05] text-[#B7BDCC] hover:border-white/30 hover:text-[#F4F1EA] hover:bg-white/[0.1] transition-colors cursor-pointer shrink-0"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <p className="mt-3 text-sm sm:text-[15px] leading-7 text-[#D7DDF0]">
        {t.cookie.description}
      </p>

      <div className="mt-4 space-y-2.5 border-t border-white/[0.1] pt-3.5 text-sm sm:text-[15px] text-[#E6EAF5]">
        <div className="flex items-center justify-between gap-3">
          <span>{t.cookie.necessaryLabel}</span>
          <span className="font-mono-tabular text-xs sm:text-sm font-bold px-2 py-0.5 rounded-md bg-[#35D99A]/15 text-[#35D99A]">
            ON
          </span>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span>{t.cookie.analyticsLabel}</span>
          <span
            className={`font-mono-tabular text-xs sm:text-sm font-bold px-2 py-0.5 rounded-md ${
              cookieConsent === 'all'
                ? 'bg-[#35E8FF]/15 text-[#35E8FF]'
                : 'bg-white/[0.06] text-[#9AA3B8]'
            }`}
          >
            {cookieConsent === 'all' ? 'ON' : 'OFF'}
          </span>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-end gap-3">
        <Button
          variant="secondary"
          size="md"
          onClick={acceptEssentialCookies}
          className="text-sm sm:text-[15px]"
        >
          {t.cookie.essentialOnly}
        </Button>
        <Button
          variant="primary"
          size="md"
          onClick={acceptAllCookies}
          className="text-sm sm:text-[15px]"
        >
          {t.cookie.acceptAll}
        </Button>
      </div>
    </aside>
  );
}
