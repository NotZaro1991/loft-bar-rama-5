import React from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Calculator, Home, MapPin, MessageCircle, Phone, UtensilsCrossed } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { useSiteConfig } from '../../context/SiteConfigContext';

/**
 * Mobile-friendly sticky bottom navigation & quick venue bar:
 * Home, Menu, Budget Summary, Call / Contact, and Directions.
 */
export function MobileStickyBar() {
  const { language, t } = useLanguage();
  const { settings } = useSiteConfig();

  const hasPhone = Boolean(settings.phone_number.trim());

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex flex-col items-center justify-center gap-0.5 px-1 text-[10px] font-semibold leading-tight transition-colors whitespace-nowrap ${
      isActive
        ? 'text-[#FF6EC7] bg-[#FF2E93]/12'
        : 'text-[#C8D0E4] hover:text-[#F4F1EA] hover:bg-white/[0.04]'
    }`;

  return (
    <nav
      aria-label={language === 'th' ? 'เมนูด่วนสำหรับมือถือ' : 'Mobile quick navigation'}
      className="fixed inset-x-0 bottom-0 z-30 md:hidden h-[58px] bg-[#090B12]/95 backdrop-blur-xl border-t border-white/[0.12] shadow-[0_-8px_24px_-8px_rgba(0,0,0,0.85)]"
    >
      <div className="grid h-full grid-cols-5 divide-x divide-white/[0.06]">
        <NavLink to="/" end className={navLinkClass}>
          <Home className="h-[18px] w-[18px] shrink-0" />
          <span>{language === 'th' ? 'หน้าหลัก' : 'Home'}</span>
        </NavLink>

        <NavLink to="/menu" className={navLinkClass}>
          <UtensilsCrossed className="h-[18px] w-[18px] shrink-0" />
          <span>{language === 'th' ? 'เมนู' : 'Menu'}</span>
        </NavLink>

        <NavLink
          to="/budget"
          className={({ isActive }) =>
            `flex flex-col items-center justify-center gap-0.5 px-1 text-[10px] font-semibold leading-tight transition-colors whitespace-nowrap ${
              isActive
                ? 'text-[#35E8FF] bg-[#35E8FF]/14'
                : 'text-[#7DF2FF] hover:bg-[#35E8FF]/10'
            }`
          }
        >
          <Calculator className="h-[18px] w-[18px] shrink-0" />
          <span>{language === 'th' ? 'สรุปยอดงบ' : 'Budget'}</span>
        </NavLink>

        {hasPhone ? (
          <a
            href={`tel:${settings.phone_number.replace(/\s+/g, '')}`}
            className="flex flex-col items-center justify-center gap-0.5 px-1 text-[10px] font-semibold leading-tight text-[#34D399] hover:bg-white/[0.04] whitespace-nowrap"
          >
            <Phone className="h-[18px] w-[18px] shrink-0" />
            <span>{language === 'th' ? 'โทรเลย' : t.mobileBar.callNow}</span>
          </a>
        ) : (
          <Link
            to="/contact"
            className="flex flex-col items-center justify-center gap-0.5 px-1 text-[10px] font-semibold leading-tight text-[#34D399] hover:bg-white/[0.04] whitespace-nowrap"
          >
            <MessageCircle className="h-[18px] w-[18px] shrink-0" />
            <span>{t.mobileBar.contact}</span>
          </Link>
        )}

        <a
          href={settings.google_maps_directions_url}
          target="_blank"
          rel="noopener noreferrer"
          className="flex flex-col items-center justify-center gap-0.5 px-1 text-[10px] font-semibold leading-tight text-[#F4C76A] hover:bg-white/[0.04] whitespace-nowrap"
        >
          <MapPin className="h-[18px] w-[18px] shrink-0" />
          <span>{language === 'th' ? 'นำทาง' : t.mobileBar.directions}</span>
        </a>
      </div>
    </nav>
  );
}
