import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { DEFAULT_ANNOUNCEMENTS, DEFAULT_SITE_SETTINGS } from '../config/siteDefaults';
import { Announcement, SiteSettings } from '../types/domain';
import { useCatalog } from './CatalogContext';

export type CookieConsentStatus = 'pending' | 'essential_only' | 'all';

const COOKIE_CONSENT_KEY = 'loftbar_pdpa_consent_v1';
const AGE_VERIFIED_KEY = 'loftbar_age_verified_v1';

interface SiteConfigContextValue {
  settings: SiteSettings;
  announcements: Announcement[];
  activeAnnouncements: Announcement[];
  cookieConsent: CookieConsentStatus;
  cookieBannerOpen: boolean;
  acceptAllCookies: () => void;
  acceptEssentialCookies: () => void;
  openCookiePreferences: () => void;
  closeCookiePreferences: () => void;
  ageVerified: boolean;
  ageDeclined: boolean;
  confirmAge: () => void;
  declineAge: () => void;
  updateSettingsLocal: (partial: Partial<SiteSettings>) => void;
}

const SiteConfigContext = createContext<SiteConfigContextValue | undefined>(undefined);

function readStoredConsent(): CookieConsentStatus {
  try {
    const stored = window.localStorage.getItem(COOKIE_CONSENT_KEY);
    if (stored === 'all' || stored === 'essential_only') {
      return stored;
    }
  } catch {
    // Ignore storage read restrictions
  }
  return 'pending';
}

function readStoredAgeVerification(): boolean {
  try {
    return window.sessionStorage.getItem(AGE_VERIFIED_KEY) === 'confirmed';
  } catch {
    return false;
  }
}

/**
 * Loads Google Analytics 4 strictly after explicit PDPA analytics consent
 * and only when a valid GA4 Measurement ID is configured.
 */
function injectGoogleAnalyticsScript(measurementId: string): void {
  const trimmed = measurementId.trim();
  if (!trimmed || !/^G-[A-Z0-9]+$/i.test(trimmed)) {
    return;
  }
  if (document.getElementById('loftbar-ga4-script')) {
    return;
  }

  const script = document.createElement('script');
  script.id = 'loftbar-ga4-script';
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(trimmed)}`;
  document.head.appendChild(script);

  const inlineScript = document.createElement('script');
  inlineScript.id = 'loftbar-ga4-init';
  inlineScript.textContent = `
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    gtag('js', new Date());
    gtag('config', '${trimmed}', { anonymize_ip: true });
  `;
  document.head.appendChild(inlineScript);
}

export function isAnnouncementCurrentlyActive(item: Announcement, nowMs: number): boolean {
  if (!item.is_active) return false;
  if (item.start_at) {
    const startMs = Date.parse(item.start_at);
    if (!Number.isNaN(startMs) && nowMs < startMs) return false;
  }
  if (item.end_at) {
    const endMs = Date.parse(item.end_at);
    if (!Number.isNaN(endMs) && nowMs > endMs) return false;
  }
  return true;
}

export function SiteConfigProvider({ children }: { children: React.ReactNode }) {
  const { systemSettings } = useCatalog();
  const [localOverrides, setLocalOverrides] = useState<Partial<SiteSettings>>({});
  const [announcements] = useState<Announcement[]>(DEFAULT_ANNOUNCEMENTS);
  const [cookieConsent, setCookieConsent] = useState<CookieConsentStatus>(readStoredConsent);
  const [cookieBannerOpen, setCookieBannerOpen] = useState<boolean>(
    () => readStoredConsent() === 'pending'
  );
  const [ageVerified, setAgeVerified] = useState<boolean>(readStoredAgeVerification);
  const [ageDeclined, setAgeDeclined] = useState<boolean>(false);

  const settings = useMemo<SiteSettings>(() => {
    const rawBrand = (systemSettings.brandName || DEFAULT_SITE_SETTINGS.brand_name).trim();
    const normalizedBrand =
      rawBrand.toUpperCase() === 'LOFT BAR' ? 'LOFT BAR RAMA 5' : rawBrand;
    return {
      ...DEFAULT_SITE_SETTINGS,
      brand_name: normalizedBrand,
      business_hours_th: systemSettings.businessHoursTh || DEFAULT_SITE_SETTINGS.business_hours_th,
      business_hours_en: systemSettings.businessHoursEn || DEFAULT_SITE_SETTINGS.business_hours_en,
      address_th: systemSettings.addressTh || DEFAULT_SITE_SETTINGS.address_th,
      address_en: systemSettings.addressEn || DEFAULT_SITE_SETTINGS.address_en,
      phone_number: systemSettings.phoneNumber ?? DEFAULT_SITE_SETTINGS.phone_number,
      line_oa_url: systemSettings.lineOaUrl ?? DEFAULT_SITE_SETTINGS.line_oa_url,
      instagram_url: systemSettings.instagramUrl || DEFAULT_SITE_SETTINGS.instagram_url,
      facebook_url: systemSettings.facebookUrl || DEFAULT_SITE_SETTINGS.facebook_url,
      age_verification_enabled: systemSettings.ageVerificationEnabled,
      regulated_content_enabled: systemSettings.showRegulatedBeverages,
      ...localOverrides,
    };
  }, [systemSettings, localOverrides]);

  // Enforce strict PDPA GA4 script gating
  useEffect(() => {
    if (cookieConsent === 'all' && settings.google_analytics_id) {
      injectGoogleAnalyticsScript(settings.google_analytics_id);
    }
  }, [cookieConsent, settings.google_analytics_id]);

  const acceptAllCookies = useCallback(() => {
    setCookieConsent('all');
    setCookieBannerOpen(false);
    try {
      window.localStorage.setItem(COOKIE_CONSENT_KEY, 'all');
    } catch {
      // Ignore storage write restrictions
    }
  }, []);

  const acceptEssentialCookies = useCallback(() => {
    setCookieConsent('essential_only');
    setCookieBannerOpen(false);
    try {
      window.localStorage.setItem(COOKIE_CONSENT_KEY, 'essential_only');
    } catch {
      // Ignore storage write restrictions
    }
  }, []);

  const openCookiePreferences = useCallback(() => {
    setCookieBannerOpen(true);
  }, []);

  const closeCookiePreferences = useCallback(() => {
    setCookieBannerOpen(false);
  }, []);

  const confirmAge = useCallback(() => {
    setAgeVerified(true);
    setAgeDeclined(false);
    try {
      window.sessionStorage.setItem(AGE_VERIFIED_KEY, 'confirmed');
    } catch {
      // Ignore storage restrictions
    }
  }, []);

  const declineAge = useCallback(() => {
    setAgeVerified(false);
    setAgeDeclined(true);
  }, []);

  const updateSettingsLocal = useCallback((partial: Partial<SiteSettings>) => {
    setLocalOverrides((prev) => ({ ...prev, ...partial }));
  }, []);

  const activeAnnouncements = useMemo(() => {
    const now = Date.now();
    return announcements
      .filter((item) => isAnnouncementCurrentlyActive(item, now))
      .sort((a, b) => a.priority - b.priority);
  }, [announcements]);

  const value = useMemo<SiteConfigContextValue>(
    () => ({
      settings,
      announcements,
      activeAnnouncements,
      cookieConsent,
      cookieBannerOpen,
      acceptAllCookies,
      acceptEssentialCookies,
      openCookiePreferences,
      closeCookiePreferences,
      ageVerified,
      ageDeclined,
      confirmAge,
      declineAge,
      updateSettingsLocal,
    }),
    [
      settings,
      announcements,
      activeAnnouncements,
      cookieConsent,
      cookieBannerOpen,
      acceptAllCookies,
      acceptEssentialCookies,
      openCookiePreferences,
      closeCookiePreferences,
      ageVerified,
      ageDeclined,
      confirmAge,
      declineAge,
      updateSettingsLocal,
    ]
  );

  return <SiteConfigContext.Provider value={value}>{children}</SiteConfigContext.Provider>;
}

export function useSiteConfig(): SiteConfigContextValue {
  const context = useContext(SiteConfigContext);
  if (!context) {
    throw new Error('useSiteConfig must be used within a SiteConfigProvider');
  }
  return context;
}
