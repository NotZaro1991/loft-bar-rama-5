import React, { useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  LayoutDashboard,
  LogOut,
  MailCheck,
  ShieldCheck,
  UserCog,
} from 'lucide-react';
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { SafeImage } from '../../components/ui/SafeImage';
import { useSessionAuth } from '../../context/SessionAuthContext';
import { ApiError, authApi } from '../../services/authApi';

export function CustomerPortalLayout() {
  const { ready, user, isAuthenticated, isAdminRole, logoutSession, setSessionUser } = useSessionAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [verifyingMsg, setVerifyingMsg] = useState<string | null>(null);
  const [previewVerifyToken, setPreviewVerifyToken] = useState<string | null>(null);
  const [busyVerify, setBusyVerify] = useState(false);

  if (!ready) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center bg-[#080B14] text-sm text-[#B7BDCC]">
        กำลังตรวจสอบสถานะบัญชีสมาชิก...
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  const handleResendVerify = async () => {
    setBusyVerify(true);
    setVerifyingMsg(null);
    try {
      const res = await authApi.resendVerification();
      setVerifyingMsg(res.message);
      if (res.verificationTokenPreview) {
        setPreviewVerifyToken(res.verificationTokenPreview);
      }
    } catch (err) {
      setVerifyingMsg(err instanceof ApiError ? err.message : 'ไม่สามารถส่งรหัสยืนยันได้');
    } finally {
      setBusyVerify(false);
    }
  };

  const handleConfirmVerify = async () => {
    if (!previewVerifyToken) return;
    setBusyVerify(true);
    try {
      const res = await authApi.verifyEmail(previewVerifyToken);
      if (res.user) setSessionUser(res.user);
      setPreviewVerifyToken(null);
      setVerifyingMsg(res.message);
    } catch (err) {
      setVerifyingMsg(err instanceof ApiError ? err.message : 'ยืนยันอีเมลไม่สำเร็จ');
    } finally {
      setBusyVerify(false);
    }
  };

  const handleLogout = async () => {
    await logoutSession();
    navigate('/', { replace: true });
  };

  const navLinks = [
    { to: '/customer/dashboard', label: 'แดชบอร์ดสมาชิก', icon: <LayoutDashboard className="h-4 w-4" /> },
    { to: '/customer/profile', label: 'โปรไฟล์ & รหัสผ่าน', icon: <UserCog className="h-4 w-4" /> },
    { to: '/customer/history', label: 'ประวัติการใช้งาน', icon: <CalendarClock className="h-4 w-4" /> },
  ];

  return (
    <div className="min-h-[calc(100vh-4.5rem)] bg-transparent py-8 sm:py-12">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-8 space-y-6">
        {/* Member Header Strip */}
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between border-b border-white/[0.08] pb-6">
          <div className="flex items-center gap-4 min-w-0">
            <div className="h-14 w-14 sm:h-16 sm:w-16 rounded-2xl overflow-hidden border border-[#FF2E93]/45 bg-[#141A27] flex items-center justify-center shrink-0">
              {user.profile?.avatarUrl ? (
                <SafeImage
                  src={user.profile.avatarUrl}
                  alt={user.fullName}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="font-display text-xl font-bold text-[#FF85C8]">
                  {user.fullName.slice(0, 2).toUpperCase()}
                </span>
              )}
            </div>
            <div className="min-w-0">
              <h1 className="font-display text-xl sm:text-2xl lg:text-3xl font-bold text-[#F4F1EA] truncate">
                {user.fullName}
              </h1>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-sm text-[#B7BDCC]">
                <span className="font-mono-tabular text-[#35E8FF]">@{user.username}</span>
                <span aria-hidden="true">·</span>
                <span className="truncate">{user.email}</span>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-[#F4C76A]">
                  {user.profile?.membershipTier.replace('_', ' ') || 'NEON MEMBER'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {isAdminRole && (
              <Link
                to="/admin/dashboard"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#35E8FF]/45 bg-[#35E8FF]/10 px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#7DF2FF] hover:bg-[#35E8FF]/20 transition-colors"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>Admin Console</span>
              </Link>
            )}
            <Button variant="secondary" size="sm" onClick={handleLogout}>
              <LogOut className="h-4 w-4 text-[#FF5577]" />
              <span>ออกจากระบบ</span>
            </Button>
          </div>
        </div>

        {/* Email Verification Banner (if unverified) */}
        {!user.emailVerified && (
          <div className="rounded-2xl border border-[#F4C76A]/40 bg-[#F4C76A]/10 px-5 py-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <MailCheck className="h-5 w-5 text-[#F4C76A] shrink-0 mt-0.5" />
              <div className="text-xs sm:text-sm text-[#F4F1EA]">
                <p className="font-semibold text-[#FCE0A6]">บัญชีของคุณยังไม่ได้ยืนยันอีเมล</p>
                <p className="text-[#D7DDF0] mt-0.5">
                  ยืนยันอีเมลเพื่อเพิ่มความปลอดภัยให้บัญชีและรับสิทธิพิเศษสมาชิก LOFT BAR RAMA 5
                </p>
                {verifyingMsg && <p className="mt-1.5 text-[#35D99A]">{verifyingMsg}</p>}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {previewVerifyToken ? (
                <Button variant="primary" size="sm" disabled={busyVerify} onClick={handleConfirmVerify}>
                  <CheckCircle2 className="h-4 w-4" />
                  <span>ยืนยันอีเมลทันที</span>
                </Button>
              ) : (
                <Button variant="secondary" size="sm" disabled={busyVerify} onClick={handleResendVerify}>
                  <span>{busyVerify ? 'กำลังส่ง...' : 'ส่งรหัสยืนยันอีเมล'}</span>
                </Button>
              )}
            </div>
          </div>
        )}

        {/* Forced Password Change Notice */}
        {user.mustChangePassword && location.pathname !== '/customer/profile' && (
          <div className="rounded-2xl border border-[#FF5577]/45 bg-[#FF5577]/12 px-5 py-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3 text-sm text-[#FFB5C4]">
              <AlertTriangle className="h-5 w-5 shrink-0" />
              <span>เพื่อความปลอดภัย กรุณาเปลี่ยนรหัสผ่านของคุณในหน้าโปรไฟล์</span>
            </div>
            <Link
              to="/customer/profile"
              className="inline-flex items-center justify-center rounded-xl bg-[#FF5577] px-4 py-2 text-xs font-semibold text-white whitespace-nowrap"
            >
              เปลี่ยนรหัสผ่านตอนนี้
            </Link>
          </div>
        )}

        {/* Sub-Navigation Tabs */}
        <nav
          aria-label="Customer portal navigation"
          className="flex items-center gap-2 overflow-x-auto pb-1"
        >
          {navLinks.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `inline-flex items-center gap-2 min-h-[46px] px-4 py-2.5 rounded-xl border text-sm sm:text-base font-semibold whitespace-nowrap shrink-0 transition-all ${
                  isActive
                    ? 'bg-[#FF1493]/20 border-[#FF1493] text-[#FF85D5] shadow-[0_0_20px_-6px_rgba(255,20,147,0.75)]'
                    : 'bg-[#141928]/85 border-white/12 text-[#D4DAE8] hover:text-[#F8F6F0] hover:border-white/25'
                }`
              }
            >
              {item.icon}
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Active Customer Page */}
        <Outlet />
      </div>
    </div>
  );
}
