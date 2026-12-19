import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  KeyRound,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  User,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { BackButton } from '../../components/ui/PageBackBar';
import { useAuth } from '../../context/AuthContext';
import { useSessionAuth } from '../../context/SessionAuthContext';
import { ApiError, authApi } from '../../services/authApi';

export function AdminLoginPage() {
  const navigate = useNavigate();
  const { signInWithGoogle } = useAuth();
  const { user, isAdminRole, setSessionUser } = useSessionAuth();

  const [bootstrapChecked, setBootstrapChecked] = useState(false);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [requiresSecret, setRequiresSecret] = useState(false);

  // Admin Login state
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [totpRequired, setTotpRequired] = useState(false);
  const [totpCode, setTotpCode] = useState('');
  const [lockSeconds, setLockSeconds] = useState(0);

  // Bootstrap Super Admin state
  const [setupSecret, setSetupSecret] = useState('');
  const [bootUsername, setBootUsername] = useState('');
  const [bootFullName, setBootFullName] = useState('');
  const [bootEmail, setBootEmail] = useState('');
  const [bootPassword, setBootPassword] = useState('');
  const [bootConfirm, setBootConfirm] = useState('');

  // Forced password change state (after first bootstrap)
  const [curPwd, setCurPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmNewPwd, setConfirmNewPwd] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  useEffect(() => {
    void authApi
      .getBootstrapStatus()
      .then((res) => {
        setNeedsSetup(res.needsSetup);
        setRequiresSecret(res.requiresSecret);
      })
      .catch(() => {
        setNeedsSetup(false);
      })
      .finally(() => setBootstrapChecked(true));
  }, []);

  useEffect(() => {
    if (lockSeconds <= 0) return;
    const t = window.setInterval(() => setLockSeconds((s) => (s > 1 ? s - 1 : 0)), 1000);
    return () => window.clearInterval(t);
  }, [lockSeconds]);

  useEffect(() => {
    if (user && isAdminRole && !user.mustChangePassword) {
      navigate('/admin/dashboard', { replace: true });
    }
  }, [user, isAdminRole, navigate]);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    setSubmitting(true);
    try {
      const res = await authApi.loginAdmin({
        identifier: identifier.trim(),
        password,
        totpCode: totpRequired ? totpCode.trim() : undefined,
      });

      if (res.requiresTwoFactor && !res.user) {
        setTotpRequired(true);
        setInfoMsg(res.message || 'กรุณากรอกรหัส 2FA 6 หลักจากแอป Authenticator');
        return;
      }

      if (res.user) {
        setSessionUser(res.user, 'admin');
        if (!res.user.mustChangePassword) {
          navigate('/admin/dashboard', { replace: true });
        }
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMsg(err.message);
        const rem = Number(err.data?.lockRemainingSec || 0);
        if (rem > 0) setLockSeconds(rem);
        if (err.data?.requiresTwoFactor) setTotpRequired(true);
      } else {
        setErrorMsg('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ผู้ดูแลระบบได้');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleBootstrapSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    if (bootPassword !== bootConfirm) {
      setErrorMsg('รหัสผ่านทั้งสองช่องไม่ตรงกัน');
      return;
    }

    setSubmitting(true);
    try {
      const res = await authApi.bootstrapSuperAdmin({
        setupSecret: requiresSecret ? setupSecret.trim() : undefined,
        username: bootUsername.trim(),
        fullName: bootFullName.trim(),
        email: bootEmail.trim(),
        password: bootPassword,
      });
      setSessionUser(res.user, 'admin');
      setCurPwd(bootPassword);
      setNeedsSetup(false);
      setInfoMsg(res.message);
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'ไม่สามารถสร้างบัญชี Super Admin ได้');
    } finally {
      setSubmitting(false);
    }
  };

  const handleForceChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (newPwd !== confirmNewPwd) {
      setErrorMsg('รหัสผ่านใหม่ทั้งสองช่องไม่ตรงกัน');
      return;
    }
    setSubmitting(true);
    try {
      const res = await authApi.changePassword(curPwd, newPwd);
      setSessionUser(res.user, 'admin');
      navigate('/admin/dashboard', { replace: true });
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'ไม่สามารถเปลี่ยนรหัสผ่านได้');
    } finally {
      setSubmitting(false);
    }
  };

  const handleFirebaseGoogleSignIn = async () => {
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'เข้าสู่ระบบด้วย Google ไม่สำเร็จ');
    } finally {
      setSubmitting(false);
    }
  };

  // Forced Password Change Screen (after Bootstrap or Admin Reset)
  if (user && isAdminRole && user.mustChangePassword) {
    return (
      <div className="min-h-screen bg-[#080B14] loft-spark-backdrop flex items-center justify-center px-4 py-12">
        <Card variant="glass" className="max-w-md w-full p-7 sm:p-8 border-[#F4C76A]/45 space-y-5">
          <div className="flex items-center gap-3 text-[#F4C76A]">
            <KeyRound className="h-6 w-6 shrink-0" />
            <div>
              <h1 className="font-display text-xl font-bold text-[#F4F1EA]">
                บังคับเปลี่ยนรหัสผ่านครั้งแรก
              </h1>
              <p className="text-xs text-[#B7BDCC]">
                บัญชี @{user.username} ({user.role}) ต้องตั้งรหัสผ่านใหม่เพื่อความปลอดภัยสูงสุด
              </p>
            </div>
          </div>

          {infoMsg && (
            <div className="rounded-xl bg-[#35D99A]/12 border border-[#35D99A]/40 px-4 py-3 text-xs text-[#84F3C8]">
              {infoMsg}
            </div>
          )}
          {errorMsg && (
            <div className="rounded-xl bg-[#FF5577]/12 border border-[#FF5577]/40 px-4 py-3 text-xs text-[#FFB5C4]">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleForceChangePassword} className="space-y-4">
            <div>
              <label className="block text-xs text-[#D7DDF0] mb-1">รหัสผ่านปัจจุบัน *</label>
              <input
                type="password"
                required
                value={curPwd}
                onChange={(e) => setCurPwd(e.target.value)}
                className="h-11 w-full rounded-xl bg-[#080B14] border border-white/15 px-3.5 text-sm text-[#F4F1EA]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#D7DDF0] mb-1">
                รหัสผ่านใหม่ถาวร (อย่างน้อย 8 ตัวอักษร + ตัวเลข) *
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={newPwd}
                onChange={(e) => setNewPwd(e.target.value)}
                className="h-11 w-full rounded-xl bg-[#080B14] border border-white/15 px-3.5 text-sm text-[#F4F1EA]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#D7DDF0] mb-1">ยืนยันรหัสผ่านใหม่ *</label>
              <input
                type="password"
                required
                minLength={8}
                value={confirmNewPwd}
                onChange={(e) => setConfirmNewPwd(e.target.value)}
                className="h-11 w-full rounded-xl bg-[#080B14] border border-white/15 px-3.5 text-sm text-[#F4F1EA]"
              />
            </div>
            <Button type="submit" variant="primary" size="md" disabled={submitting} className="w-full">
              <span>{submitting ? 'กำลังบันทึก...' : 'ยืนยันรหัสผ่านใหม่และเข้าสู่ระบบผู้ดูแล'}</span>
            </Button>
          </form>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#080B14] loft-spark-backdrop flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="flex items-center justify-between">
          <BackButton fallbackTo="/" label="ย้อนกลับหน้าหลัก" />
        </div>
        <div className="text-center space-y-2">
          <Link
            to="/"
            className="inline-block font-display text-2xl sm:text-3xl font-extrabold tracking-[0.12em] uppercase loft-neon-pink-sign"
          >
            LOFT BAR RAMA 5
          </Link>
          <p className="text-xs sm:text-sm font-medium text-[#35E8FF]">
            Admin Security Console · 7-Level RBAC Portal
          </p>
        </div>

        {/* One-Time Initial Super Admin Bootstrap Setup */}
        {bootstrapChecked && needsSetup ? (
          <Card variant="glass" className="p-6 sm:p-8 border-[#F4C76A]/45 space-y-5">
            <div className="flex items-start gap-3">
              <ShieldAlert className="h-6 w-6 text-[#F4C76A] shrink-0 mt-0.5" />
              <div>
                <h1 className="font-display text-lg sm:text-xl font-bold text-[#F4F1EA]">
                  ตั้งค่า Super Admin ครั้งแรก (One-Time Setup)
                </h1>
                <p className="mt-1 text-xs leading-relaxed text-[#B7BDCC]">
                  ยังไม่มีบัญชี Super Admin ในฐานข้อมูล กรุณาสร้างบัญชีผู้ดูแลสูงสุด (หน้าต่างนี้จะปิดอัตโนมัติทันทีหลังสร้างเสร็จ และบังคับเปลี่ยนรหัสผ่าน)
                </p>
              </div>
            </div>

            {errorMsg && (
              <div role="alert" className="rounded-xl bg-[#FF5577]/12 border border-[#FF5577]/40 px-4 py-3 text-xs text-[#FFB5C4]">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleBootstrapSubmit} className="space-y-3.5">
              {requiresSecret && (
                <div>
                  <label className="block text-xs text-[#F4C76A] font-medium mb-1">
                    One-Time Setup Secret (SUPER_ADMIN_SETUP_SECRET) *
                  </label>
                  <input
                    type="password"
                    required
                    value={setupSecret}
                    onChange={(e) => setSetupSecret(e.target.value)}
                    placeholder="กรอก Secret จาก Cloudflare Secrets / .env"
                    className="h-11 w-full rounded-xl bg-[#080B14] border border-[#F4C76A]/45 px-3.5 font-mono-tabular text-xs text-[#F4F1EA]"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[#D7DDF0] mb-1">Username *</label>
                  <input
                    type="text"
                    required
                    minLength={3}
                    value={bootUsername}
                    onChange={(e) => setBootUsername(e.target.value)}
                    placeholder="superadmin"
                    className="h-11 w-full rounded-xl bg-[#080B14] border border-white/15 px-3.5 text-sm text-[#F4F1EA]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#D7DDF0] mb-1">ชื่อ-นามสกุล *</label>
                  <input
                    type="text"
                    required
                    value={bootFullName}
                    onChange={(e) => setBootFullName(e.target.value)}
                    placeholder="LOFT BAR Owner"
                    className="h-11 w-full rounded-xl bg-[#080B14] border border-white/15 px-3.5 text-sm text-[#F4F1EA]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-[#D7DDF0] mb-1">Email ผู้ดูแลสูงสุด *</label>
                <input
                  type="email"
                  required
                  value={bootEmail}
                  onChange={(e) => setBootEmail(e.target.value)}
                  placeholder="admin@loftbarrama5.com"
                  className="h-11 w-full rounded-xl bg-[#080B14] border border-white/15 px-3.5 text-sm text-[#F4F1EA]"
                />
              </div>

              <div>
                <label className="block text-xs text-[#D7DDF0] mb-1">
                  รหัสผ่านเริ่มต้น (อย่างน้อย 8 ตัว + ตัวเลข) *
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={bootPassword}
                  onChange={(e) => setBootPassword(e.target.value)}
                  placeholder="••••••••"
                  className="h-11 w-full rounded-xl bg-[#080B14] border border-white/15 px-3.5 text-sm text-[#F4F1EA]"
                />
              </div>

              <div>
                <label className="block text-xs text-[#D7DDF0] mb-1">ยืนยันรหัสผ่าน *</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={bootConfirm}
                  onChange={(e) => setBootConfirm(e.target.value)}
                  placeholder="••••••••"
                  className="h-11 w-full rounded-xl bg-[#080B14] border border-white/15 px-3.5 text-sm text-[#F4F1EA]"
                />
              </div>

              <Button type="submit" variant="primary" size="lg" disabled={submitting} className="w-full mt-1">
                <ShieldCheck className="h-4 w-4" />
                <span>{submitting ? 'กำลังสร้างบัญชี Super Admin...' : 'สร้างบัญชี Super Admin และล็อก Setup'}</span>
              </Button>
            </form>

            <div className="pt-4 border-t border-white/[0.08] space-y-2">
              <button
                type="button"
                onClick={handleFirebaseGoogleSignIn}
                className="w-full py-2.5 rounded-xl border border-white/15 text-xs font-medium text-[#D7DDF0] hover:bg-white/[0.05] cursor-pointer"
              >
                หรือเข้าสู่ระบบเจ้าของร้านเดิมด้วย Google (Firebase)
              </button>
            </div>
          </Card>
        ) : (
          <Card variant="glass" className="p-6 sm:p-8 border-[#35E8FF]/35">
            <div className="flex items-center gap-2.5 mb-5">
              <ShieldCheck className="h-5 w-5 text-[#35E8FF]" />
              <h1 className="font-display text-lg font-bold text-[#F4F1EA]">
                เข้าสู่ระบบผู้ดูแลระบบ (Admin Login)
              </h1>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="mb-4 rounded-xl bg-[#FF5577]/12 border border-[#FF5577]/40 px-4 py-3 text-xs sm:text-sm text-[#FFB5C4] flex items-start gap-2"
              >
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {infoMsg && (
              <div className="mb-4 rounded-xl bg-[#35E8FF]/12 border border-[#35E8FF]/40 px-4 py-3 text-xs sm:text-sm text-[#7DF2FF]">
                {infoMsg}
              </div>
            )}

            <form onSubmit={handleAdminLogin} className="space-y-4">
              <div>
                <label htmlFor="adm-id" className="block text-xs sm:text-sm text-[#D7DDF0] mb-1.5">
                  Admin Username หรือ Email
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7C8499]" />
                  <input
                    id="adm-id"
                    type="text"
                    required
                    autoComplete="username"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="admin หรือ email@loftbarrama5.com"
                    className="h-11 w-full rounded-xl bg-[#080B14] border border-white/15 pl-10 pr-4 text-sm text-[#F4F1EA] focus:border-[#35E8FF] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="adm-pwd" className="block text-xs sm:text-sm text-[#D7DDF0] mb-1.5">
                  รหัสผ่าน
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7C8499]" />
                  <input
                    id="adm-pwd"
                    type="password"
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="h-11 w-full rounded-xl bg-[#080B14] border border-white/15 pl-10 pr-4 text-sm text-[#F4F1EA] focus:border-[#35E8FF] focus:outline-none"
                  />
                </div>
              </div>

              {totpRequired && (
                <div>
                  <label htmlFor="adm-totp" className="block text-xs sm:text-sm text-[#F4C76A] font-semibold mb-1.5">
                    รหัสยืนยันตัวตน 2FA (6 หลักจาก Authenticator)
                  </label>
                  <div className="relative">
                    <Smartphone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#F4C76A]" />
                    <input
                      id="adm-totp"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      value={totpCode}
                      onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="000000"
                      className="h-11 w-full rounded-xl bg-[#080B14] border border-[#F4C76A]/50 pl-10 pr-4 font-mono-tabular text-base tracking-[0.25em] text-[#F4F1EA] focus:border-[#F4C76A] focus:outline-none"
                    />
                  </div>
                </div>
              )}

              <Button
                type="submit"
                variant="primary"
                size="lg"
                disabled={submitting || lockSeconds > 0}
                className="w-full"
              >
                <Lock className="h-4 w-4" />
                <span>
                  {lockSeconds > 0
                    ? `บัญชีถูกล็อก (${lockSeconds}s)`
                    : submitting
                      ? 'กำลังตรวจสอบสิทธิ์...'
                      : totpRequired
                        ? 'ยืนยันรหัส 2FA และเข้าสู่ระบบ'
                        : 'เข้าสู่ระบบผู้ดูแลระบบ'}
                </span>
              </Button>
            </form>

            <div className="relative my-5 flex items-center">
              <div className="flex-1 border-t border-white/[0.08]" />
              <span className="px-3 text-[11px] text-[#7C8499]">หรือเข้าสู่ระบบคลังเมนู Firebase</span>
              <div className="flex-1 border-t border-white/[0.08]" />
            </div>

            <Button
              type="button"
              variant="secondary"
              size="md"
              disabled={submitting}
              onClick={handleFirebaseGoogleSignIn}
              className="w-full"
            >
              <span>เข้าสู่ระบบเจ้าของร้านด้วย Google</span>
            </Button>

            <div className="mt-5 pt-4 border-t border-white/[0.08] flex items-center justify-between text-xs">
              <Link to="/forgot-password" className="text-[#35E8FF] hover:underline">
                ลืมรหัสผ่าน?
              </Link>
              <Link to="/login" className="text-[#B7BDCC] hover:text-[#F4F1EA]">
                เข้าสู่ระบบลูกค้า →
              </Link>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
