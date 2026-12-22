import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ArrowUpRight, Facebook, Instagram, Menu, ShieldCheck, User, X } from 'lucide-react';
import { LOFT_BRAND_IMAGES } from '../../config/designTokens';
import { useLanguage } from '../../context/LanguageContext';
import { useSessionAuth } from '../../context/SessionAuthContext';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { ButtonLink } from '../ui/Button';

export function Navbar() {
  const { language, toggleLanguage, t } = useLanguage();
  const { settings } = useSiteConfig();
  const { isAuthenticated, user, isAdminRole } = useSessionAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
      }
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileOpen]);

  const navItems = [
    { to: '/about', label: t.nav.about },
    { to: '/menu', label: t.nav.menu },
    { to: '/gallery', label: t.nav.gallery },
    { to: '/events', label: t.nav.events },
    { to: '/budget', label: t.nav.budget },
  ];

  return (
    <>
      <header
        className={`sticky top-0 z-40 h-[72px] transition-colors duration-200 ${
          scrolled
            ? 'bg-[#07080B]/92 backdrop-blur-xl border-b border-[#FF2E93]/25'
            : 'bg-[#07080B]/75 backdrop-blur-md border-b border-white/[0.06]'
        }`}
      >
        <div className="mx-auto flex h-full w-full max-w-7xl items-center justify-between gap-4 sm:gap-6 px-4 sm:px-8 lg:px-10">
          {/* Zone 1: Store Logo + Neon Pink Brand Sign */}
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 sm:gap-3 group whitespace-nowrap shrink-0"
          >
            <img
              src={LOFT_BRAND_IMAGES.logo}
              alt="LOFT BAR RAMA 5 Logo"
              className="h-10 w-10 sm:h-11 sm:w-11 rounded-xl object-cover border border-[#00F5FF]/40 shadow-[0_0_16px_rgba(255,20,147,0.4)] transition-transform duration-200 group-hover:scale-105"
            />
            <span className="font-display text-lg sm:text-2xl lg:text-[1.55rem] font-extrabold tracking-[0.1em] uppercase loft-neon-pink-sign group-hover:brightness-110 transition-all">
              {settings.brand_name}
            </span>
          </Link>

          {/* Zone 2: 5 Concise Single-Line Navigation Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-6 text-base font-medium"
          >
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `relative py-1 whitespace-nowrap shrink-0 transition-colors duration-200 ${
                    isActive
                      ? 'text-[#FFB000] font-semibold after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:bg-[#FFB000]'
                      : 'text-[#D4DAE8] hover:text-[#F8F6F0]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Zone 3: Language Switch, Member Account & Primary Action */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={toggleLanguage}
              aria-label={language === 'th' ? 'Switch language to English' : 'เปลี่ยนภาษาเป็นภาษาไทย'}
              className="min-h-[40px] px-3 rounded-lg border border-white/15 bg-white/[0.04] text-sm font-semibold tracking-wider text-[#D4DAE8] hover:border-white/30 hover:text-[#F8F6F0] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span className={language === 'th' ? 'text-[#FFB000]' : ''}>TH</span>
              <span className="mx-1 text-white/25" aria-hidden="true">
                /
              </span>
              <span className={language === 'en' ? 'text-[#FFB000]' : ''}>EN</span>
            </button>

            <div className="hidden sm:flex items-center gap-2.5">
              {isAuthenticated && user ? (
                <Link
                  to={isAdminRole ? '/admin/dashboard' : '/customer/dashboard'}
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-lg border border-white/15 bg-white/[0.05] text-sm font-semibold text-[#F8F6F0] hover:border-[#35E8FF]/60 hover:text-[#35E8FF] transition-colors whitespace-nowrap shrink-0"
                >
                  {isAdminRole ? (
                    <ShieldCheck className="h-4 w-4 text-[#35E8FF]" />
                  ) : (
                    <User className="h-4 w-4 text-[#F4C76A]" />
                  )}
                  <span className="max-w-[110px] truncate">
                    {isAdminRole ? 'Admin' : user.username}
                  </span>
                </Link>
              ) : (
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-lg border border-white/15 text-sm font-semibold text-[#F8F6F0] hover:border-[#35E8FF]/60 hover:text-[#35E8FF] transition-colors whitespace-nowrap shrink-0"
                >
                  <User className="h-4 w-4 text-[#35E8FF]" />
                  <span>{language === 'th' ? 'เข้าสู่ระบบ' : 'Login'}</span>
                </Link>
              )}

              <ButtonLink to="/contact" variant="primary" size="sm">
                {t.nav.contact}
              </ButtonLink>
            </div>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-controls="loft-mobile-nav"
              aria-label={mobileOpen ? t.nav.closeMenu : t.nav.openMenu}
              className="inline-flex lg:hidden items-center justify-center min-h-[44px] min-w-[44px] rounded-lg border border-white/15 bg-white/[0.05] text-[#F4F1EA] hover:border-white/30 hover:bg-white/[0.1] transition-colors cursor-pointer"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div
          id="loft-mobile-nav"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
          className="fixed inset-0 z-50 lg:hidden bg-[#07080B]/96 backdrop-blur-xl flex flex-col"
        >
          <div className="flex h-[72px] items-center justify-between px-5 border-b border-[#FF2E93]/25">
            <Link
              to="/"
              onClick={() => setMobileOpen(false)}
              className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0"
            >
              <img
                src={LOFT_BRAND_IMAGES.logo}
                alt="LOFT BAR RAMA 5 Logo"
                className="h-10 w-10 rounded-xl object-cover border border-[#00F5FF]/40 shadow-[0_0_14px_rgba(255,20,147,0.4)]"
              />
              <span className="font-display text-lg sm:text-2xl font-extrabold tracking-[0.1em] uppercase loft-neon-pink-sign">
                {settings.brand_name}
              </span>
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label={t.nav.closeMenu}
              className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-lg border border-white/15 bg-white/[0.05] text-[#F4F1EA] hover:border-white/30 hover:bg-white/[0.1] transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto px-6 py-8 flex flex-col gap-2">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `min-h-[52px] flex items-center text-xl font-medium border-b border-white/[0.08] ${
                  isActive ? 'text-[#FFB000] font-semibold' : 'text-[#F8F6F0]'
                }`
              }
            >
              {t.nav.home}
            </NavLink>
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `min-h-[52px] flex items-center text-xl font-medium border-b border-white/[0.08] ${
                    isActive ? 'text-[#FFB000] font-semibold' : 'text-[#F8F6F0]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            <NavLink
              to="/contact"
              className={({ isActive }) =>
                `min-h-[52px] flex items-center text-xl font-medium border-b border-white/[0.08] ${
                  isActive ? 'text-[#FFB000] font-semibold' : 'text-[#F8F6F0]'
                }`
              }
            >
              {t.nav.contact}
            </NavLink>

            <div className="pt-5 space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#7C7A74]">
                {language === 'th' ? 'บัญชีสมาชิก' : 'Member Account'}
              </p>
              {isAuthenticated && user ? (
                <>
                  <Link
                    to="/customer/dashboard"
                    className="min-h-[44px] flex items-center gap-2 text-base font-medium text-[#35E8FF]"
                  >
                    <User className="h-4 w-4" />
                    <span>
                      {language === 'th' ? `แดชบอร์ดสมาชิก (@${user.username})` : `Dashboard (@${user.username})`}
                    </span>
                  </Link>
                  {isAdminRole && (
                    <Link
                      to="/admin/dashboard"
                      className="min-h-[44px] flex items-center gap-2 text-base font-medium text-[#F4C76A]"
                    >
                      <ShieldCheck className="h-4 w-4" />
                      <span>Admin RBAC Portal</span>
                    </Link>
                  )}
                </>
              ) : (
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <Link
                    to="/login"
                    className="flex items-center justify-center min-h-[44px] rounded-xl bg-[#35E8FF] text-sm font-semibold text-[#080B14]"
                  >
                    {language === 'th' ? 'เข้าสู่ระบบ' : 'Login'}
                  </Link>
                  <Link
                    to="/register"
                    className="flex items-center justify-center min-h-[44px] rounded-xl border border-white/15 text-sm font-semibold text-[#F4F1EA]"
                  >
                    {language === 'th' ? 'สมัครสมาชิก' : 'Register'}
                  </Link>
                </div>
              )}
            </div>
          </nav>

          <div className="px-6 py-6 border-t border-white/[0.08] space-y-4">
            <div className="space-y-2.5">
              {settings.facebook_url && (
                <a
                  href={settings.facebook_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 min-h-[44px] rounded-xl border border-[#1877F2]/50 bg-[#1877F2]/16 px-4 text-sm font-semibold text-[#8DC5FF] hover:bg-[#1877F2]/28 hover:text-white transition-colors"
                >
                  <Facebook className="h-4 w-4 text-[#3B96FF] shrink-0" />
                  <span>
                    {language === 'th'
                      ? 'ติดตาม Facebook · LOFT BAR RAMA 5'
                      : 'Follow Facebook · LOFT BAR RAMA 5'}
                  </span>
                  <ArrowUpRight className="h-4 w-4 shrink-0" />
                </a>
              )}
              <a
                href={settings.instagram_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 min-h-[44px] rounded-xl border border-[#FF1493]/50 bg-[#FF1493]/16 px-4 text-sm font-semibold text-[#FF9BD9] hover:bg-[#FF1493]/28 hover:text-white transition-colors"
              >
                <Instagram className="h-4 w-4 text-[#FF6EC7] shrink-0" />
                <span>
                  {language === 'th'
                    ? 'ติดตาม Instagram · @loftbarrama5'
                    : 'Follow Instagram · @loftbarrama5'}
                </span>
                <ArrowUpRight className="h-4 w-4 shrink-0" />
              </a>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#7C7A74]">
                {language === 'th' ? settings.business_hours_th : settings.business_hours_en}
              </span>
              <button
                type="button"
                onClick={toggleLanguage}
                className="min-h-[40px] px-3 rounded-lg border border-white/15 text-xs font-semibold text-[#F4F1EA] cursor-pointer"
              >
                {language === 'th' ? 'English (EN)' : 'ภาษาไทย (TH)'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
