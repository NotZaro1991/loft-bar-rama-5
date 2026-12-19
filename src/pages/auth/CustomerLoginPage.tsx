import React, { useEffect, useState } from 'react';
import { ArrowRight, Eye, EyeOff, Lock, ShieldCheck, User } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { useLanguage } from '../../context/LanguageContext';
import { useSessionAuth } from '../../context/SessionAuthContext';
import { ApiError, authApi } from '../../services/authApi';

export function CustomerLoginPage() {
  const { language } = useLanguage();
  const { isAuthenticated, user, setSessionUser } = useSessionAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const fromPath = (location.state as { from?: string } | null)?.from || '/customer/dashboard';

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lockSeconds, setLockSeconds] = useState(0);

  useEffect(() => {
    if (isAuthenticated && user) {
      navigate(fromPath, { replace: true });
    }
  }, [isAuthenticated, user, navigate, fromPath]);

  useEffect(() => {
    if (lockSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setLockSeconds((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [lockSeconds]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await authApi.loginCustomer({ identifier: identifier.trim(), password });
      setSessionUser(res.user, res.sessionScope);
      navigate(fromPath, { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMsg(err.message);
        const rem = Number(err.data?.lockRemainingSec || 0);
        if (rem > 0) setLockSeconds(rem);
      } else {
        setErrorMsg('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาลองใหม่อีกครั้ง');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-[calc(100vh-4.5rem)] bg-transparent loft-spark-backdrop flex items-center justify-center px-4 py-12 sm:py-16 overflow-hidden">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <span className="loft-spark-dot absolute top-24 left-[15%] h-2 w-2 rounded-full bg-[#FF2E93]/60 blur-[1px]" />
        <span
          className="loft-spark-dot absolute bottom-28 right-[18%] h-2 w-2 rounded-full bg-[#35E8FF]/60 blur-[1px]"
          style={{ animationDelay: '1.6s' }}
        />
        <span
          className="loft-spark-dot absolute top-1/2 left-[78%] h-1.5 w-1.5 rounded-full bg-[#A56BFF]/60 blur-[1px]"
          style={{ animationDelay: '2.9s' }}
        />
      </div>

      <div className="relative z-10 w-full max-w-md space-y-6">
        <div className="text-center space-y-2.5">
          <p className="text-sm font-semibold tracking-wider text-[#35E8FF]">
            {language === 'th' ? 'LOFT BAR RAMA 5 MEMBER CLUB' : 'MEMBER ACCESS'}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#F8F6F0]">
            {language === 'th' ? 'เข้าสู่ระบบสมาชิก' : 'Member Sign In'}
          </h1>
          <p className="text-base text-[#D4DAE8] leading-relaxed">
            {language === 'th'
              ? 'เข้าสู่ระบบด้วย Username หรือ Email เพื่อสะสมแต้มสมาชิก ดูประวัติการใช้งาน และรับโปรโมชั่นพิเศษ'
              : 'Sign in with your username or email to check member points, history, and perks.'}
          </p>
        </div>

        <Card variant="glass" className="p-6 sm:p-8 border-[#FF2E93]/35">
          {errorMsg && (
            <div
              role="alert"
              className="mb-5 rounded-xl bg-[#FF5577]/12 border border-[#FF5577]/40 px-4 py-3 text-sm text-[#FFB5C4]"
            >
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="customer-identifier" className="block text-sm font-medium text-[#E4E9F5] mb-2">
                {language === 'th' ? 'Username หรือ อีเมล' : 'Username or Email'}
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9BA5BC]" />
                <input
                  id="customer-identifier"
                  type="text"
                  required
                  autoComplete="username"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder={language === 'th' ? 'กรอก Username หรือ Email' : 'Enter username or email'}
                  className="h-12 w-full rounded-xl bg-[#080B14]/85 border border-white/15 pl-10 pr-4 text-base text-[#F8F6F0] placeholder:text-[#7F8AA3] focus:border-[#35E8FF] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label htmlFor="customer-password" className="block text-sm font-medium text-[#E4E9F5]">
                  {language === 'th' ? 'รหัสผ่าน' : 'Password'}
                </label>
                <Link
                  to="/forgot-password"
                  className="text-sm text-[#35E8FF] hover:underline"
                >
                  {language === 'th' ? 'ลืมรหัสผ่าน?' : 'Forgot password?'}
                </Link>
              </div>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9BA5BC]" />
                <input
                  id="customer-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="h-12 w-full rounded-xl bg-[#080B14]/85 border border-white/15 pl-10 pr-11 text-base text-[#F8F6F0] placeholder:text-[#7F8AA3] focus:border-[#FF2E93] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-[#9BA5BC] hover:text-[#F8F6F0] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              disabled={submitting || lockSeconds > 0}
              className="w-full"
            >
              <span>
                {lockSeconds > 0
                  ? language === 'th'
                    ? `บัญชีถูกล็อกชั่วคราว (${lockSeconds} วินาที)`
                    : `Temporarily Locked (${lockSeconds}s)`
                  : submitting
                    ? language === 'th'
                      ? 'กำลังตรวจสอบ...'
                      : 'Signing in...'
                    : language === 'th'
                      ? 'เข้าสู่ระบบ'
                      : 'Sign In'}
              </span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>

          <div className="mt-6 pt-5 border-t border-white/[0.08] flex flex-col gap-3 text-center text-sm">
            <p className="text-[#D4DAE8]">
              {language === 'th' ? 'ยังไม่มีบัญชีสมาชิก?' : "Don't have an account?"}{' '}
              <Link to="/register" className="font-semibold text-[#FF85C8] hover:underline">
                {language === 'th' ? 'สมัครสมาชิกฟรี (+100 แต้ม)' : 'Register Free (+100 pts)'}
              </Link>
            </p>
            <Link
              to="/admin/login"
              className="inline-flex items-center justify-center gap-1.5 text-sm text-[#9BA5BC] hover:text-[#35E8FF] transition-colors"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>{language === 'th' ? 'สำหรับทีมงานและผู้ดูแลระบบ (Admin Portal)' : 'Staff & Admin Portal Login'}</span>
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
