import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, MessageCircle, Phone } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useSiteConfig } from '../../context/SiteConfigContext';

/**
 * Mobile-friendly sticky hospitality action bar (LINE OA, Phone Quick-Call, Directions).
 * Strictly height-capped at 52px so header (64px) + bottom bar (52px) stays within
 * the 15% mobile sticky viewport budget.
 */
export function MobileStickyBar() {
  const { t } = useLanguage();
  const { settings } = useSiteConfig();

  const hasLineOa = Boolean(settings.line_oa_url.trim());
  const hasPhone = Boolean(settings.phone_number.trim());

  return (
    <nav
      aria-label="Quick venue actions"
      className="fixed inset-x-0 bottom-0 z-30 md:hidden h-[52px] bg-[#0B0D13]/95 backdrop-blur-xl border-t border-white/[0.1]"
    >
      <div className="grid h-full grid-cols-3 divide-x divide-white/[0.08]">
        {hasLineOa ? (
          <a
            href={settings.line_oa_url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-1.5 text-xs font-medium text-[#34D399] hover:bg-white/[0.04] whitespace-nowrap"
          >
            <MessageCircle className="h-4 w-4 shrink-0" />
            <span>{t.mobileBar.lineOa}</span>
          </a>
        ) : (
          <Link
            to="/contact"
            className="flex items-center justify-center gap-1.5 text-xs font-medium text-[#F4F1EA] hover:bg-white/[0.04] whitespace-nowrap"
          >
            <MessageCircle className="h-4 w-4 shrink-0 text-[#22D3EE]" />
            <span>{t.mobileBar.contact}</span>
          </Link>
        )}

        {hasPhone ? (
          <a
            href={`tel:${settings.phone_number.replace(/\s+/g, '')}`}
            className="flex items-center justify-center gap-1.5 text-xs font-medium text-[#E5A93C] hover:bg-white/[0.04] whitespace-nowrap"
          >
            <Phone className="h-4 w-4 shrink-0" />
            <span>{t.mobileBar.callNow}</span>
          </a>
        ) : (
          <Link
            to="/menu"
            className="flex items-center justify-center gap-1.5 text-xs font-medium text-[#E5A93C] hover:bg-white/[0.04] whitespace-nowrap"
          >
            <span>{t.nav.menu}</span>
          </Link>
        )}

        <a
          href={settings.google_maps_directions_url}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-1.5 text-xs font-medium text-[#F4F1EA] hover:bg-white/[0.04] whitespace-nowrap"
        >
          <MapPin className="h-4 w-4 shrink-0 text-[#E5A93C]" />
          <span>{t.mobileBar.directions}</span>
        </a>
      </div>
    </nav>
  );
}
