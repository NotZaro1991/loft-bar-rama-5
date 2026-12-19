import React from 'react';
import { ArrowLeft, Home } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';

interface RouteBackMeta {
  labelTh: string;
  labelEn: string;
  fallbackTo: string;
}

const ROUTE_META: Array<{ match: (pathname: string) => boolean; meta: RouteBackMeta }> = [
  {
    match: (p) => p === '/about',
    meta: { labelTh: 'เกี่ยวกับ LOFT BAR พระราม 5', labelEn: 'About LOFT BAR Rama 5', fallbackTo: '/' },
  },
  {
    match: (p) => p === '/menu',
    meta: { labelTh: 'เมนูอาหารและเครื่องดื่ม', labelEn: 'Food & Beverage Menu', fallbackTo: '/' },
  },
  {
    match: (p) => p === '/gallery',
    meta: { labelTh: 'แกลเลอรี', labelEn: 'Gallery', fallbackTo: '/' },
  },
  {
    match: (p) => p === '/events',
    meta: { labelTh: 'อีเวนต์และดนตรีสด', labelEn: 'Events & Live Music', fallbackTo: '/' },
  },
  {
    match: (p) => p === '/budget',
    meta: { labelTh: 'คำนวณงบประมาณ', labelEn: 'Budget Calculator', fallbackTo: '/' },
  },
  {
    match: (p) => p === '/contact',
    meta: { labelTh: 'ติดต่อและแผนที่การเดินทาง', labelEn: 'Contact & Location', fallbackTo: '/' },
  },
  {
    match: (p) => p === '/login',
    meta: { labelTh: 'เข้าสู่ระบบสมาชิก', labelEn: 'Member Sign In', fallbackTo: '/' },
  },
  {
    match: (p) => p === '/register',
    meta: { labelTh: 'สมัครสมาชิก', labelEn: 'Create Account', fallbackTo: '/login' },
  },
  {
    match: (p) => p === '/forgot-password',
    meta: { labelTh: 'ลืมรหัสผ่าน', labelEn: 'Reset Password', fallbackTo: '/login' },
  },
  {
    match: (p) => p === '/customer/dashboard',
    meta: { labelTh: 'แดชบอร์ดสมาชิก', labelEn: 'Member Dashboard', fallbackTo: '/' },
  },
  {
    match: (p) => p === '/customer/profile',
    meta: { labelTh: 'ข้อมูลส่วนตัวสมาชิก', labelEn: 'Member Profile', fallbackTo: '/customer/dashboard' },
  },
  {
    match: (p) => p === '/customer/history',
    meta: { labelTh: 'ประวัติการใช้งาน', labelEn: 'Activity History', fallbackTo: '/customer/dashboard' },
  },
];

function hasInAppHistory(): boolean {
  if (typeof window === 'undefined') return false;
  const state = window.history.state as { idx?: number } | null;
  if (state && typeof state.idx === 'number') {
    return state.idx > 0;
  }
  return window.history.length > 1;
}

interface BackButtonProps {
  fallbackTo?: string;
  label?: string;
  className?: string;
}

/**
 * Reusable smart back button: navigates to previous SPA page if available,
 * otherwise cleanly routes to a safe fallback path.
 */
export function BackButton({ fallbackTo = '/', label, className = '' }: BackButtonProps) {
  const navigate = useNavigate();
  const { language } = useLanguage();

  const handleBack = () => {
    if (hasInAppHistory()) {
      navigate(-1);
    } else {
      navigate(fallbackTo);
    }
  };

  const text = label ?? (language === 'th' ? 'ย้อนกลับ' : 'Back');

  return (
    <button
      type="button"
      onClick={handleBack}
      className={`inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-xl bg-[#101524]/85 backdrop-blur-md border border-white/15 text-sm sm:text-base font-semibold text-[#F8F6F0] hover:border-[#00F5FF]/70 hover:text-[#7DF7FF] hover:bg-[#161E33] transition-all cursor-pointer shrink-0 ${className}`}
    >
      <ArrowLeft className="h-4 w-4 shrink-0" />
      <span>{text}</span>
    </button>
  );
}

/**
 * Automatic back-navigation bar rendered at the top of every subpage in PublicLayout
 * (hidden on HomePage "/").
 */
export function PageBackBar() {
  const location = useLocation();
  const { language } = useLanguage();

  if (location.pathname === '/' || location.pathname === '') {
    return null;
  }

  const matched = ROUTE_META.find((entry) => entry.match(location.pathname))?.meta;
  const fallbackTo = matched?.fallbackTo ?? '/';
  const currentLabel = matched
    ? language === 'th'
      ? matched.labelTh
      : matched.labelEn
    : '';

  return (
    <div className="relative z-20 border-b border-white/[0.07] bg-[#07080E]/65 backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-8 lg:px-10 py-3">
        <div className="flex items-center gap-3 min-w-0">
          <BackButton fallbackTo={fallbackTo} />
          {currentLabel && (
            <span className="hidden sm:inline-block truncate text-sm sm:text-base text-[#B8C1D6]">
              <span className="mr-2 text-white/25" aria-hidden="true">
                /
              </span>
              {currentLabel}
            </span>
          )}
        </div>

        <Link
          to="/"
          className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-1.5 rounded-xl border border-white/10 bg-white/[0.04] text-sm font-medium text-[#D4DAE8] hover:border-[#FFB000]/60 hover:text-[#FFB000] transition-colors shrink-0"
        >
          <Home className="h-4 w-4" />
          <span>{language === 'th' ? 'หน้าแรก' : 'Home'}</span>
        </Link>
      </div>
    </div>
  );
}
