import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Facebook, Instagram } from 'lucide-react';
import { LOFT_BRAND_IMAGES } from '../../config/designTokens';
import { useLanguage } from '../../context/LanguageContext';
import { useSiteConfig } from '../../context/SiteConfigContext';

export function Footer() {
  const { language, setLanguage, t } = useLanguage();
  const { settings, openCookiePreferences } = useSiteConfig();

  const address = language === 'th' ? settings.address_th : settings.address_en;
  const hours = language === 'th' ? settings.business_hours_th : settings.business_hours_en;
  const footerNote = language === 'th' ? settings.footer_note_th : settings.footer_note_en;

  return (
    <footer className="relative border-t border-white/[0.1] bg-[#07070B]/84 backdrop-blur-xl pb-20 md:pb-12 pt-16 text-base text-[#D4DAE8]">
      <div className="neon-divider-line absolute top-0 inset-x-0 opacity-60" aria-hidden="true" />
      <div className="mx-auto w-full max-w-7xl px-5 sm:px-8 lg:px-10">
        <div className="grid grid-cols-1 gap-12 md:grid-cols-12">
          {/* Brand Column */}
          <div className="md:col-span-4 space-y-4">
            <Link to="/" className="inline-flex items-center gap-3.5 group">
              <img
                src={LOFT_BRAND_IMAGES.logo}
                alt="LOFT BAR RAMA 5 Logo"
                className="h-14 w-14 rounded-2xl object-cover border border-[#00F5FF]/40 shadow-[0_0_20px_rgba(255,20,147,0.45)] transition-transform duration-200 group-hover:scale-105"
              />
              <span className="font-display text-2xl sm:text-3xl font-extrabold tracking-[0.1em] uppercase loft-neon-pink-sign">
                {settings.brand_name}
              </span>
            </Link>
            <p className="text-base leading-relaxed text-[#D4DAE8] max-w-sm">{footerNote}</p>
            <div className="flex items-center gap-3 pt-1 text-sm">
              <button
                type="button"
                onClick={() => setLanguage('th')}
                className={`cursor-pointer transition-colors ${
                  language === 'th' ? 'text-[#FFB000] font-semibold' : 'text-[#9BA5BC] hover:text-[#F8F6F0]'
                }`}
              >
                ภาษาไทย
              </button>
              <span className="text-white/20" aria-hidden="true">
                /
              </span>
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`cursor-pointer transition-colors ${
                  language === 'en' ? 'text-[#FFB000] font-semibold' : 'text-[#9BA5BC] hover:text-[#F8F6F0]'
                }`}
              >
                English
              </button>
            </div>
          </div>

          {/* Explore Links */}
          <div className="md:col-span-2 space-y-3">
            <h3 className="font-display text-base font-bold text-[#F8F6F0]">
              {t.footer.exploreHeading}
            </h3>
            <ul className="space-y-2.5">
              <li>
                <Link to="/about" className="hover:text-[#F8F6F0] transition-colors">
                  {t.nav.about}
                </Link>
              </li>
              <li>
                <Link to="/menu" className="hover:text-[#F8F6F0] transition-colors">
                  {t.nav.menu}
                </Link>
              </li>
              <li>
                <Link to="/gallery" className="hover:text-[#F8F6F0] transition-colors">
                  {t.nav.gallery}
                </Link>
              </li>
              <li>
                <Link to="/events" className="hover:text-[#F8F6F0] transition-colors">
                  {t.nav.events}
                </Link>
              </li>
              <li>
                <Link to="/budget" className="hover:text-[#F8F6F0] transition-colors">
                  {t.nav.budget}
                </Link>
              </li>
            </ul>
          </div>

          {/* Location & Hours */}
          <div className="md:col-span-3 space-y-3">
            <h3 className="font-display text-base font-bold text-[#F8F6F0]">
              {t.footer.visitHeading}
            </h3>
            <p className="leading-relaxed">{address}</p>
            <p className="font-mono-tabular text-sm font-semibold text-[#FFB000]">{hours}</p>
            <a
              href={settings.google_maps_directions_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-sm font-medium text-[#00F5FF] hover:underline"
            >
              <span>{t.home.visitDirectionsCta}</span>
              <ArrowUpRight className="h-4 w-4" />
            </a>
          </div>

          {/* Connect & Compliance */}
          <div className="md:col-span-3 space-y-3">
            <h3 className="font-display text-base font-bold text-[#F8F6F0]">
              {t.footer.connectHeading}
            </h3>
            <ul className="space-y-2.5">
              {settings.facebook_url && (
                <li>
                  <a
                    href={settings.facebook_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex w-full sm:w-fit items-center gap-2 rounded-xl border border-[#1877F2]/50 bg-[#1877F2]/16 px-3.5 py-2 text-sm font-semibold text-[#8DC5FF] hover:bg-[#1877F2]/28 hover:text-white transition-colors"
                  >
                    <Facebook className="h-4 w-4 text-[#3B96FF] shrink-0" />
                    <span>
                      {language === 'th'
                        ? 'ติดตาม Facebook · LOFT BAR RAMA 5'
                        : 'Follow Facebook · LOFT BAR RAMA 5'}
                    </span>
                    <ArrowUpRight className="h-4 w-4 shrink-0" />
                  </a>
                </li>
              )}
              <li>
                <a
                  href={settings.instagram_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full sm:w-fit items-center gap-2 rounded-xl border border-[#FF1493]/50 bg-[#FF1493]/16 px-3.5 py-2 text-sm font-semibold text-[#FF9BD9] hover:bg-[#FF1493]/28 hover:text-white transition-colors"
                >
                  <Instagram className="h-4 w-4 text-[#FF6EC7] shrink-0" />
                  <span>
                    {language === 'th'
                      ? 'ติดตาม Instagram · @loftbarrama5'
                      : 'Follow Instagram · @loftbarrama5'}
                  </span>
                  <ArrowUpRight className="h-4 w-4 shrink-0" />
                </a>
              </li>
              {settings.line_oa_url && (
                <li>
                  <a
                    href={settings.line_oa_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex w-full sm:w-fit items-center gap-2 rounded-xl border border-[#06C755]/50 bg-[#06C755]/16 px-3.5 py-2 text-sm font-semibold text-[#7CFFA8] hover:bg-[#06C755]/28 hover:text-white transition-colors"
                  >
                    <span>
                      {language === 'th'
                        ? 'ติดตาม LINE Official'
                        : 'Follow LINE Official'}
                    </span>
                    <ArrowUpRight className="h-4 w-4 shrink-0" />
                  </a>
                </li>
              )}
              {settings.phone_number && (
                <li>
                  <a
                    href={`tel:${settings.phone_number.replace(/\s+/g, '')}`}
                    className="font-mono-tabular hover:text-[#F8F6F0] transition-colors"
                  >
                    {settings.phone_number}
                  </a>
                </li>
              )}
              <li>
                <Link to="/contact" className="hover:text-[#F8F6F0] transition-colors">
                  {t.nav.contact}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Legal & Governance Strip */}
        <div className="mt-14 border-t border-white/[0.1] pt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between text-sm text-[#9BA5BC]">
          <div className="space-y-1 max-w-2xl">
            <p>{t.footer.complianceNotice}</p>
            <p>{t.footer.copyright}</p>
          </div>
          <div className="flex flex-wrap items-center gap-5 shrink-0">
            <Link to="/login" className="hover:text-[#F8F6F0] transition-colors whitespace-nowrap">
              {language === 'th' ? 'เข้าสู่ระบบสมาชิก' : 'Member Login'}
            </Link>
            <Link to="/register" className="hover:text-[#F8F6F0] transition-colors whitespace-nowrap">
              {language === 'th' ? 'สมัครสมาชิก' : 'Register'}
            </Link>
            <button
              type="button"
              onClick={openCookiePreferences}
              className="hover:text-[#F8F6F0] transition-colors cursor-pointer whitespace-nowrap"
            >
              {t.footer.manageCookies}
            </button>
            <Link
              to="/admin/login"
              className="hover:text-[#F8F6F0] transition-colors whitespace-nowrap"
            >
              {t.footer.adminPortal}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
