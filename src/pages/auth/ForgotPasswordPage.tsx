import React, { useEffect, useState } from 'react';
import { CheckCircle2, KeyRound, Lock, Mail } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { useLanguage } from '../../context/LanguageContext';
import { ApiError, authApi } from '../../services/authApi';

export function ForgotPasswordPage() {
  const { language } = useLanguage();
  const [searchParams] = useSearchParams();
  const tokenFromUrl = searchParams.get('token') || '';
  const verifyFromUrl = searchParams.get('verify') || '';

  const [step, setStep] = useState<'request' | 'reset' | 'done'>(tokenFromUrl ? 'reset' : 'request');
  const [identifier, setIdentifier] = useState('');
  const [resetToken, setResetToken] = useState(tokenFromUrl);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [previewToken, setPreviewToken] = useState<string | null>(null);

  useEffect(() => {
    if (!verifyFromUrl) return;
    void authApi
      .verifyEmail(verifyFromUrl)
      .then((res) => setInfoMsg(res.message))
      .catch((err) => setErrorMsg(err instanceof ApiError ? err.message : 'ยืนยันอีเมลไม่สำเร็จ'));
  }, [verifyFromUrl]);

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    setSubmitting(true);
    try {
      const res = await authApi.forgotPassword(identifier.trim());
      setInfoMsg(res.message);
      if (res.resetTokenPreview) {
        setPreviewToken(res.resetTokenPreview);
        setResetToken(res.resetTokenPreview);
      }
      setStep('reset');
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'ไม่สามารถส่งคำขอรีเซ็ตรหัสผ่านได้');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (newPassword !== confirmPassword) {
      setErrorMsg('รหัสผ่านใหม่ทั้งสองช่องไม่ตรงกัน');
      return;
    }
    setSubmitting(true);
    try {
      const res = await authApi.resetPassword(resetToken.trim(), newPassword);
      setInfoMsg(res.message);
      setStep('done');
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'ไม่สามารถตั้งรหัสผ่านใหม่ได้');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4.5rem)] bg-[#080B14] loft-spark-backdrop flex items-center justify-center px-4 py-12 sm:py-16">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <p className="text-xs sm:text-sm font-semibold tracking-wider text-[#35E8FF]">
            {language === 'th' ? 'กู้คืนความปลอดภัยบัญชี' : 'ACCOUNT RECOVERY'}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F4F1EA]">
            {step === 'done'
              ? 'ตั้งรหัสผ่านใหม่สำเร็จ'
              : step === 'reset'
                ? 'กำหนดรหัสผ่านใหม่'
                : 'ลืมรหัสผ่าน'}
          </h1>
          <p className="text-sm text-[#B7BDCC]">
            {step === 'request'
              ? 'กรอก Username หรือ Email ที่ลงทะเบียนไว้เพื่อรับรหัสรีเซ็ตรหัสผ่านแบบใช้ครั้งเดียว'
              : step === 'reset'
                ? 'กรอก Reset Token และตั้งรหัสผ่านใหม่ที่ปลอดภัย (อย่างน้อย 8 ตัวอักษร)'
                : 'เซสชันเก่าทั้งหมดถูกยกเลิกแล้ว คุณสามารถเข้าสู่ระบบด้วยรหัสผ่านใหม่ได้ทันที'}
          </p>
        </div>

        <Card variant="glass" className="p-6 sm:p-8 border-[#35E8FF]/35">
          {errorMsg && (
            <div role="alert" className="mb-4 rounded-xl bg-[#FF5577]/12 border border-[#FF5577]/40 px-4 py-3 text-xs sm:text-sm text-[#FFB5C4]">
              {errorMsg}
            </div>
          )}
          {infoMsg && (
            <div className="mb-4 rounded-xl bg-[#35D99A]/12 border border-[#35D99A]/40 px-4 py-3 text-xs sm:text-sm text-[#84F3C8]">
              {infoMsg}
            </div>
          )}

          {step === 'request' && (
            <form onSubmit={handleRequestReset} className="space-y-4">
              <div>
                <label htmlFor="fp-identifier" className="block text-xs sm:text-sm font-medium text-[#D7DDF0] mb-1.5">
                  Username หรือ Email
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7C8499]" />
                  <input
                    id="fp-identifier"
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="name@example.com หรือ username"
                    className="h-11 w-full rounded-xl bg-[#080B14] border border-white/15 pl-10 pr-4 text-sm text-[#F4F1EA] focus:border-[#35E8FF] focus:outline-none"
                  />
                </div>
              </div>
              <Button type="submit" variant="primary" size="md" disabled={submitting} className="w-full">
                <KeyRound className="h-4 w-4" />
                <span>{submitting ? 'กำลังสร้างคำขอ...' : 'ขอรหัสรีเซ็ตรหัสผ่าน'}</span>
              </Button>
              <button
                type="button"
                onClick={() => setStep('reset')}
                className="w-full text-center text-xs text-[#35E8FF] hover:underline cursor-pointer"
              >
                มี Reset Token อยู่แล้ว? กดเพื่อตั้งรหัสผ่านใหม่
              </button>
            </form>
          )}

          {step === 'reset' && (
            <form onSubmit={handleResetPassword} className="space-y-4">
              {previewToken && (
                <div className="rounded-xl bg-[#080B14] border border-[#35E8FF]/30 p-3 text-xs">
                  <p className="text-[#9AA3B8]">One-Time Reset Token (Preview Mode):</p>
                  <p className="mt-1 font-mono-tabular text-[#35E8FF] break-all">{previewToken}</p>
                </div>
              )}

              <div>
                <label htmlFor="fp-token" className="block text-xs sm:text-sm font-medium text-[#D7DDF0] mb-1.5">
                  Reset Token *
                </label>
                <input
                  id="fp-token"
                  type="text"
                  required
                  value={resetToken}
                  onChange={(e) => setResetToken(e.target.value)}
                  placeholder="วางรหัส Token ที่ได้รับ"
                  className="h-11 w-full rounded-xl bg-[#080B14] border border-white/15 px-3.5 font-mono-tabular text-xs text-[#F4F1EA] focus:border-[#35E8FF] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="fp-newpwd" className="block text-xs sm:text-sm font-medium text-[#D7DDF0] mb-1.5">
                  รหัสผ่านใหม่ (อย่างน้อย 8 ตัวอักษร มีตัวอักษรและตัวเลข) *
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7C8499]" />
                  <input
                    id="fp-newpwd"
                    type="password"
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="••••••••"
                    className="h-11 w-full rounded-xl bg-[#080B14] border border-white/15 pl-10 pr-4 text-sm text-[#F4F1EA] focus:border-[#FF2E93] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="fp-confirmpwd" className="block text-xs sm:text-sm font-medium text-[#D7DDF0] mb-1.5">
                  ยืนยันรหัสผ่านใหม่ *
                </label>
                <input
                  id="fp-confirmpwd"
                  type="password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="h-11 w-full rounded-xl bg-[#080B14] border border-white/15 px-3.5 text-sm text-[#F4F1EA] focus:border-[#FF2E93] focus:outline-none"
                />
              </div>

              <Button type="submit" variant="primary" size="md" disabled={submitting} className="w-full">
                <span>{submitting ? 'กำลังบันทึก...' : 'ยืนยันตั้งรหัสผ่านใหม่'}</span>
              </Button>
            </form>
          )}

          {step === 'done' && (
            <div className="text-center space-y-4">
              <CheckCircle2 className="mx-auto h-12 w-12 text-[#35D99A]" />
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Link
                  to="/login"
                  className="inline-flex items-center justify-center rounded-xl bg-[#FF2E93] px-5 py-2.5 text-sm font-semibold text-white hover:brightness-110"
                >
                  ไปหน้าเข้าสู่ระบบลูกค้า
                </Link>
                <Link
                  to="/admin/login"
                  className="inline-flex items-center justify-center rounded-xl border border-white/15 px-5 py-2.5 text-sm font-semibold text-[#D7DDF0] hover:bg-white/[0.06]"
                >
                  เข้าสู่ระบบแอดมิน
                </Link>
              </div>
            </div>
          )}

          {step !== 'done' && (
            <div className="mt-6 pt-4 border-t border-white/[0.08] text-center text-xs sm:text-sm">
              <Link to="/login" className="text-[#B7BDCC] hover:text-[#F4F1EA]">
                ← กลับไปหน้าเข้าสู่ระบบ
              </Link>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
