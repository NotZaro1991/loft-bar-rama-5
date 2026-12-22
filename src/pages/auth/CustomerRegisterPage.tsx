import React, { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Eye, EyeOff, Lock, Mail, Phone, User } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { useLanguage } from '../../context/LanguageContext';
import { useSessionAuth } from '../../context/SessionAuthContext';
import { ApiError, authApi } from '../../services/authApi';

export function CustomerRegisterPage() {
  const { language } = useLanguage();
  const { setSessionUser } = useSessionAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [verifyTokenPreview, setVerifyTokenPreview] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [verifiedDone, setVerifiedDone] = useState(false);

  const passwordStrength = useMemo(() => {
    let score = 0;
    if (password.length >= 8) score += 1;
    if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
    if (/\d/.test(password)) score += 1;
    if (/[^A-Za-z0-9]/.test(password) || password.length >= 12) score += 1;
    return score;
  }, [password]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (password !== confirmPassword) {
      setErrorMsg(language === 'th' ? 'รหัสผ่านทั้งสองช่องไม่ตรงกัน' : 'Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await authApi.registerCustomer({
        username: username.trim(),
        email: email.trim(),
        fullName: fullName.trim() || username.trim(),
        phone: phone.trim(),
        password,
      });
      setSessionUser(res.user, 'customer');
      if (res.verificationTokenPreview) {
        setVerifyTokenPreview(res.verificationTokenPreview);
      } else {
        navigate('/customer/dashboard', { replace: true });
      }
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'ไม่สามารถสมัครสมาชิกได้ในขณะนี้');
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickVerify = async () => {
    if (!verifyTokenPreview) return;
    setVerifying(true);
    setErrorMsg(null);
    try {
      const res = await authApi.verifyEmail(verifyTokenPreview);
      if (res.user) setSessionUser(res.user, 'customer');
      setVerifiedDone(true);
      window.setTimeout(() => navigate('/customer/dashboard', { replace: true }), 900);
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'ยืนยันอีเมลไม่สำเร็จ');
    } finally {
      setVerifying(false);
    }
  };

  if (verifyTokenPreview) {
    return (
      <div className="min-h-[calc(100vh-4.5rem)] bg-transparent loft-spark-backdrop flex items-center justify-center px-4 py-14">
        <Card variant="glass" className="max-w-lg w-full p-7 sm:p-9 border-[#35E8FF]/40 text-center space-y-5">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#35D99A]/15 border border-[#35D99A]/40 text-[#84F3C8]">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F8F6F0]">
            {verifiedDone ? 'ยืนยันอีเมลเรียบร้อยแล้ว!' : 'สมัครสมาชิกสำเร็จ!'}
          </h1>
          <p className="text-base text-[#D4DAE8] leading-relaxed">
            บัญชีของคุณพร้อมใช้งานแล้ว และได้รับแต้มต้อนรับ 100 คะแนน กดปุ่มด้านล่างเพื่อยืนยันอีเมลของคุณทันที หรือข้ามไปยังแดชบอร์ดสมาชิก
          </p>
          {errorMsg && (
            <p className="text-sm text-[#FF5577]">{errorMsg}</p>
          )}
          <div className="rounded-xl bg-[#080B14]/85 border border-white/10 p-3.5 text-left">
            <p className="text-xs text-[#9BA5BC]">Verification Token (Preview Mode)</p>
            <p className="mt-1 font-mono-tabular text-xs text-[#35E8FF] break-all">{verifyTokenPreview}</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button
              variant="primary"
              size="md"
              disabled={verifying || verifiedDone}
              onClick={handleQuickVerify}
              className="w-full sm:w-auto"
            >
              <span>{verifiedDone ? 'ยืนยันสำเร็จ กำลังเข้าสู่ระบบ...' : verifying ? 'กำลังยืนยัน...' : 'ยืนยันอีเมลทันที'}</span>
            </Button>
            <Button
              variant="secondary"
              size="md"
              onClick={() => navigate('/customer/dashboard', { replace: true })}
              className="w-full sm:w-auto"
            >
              <span>ไปที่แดชบอร์ดสมาชิก</span>
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="relative min-h-[calc(100vh-4.5rem)] bg-transparent loft-spark-backdrop flex items-center justify-center px-4 py-12 sm:py-16">
      <div className="relative z-10 w-full max-w-lg space-y-6">
        <div className="text-center space-y-2.5">
          <p className="text-sm font-semibold tracking-wider text-[#FF85C8]">
            {language === 'th' ? 'สมัครสมาชิก LOFT BAR RAMA 5' : 'JOIN LOFT BAR RAMA 5'}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#F8F6F0]">
            {language === 'th' ? 'สร้างบัญชีลูกค้าใหม่' : 'Create Member Account'}
          </h1>
          <p className="text-base text-[#D4DAE8] leading-relaxed">
            {language === 'th'
              ? 'รับแต้มสะสมทันที 100 แต้ม ติดตามสิทธิพิเศษ และรับการแจ้งเตือนโปรโมชั่นก่อนใคร'
              : 'Earn 100 welcome points and receive member-exclusive promotions.'}
          </p>
        </div>

        <Card variant="glass" className="p-6 sm:p-8 border-[#A56BFF]/35">
          {errorMsg && (
            <div
              role="alert"
              className="mb-5 rounded-xl bg-[#FF5577]/12 border border-[#FF5577]/40 px-4 py-3 text-sm text-[#FFB5C4]"
            >
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="reg-username" className="block text-sm font-medium text-[#E4E9F5] mb-1.5">
                  Username *
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9BA5BC]" />
                  <input
                    id="reg-username"
                    type="text"
                    required
                    minLength={3}
                    maxLength={32}
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="เช่น loftfan99"
                    className="h-12 w-full rounded-xl bg-[#080B14]/85 border border-white/15 pl-10 pr-3.5 text-base text-[#F8F6F0] placeholder:text-[#7F8AA3] focus:border-[#35E8FF] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="reg-fullname" className="block text-sm font-medium text-[#E4E9F5] mb-1.5">
                  {language === 'th' ? 'ชื่อ-นามสกุล *' : 'Full Name *'}
                </label>
                <input
                  id="reg-fullname"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={language === 'th' ? 'ชื่อที่ต้องการให้แสดง' : 'Your full name'}
                  className="h-12 w-full rounded-xl bg-[#080B14]/85 border border-white/15 px-3.5 text-base text-[#F8F6F0] placeholder:text-[#7F8AA3] focus:border-[#35E8FF] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="reg-email" className="block text-sm font-medium text-[#E4E9F5] mb-1.5">
                  Email *
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9BA5BC]" />
                  <input
                    id="reg-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="h-12 w-full rounded-xl bg-[#080B14]/85 border border-white/15 pl-10 pr-3.5 text-base text-[#F8F6F0] placeholder:text-[#7F8AA3] focus:border-[#35E8FF] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="reg-phone" className="block text-sm font-medium text-[#E4E9F5] mb-1.5">
                  {language === 'th' ? 'เบอร์โทรศัพท์ (ไม่บังคับ)' : 'Phone (Optional)'}
                </label>
                <div className="relative">
                  <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9BA5BC]" />
                  <input
                    id="reg-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="08x-xxx-xxxx"
                    className="h-12 w-full rounded-xl bg-[#080B14]/85 border border-white/15 pl-10 pr-3.5 text-base text-[#F8F6F0] placeholder:text-[#7F8AA3] focus:border-[#35E8FF] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div>
              <label htmlFor="reg-password" className="block text-sm font-medium text-[#E4E9F5] mb-1.5">
                {language === 'th' ? 'รหัสผ่าน (อย่างน้อย 8 ตัว มีตัวอักษรและตัวเลข) *' : 'Password (min 8 chars, letters & numbers) *'}
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9BA5BC]" />
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="h-12 w-full rounded-xl bg-[#080B14]/85 border border-white/15 pl-10 pr-11 text-base text-[#F8F6F0] placeholder:text-[#7F8AA3] focus:border-[#FF2E93] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword
                      ? language === 'th'
                        ? 'ซ่อนรหัสผ่าน'
                        : 'Hide password'
                      : language === 'th'
                        ? 'แสดงรหัสผ่าน'
                        : 'Show password'
                  }
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-[#9BA5BC] hover:text-[#F8F6F0] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {password.length > 0 && (
                <div className="mt-2 flex items-center gap-1.5">
                  {[1, 2, 3, 4].map((level) => (
                    <span
                      key={level}
                      className={`h-1.5 flex-1 rounded-full transition-colors ${
                        passwordStrength >= level
                          ? passwordStrength >= 3
                            ? 'bg-[#35D99A]'
                            : 'bg-[#F4C76A]'
                          : 'bg-white/10'
                      }`}
                    />
                  ))}
                  <span className="ml-1 text-xs text-[#D4DAE8]">
                    {passwordStrength >= 4
                      ? 'แข็งแรงมาก'
                      : passwordStrength >= 3
                        ? 'ปลอดภัยดี'
                        : 'ควรเพิ่มตัวอักษรและตัวเลข'}
                  </span>
                </div>
              )}
            </div>

            <div>
              <label htmlFor="reg-confirm" className="block text-sm font-medium text-[#E4E9F5] mb-1.5">
                {language === 'th' ? 'ยืนยันรหัสผ่านอีกครั้ง *' : 'Confirm Password *'}
              </label>
              <input
                id="reg-confirm"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={8}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className="h-12 w-full rounded-xl bg-[#080B14]/85 border border-white/15 px-3.5 text-base text-[#F8F6F0] placeholder:text-[#7F8AA3] focus:border-[#FF2E93] focus:outline-none"
              />
            </div>

            <Button type="submit" variant="primary" size="lg" disabled={submitting} className="w-full mt-2">
              <span>{submitting ? 'กำลังสร้างบัญชี...' : language === 'th' ? 'สมัครสมาชิกเลย' : 'Create Account'}</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>

          <p className="mt-6 pt-5 border-t border-white/[0.08] text-center text-sm text-[#D4DAE8]">
            {language === 'th' ? 'มีบัญชีอยู่แล้ว?' : 'Already a member?'}{' '}
            <Link to="/login" className="font-semibold text-[#35E8FF] hover:underline">
              {language === 'th' ? 'เข้าสู่ระบบที่นี่' : 'Sign in here'}
            </Link>
          </p>
        </Card>
      </div>
    </div>
  );
}
