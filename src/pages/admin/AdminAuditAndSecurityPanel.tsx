import React, { useCallback, useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  KeyRound,
  Save,
  Search,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import {
  ApiError,
  authApi,
  resolveApiUrl,
  type AuditLogDTO,
  type SecuritySettingsDTO,
} from '../../services/authApi';
import { useSessionAuth } from '../../context/SessionAuthContext';
import { AdminSettingsPanel as LegacyFirestoreSettingsPanel } from './AdminUsersLogsSettingsPanel';
import { useAuth } from '../../context/AuthContext';

export function AdminAuditLogsPanel() {
  const { hasPermission } = useSessionAuth();
  const canExport = hasPermission('export');

  const [logs, setLogs] = useState<AuditLogDTO[]>([]);
  const [search, setSearch] = useState('');
  const [severity, setSeverity] = useState('all');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authApi.getAdminAuditLogs({
        search: search.trim() || undefined,
        severity: severity !== 'all' ? severity : undefined,
        page,
        pageSize: 20,
      });
      setLogs(res.logs);
      setTotalPages(res.pagination.totalPages);
      setTotal(res.pagination.total);
    } finally {
      setLoading(false);
    }
  }, [search, severity, page]);

  useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  const handleExportCsv = () => {
    const qs = new URLSearchParams({ format: 'csv' });
    if (search.trim()) qs.set('search', search.trim());
    if (severity !== 'all') qs.set('severity', severity);
    window.location.href = resolveApiUrl(`/api/admin/audit-logs?${qs.toString()}`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-wider text-[#35E8FF]">
            IMMUTABLE SECURITY &amp; ADMIN AUDIT TRAIL
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#F4F1EA]">
            บันทึกความปลอดภัยและประวัติผู้ดูแลระบบ ({total})
          </h1>
          <p className="mt-1 text-sm text-[#9AA3B8]">
            บันทึกทุกการล็อกอิน การพยายามเข้าถึงโดยไม่ได้รับอนุญาต การเปลี่ยนสิทธิ์ การล็อกบัญชี และการตั้งค่าระบบ
          </p>
        </div>

        {canExport && (
          <Button variant="secondary" size="sm" onClick={handleExportCsv}>
            <Download className="h-4 w-4" />
            <span>ส่งออก CSV</span>
          </Button>
        )}
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7C8499]" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="ค้นหา Actor, Action, Resource หรือรายละเอียด..."
            className="h-11 w-full rounded-xl bg-[#141A27] border border-white/12 pl-10 pr-4 text-sm text-[#F4F1EA]"
          />
        </div>
        <select
          value={severity}
          onChange={(e) => {
            setSeverity(e.target.value);
            setPage(1);
          }}
          className="h-11 sm:w-44 rounded-xl bg-[#141A27] border border-white/12 px-3 text-sm text-[#F4F1EA]"
        >
          <option value="all">ทุกระดับความสำคัญ</option>
          <option value="info">Info</option>
          <option value="warning">Warning</option>
          <option value="critical">Critical Alert</option>
        </select>
      </div>

      <Card variant="glass" padded={false} className="border-white/[0.08]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/[0.08] text-[#9AA3B8]">
              <tr>
                <th className="px-4 py-3.5">วัน / เวลา</th>
                <th className="px-4 py-3.5">ผู้ดำเนินการ</th>
                <th className="px-4 py-3.5">Action</th>
                <th className="px-4 py-3.5">ระดับ</th>
                <th className="px-4 py-3.5">IP</th>
                <th className="px-4 py-3.5">รายละเอียด</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-[#9AA3B8]">กำลังโหลด Audit Logs...</td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-[#9AA3B8]">ไม่พบข้อมูล Audit Logs</td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3 font-mono-tabular text-[#9AA3B8] whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString('th-TH', { dateStyle: 'short', timeStyle: 'medium' })}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="font-medium text-[#F4F1EA]">{log.actorUsername}</span>
                      <span className="ml-1.5 font-mono-tabular text-[10px] text-[#F4C76A]">({log.actorRole})</span>
                    </td>
                    <td className="px-4 py-3 font-mono-tabular text-[#35E8FF] whitespace-nowrap">{log.action}</td>
                    <td className="px-4 py-3 font-semibold uppercase text-[11px]">
                      <span
                        className={
                          log.severity === 'critical'
                            ? 'text-[#FF5577]'
                            : log.severity === 'warning'
                              ? 'text-[#F4C76A]'
                              : 'text-[#35D99A]'
                        }
                      >
                        {log.severity}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono-tabular text-[#9AA3B8] whitespace-nowrap">{log.ipAddress || '-'}</td>
                    <td className="px-4 py-3 text-[#B7BDCC] max-w-[280px] truncate" title={JSON.stringify(log.details)}>
                      {log.resourceType}{log.resourceId ? ` (${log.resourceId})` : ''} · {JSON.stringify(log.details)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="border-t border-white/[0.08] px-5 py-3.5 flex items-center justify-between text-xs text-[#9AA3B8]">
          <span className="font-mono-tabular">
            หน้า {page} / {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="secondary" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}

export function AdminSecuritySettingsPanel() {
  const { user, hasPermission, refreshSession } = useSessionAuth();
  const { isOwner: isFirebaseOwner } = useAuth();
  const canManageSettings = hasPermission('manage_settings');

  const [settings, setSettings] = useState<SecuritySettingsDTO | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsMsg, setSettingsMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Admin 2FA state
  const [totpSecret, setTotpSecret] = useState<string | null>(null);
  const [totpUri, setTotpUri] = useState<string | null>(null);
  const [totpVerifyCode, setTotpVerifyCode] = useState('');
  const [disablePassword, setDisablePassword] = useState('');
  const [twoFaMsg, setTwoFaMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Admin own password change
  const [curPwd, setCurPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [pwdMsg, setPwdMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    void authApi
      .getAdminSettings()
      .then((res) => setSettings(res.settings))
      .catch(() => setSettings(null));
  }, []);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSavingSettings(true);
    setSettingsMsg(null);
    try {
      const res = await authApi.updateAdminSettings(settings);
      setSettings(res.settings);
      setSettingsMsg({ type: 'ok', text: res.message });
    } catch (err) {
      setSettingsMsg({ type: 'err', text: err instanceof ApiError ? err.message : 'บันทึกไม่สำเร็จ' });
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSetup2FA = async () => {
    setTwoFaMsg(null);
    try {
      const res = await authApi.setupAdmin2FA();
      setTotpSecret(res.secret);
      setTotpUri(res.otpauthUri);
    } catch (err) {
      setTwoFaMsg({ type: 'err', text: err instanceof ApiError ? err.message : 'ไม่สามารถสร้างคีย์ 2FA ได้' });
    }
  };

  const handleEnable2FA = async (e: React.FormEvent) => {
    e.preventDefault();
    setTwoFaMsg(null);
    try {
      const res = await authApi.enableAdmin2FA(totpVerifyCode.trim());
      setTwoFaMsg({ type: 'ok', text: res.message });
      setTotpSecret(null);
      setTotpUri(null);
      setTotpVerifyCode('');
      await refreshSession();
    } catch (err) {
      setTwoFaMsg({ type: 'err', text: err instanceof ApiError ? err.message : 'เปิดใช้งาน 2FA ไม่สำเร็จ' });
    }
  };

  const handleDisable2FA = async (e: React.FormEvent) => {
    e.preventDefault();
    setTwoFaMsg(null);
    try {
      const res = await authApi.disableAdmin2FA(disablePassword);
      setTwoFaMsg({ type: 'ok', text: res.message });
      setDisablePassword('');
      await refreshSession();
    } catch (err) {
      setTwoFaMsg({ type: 'err', text: err instanceof ApiError ? err.message : 'ปิดใช้งาน 2FA ไม่สำเร็จ' });
    }
  };

  const handleChangeOwnPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdMsg(null);
    try {
      const res = await authApi.changePassword(curPwd, newPwd);
      setPwdMsg({ type: 'ok', text: res.message });
      setCurPwd('');
      setNewPwd('');
    } catch (err) {
      setPwdMsg({ type: 'err', text: err instanceof ApiError ? err.message : 'เปลี่ยนรหัสผ่านไม่สำเร็จ' });
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-semibold tracking-wider text-[#FF85C8]">
          SECURITY POLICIES, 2FA &amp; SYSTEM SETTINGS
        </p>
        <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#F4F1EA]">
          ตั้งค่าความปลอดภัยและระบบหลัก (System Settings)
        </h1>
      </div>

      {/* Security Policies Form */}
      {settings && (
        <Card variant="glass" className="p-6 border-[#35E8FF]/30">
          <div className="flex items-center gap-2 border-b border-white/[0.08] pb-3.5">
            <ShieldCheck className="h-5 w-5 text-[#35E8FF]" />
            <h2 className="font-display text-lg font-bold text-[#F4F1EA]">
              นโยบายความปลอดภัย เซสชัน และคะแนนสมาชิก (D1 Security Policy)
            </h2>
          </div>

          {settingsMsg && (
            <div
              className={`mt-4 rounded-xl px-4 py-3 text-xs sm:text-sm border ${
                settingsMsg.type === 'ok'
                  ? 'bg-[#35D99A]/12 border-[#35D99A]/40 text-[#84F3C8]'
                  : 'bg-[#FF5577]/12 border-[#FF5577]/40 text-[#FFB5C4]'
              }`}
            >
              {settingsMsg.text}
            </div>
          )}

          <form onSubmit={handleSaveSettings} className="mt-5 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs text-[#D7DDF0] mb-1">จำกัดจำนวนครั้งล็อกอินผิด (Max Attempts)</label>
                <input
                  type="number"
                  min={3}
                  max={20}
                  disabled={!canManageSettings}
                  value={settings.max_login_attempts}
                  onChange={(e) => setSettings({ ...settings, max_login_attempts: Number(e.target.value) || 5 })}
                  className="h-11 w-full rounded-xl bg-[#080B14] border border-white/15 px-3.5 font-mono-tabular text-sm text-[#F4F1EA]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#D7DDF0] mb-1">ระยะเวลาล็อกบัญชี (นาที)</label>
                <input
                  type="number"
                  min={1}
                  max={1440}
                  disabled={!canManageSettings}
                  value={settings.lockout_minutes}
                  onChange={(e) => setSettings({ ...settings, lockout_minutes: Number(e.target.value) || 15 })}
                  className="h-11 w-full rounded-xl bg-[#080B14] border border-white/15 px-3.5 font-mono-tabular text-sm text-[#F4F1EA]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#D7DDF0] mb-1">อายุ Session แอดมิน (ชั่วโมง)</label>
                <input
                  type="number"
                  min={1}
                  max={168}
                  disabled={!canManageSettings}
                  value={settings.admin_session_hours}
                  onChange={(e) => setSettings({ ...settings, admin_session_hours: Number(e.target.value) || 12 })}
                  className="h-11 w-full rounded-xl bg-[#080B14] border border-white/15 px-3.5 font-mono-tabular text-sm text-[#F4F1EA]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#D7DDF0] mb-1">อายุ Session ลูกค้า (ชั่วโมง)</label>
                <input
                  type="number"
                  min={1}
                  max={720}
                  disabled={!canManageSettings}
                  value={settings.customer_session_hours}
                  onChange={(e) => setSettings({ ...settings, customer_session_hours: Number(e.target.value) || 168 })}
                  className="h-11 w-full rounded-xl bg-[#080B14] border border-white/15 px-3.5 font-mono-tabular text-sm text-[#F4F1EA]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#D7DDF0] mb-1">แต้มต้อนรับสมาชิกใหม่</label>
                <input
                  type="number"
                  min={0}
                  disabled={!canManageSettings}
                  value={settings.welcome_points}
                  onChange={(e) => setSettings({ ...settings, welcome_points: Number(e.target.value) || 0 })}
                  className="h-11 w-full rounded-xl bg-[#080B14] border border-white/15 px-3.5 font-mono-tabular text-sm text-[#F4F1EA]"
                />
              </div>
            </div>

            <div className="space-y-3 border-t border-white/[0.08] pt-4 text-sm text-[#F4F1EA]">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  disabled={!canManageSettings}
                  checked={settings.online_ordering_enabled}
                  onChange={(e) => setSettings({ ...settings, online_ordering_enabled: e.target.checked })}
                  className="accent-[#35E8FF]"
                />
                <span>เปิดใช้งานระบบประวัติการสั่งอาหารออนไลน์ (Order History)</span>
              </label>
            </div>

            {canManageSettings && (
              <div className="flex justify-end">
                <Button type="submit" variant="primary" size="md" disabled={savingSettings}>
                  <Save className="h-4 w-4" />
                  <span>{savingSettings ? 'กำลังบันทึก...' : 'บันทึกนโยบายความปลอดภัย'}</span>
                </Button>
              </div>
            )}
          </form>
        </Card>
      )}

      {/* Admin Two-Factor Authentication (TOTP) & Own Password */}
      {user && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card variant="glass" className="p-6 border-[#F4C76A]/35 space-y-4">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
              <div className="flex items-center gap-2">
                <Smartphone className="h-5 w-5 text-[#F4C76A]" />
                <h2 className="font-display text-base font-bold text-[#F4F1EA]">
                  Admin Two-Factor Authentication (2FA TOTP)
                </h2>
              </div>
              <span className={`text-xs font-semibold ${user.totpEnabled ? 'text-[#35D99A]' : 'text-[#9AA3B8]'}`}>
                {user.totpEnabled ? 'เปิดใช้งานแล้ว' : 'ยังไม่เปิดใช้งาน'}
              </span>
            </div>

            {twoFaMsg && (
              <div
                className={`rounded-xl px-4 py-3 text-xs border ${
                  twoFaMsg.type === 'ok'
                    ? 'bg-[#35D99A]/12 border-[#35D99A]/40 text-[#84F3C8]'
                    : 'bg-[#FF5577]/12 border-[#FF5577]/40 text-[#FFB5C4]'
                }`}
              >
                {twoFaMsg.text}
              </div>
            )}

            {user.totpEnabled ? (
              <form onSubmit={handleDisable2FA} className="space-y-3">
                <p className="text-xs text-[#B7BDCC]">
                  บัญชีผู้ดูแลของคุณได้รับการปกป้องด้วย 2FA (Google Authenticator / Authy) หากต้องการปิด กรุณายืนยันรหัสผ่านปัจจุบัน
                </p>
                <input
                  type="password"
                  required
                  placeholder="รหัสผ่านปัจจุบันเพื่อยืนยันปิด 2FA"
                  value={disablePassword}
                  onChange={(e) => setDisablePassword(e.target.value)}
                  className="h-10 w-full rounded-xl bg-[#080B14] border border-white/15 px-3 text-sm text-[#F4F1EA]"
                />
                <Button type="submit" variant="danger" size="sm">
                  ปิดใช้งาน 2FA
                </Button>
              </form>
            ) : totpSecret ? (
              <form onSubmit={handleEnable2FA} className="space-y-3.5">
                <p className="text-xs text-[#D7DDF0] leading-relaxed">
                  เพิ่มรหัส Secret ด้านล่างลงในแอป Google Authenticator / Authy / 1Password (Time-based 6 หลัก) แล้วกรอกรหัส 6 หลักที่แสดงเพื่อยืนยัน:
                </p>
                <div className="rounded-xl bg-[#080B14] border border-[#F4C76A]/35 p-3 space-y-1.5 text-xs">
                  <p className="text-[#9AA3B8]">Base32 Secret Key:</p>
                  <p className="font-mono-tabular text-sm font-bold text-[#F4C76A] tracking-wider break-all">
                    {totpSecret}
                  </p>
                  {totpUri && (
                    <p className="font-mono-tabular text-[10px] text-[#7C8499] break-all pt-1">{totpUri}</p>
                  )}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    placeholder="กรอกรหัส 6 หลัก"
                    value={totpVerifyCode}
                    onChange={(e) => setTotpVerifyCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    className="h-10 flex-1 rounded-xl bg-[#080B14] border border-white/15 px-3 font-mono-tabular text-sm tracking-[0.2em] text-[#F4F1EA]"
                  />
                  <Button type="submit" variant="primary" size="sm">
                    ยืนยันเปิด 2FA
                  </Button>
                </div>
              </form>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-[#B7BDCC] leading-relaxed">
                  เพิ่มชั้นความปลอดภัยด้วยรหัสยืนยัน 6 หลัก (RFC 6238 TOTP) ทุกครั้งที่เข้าสู่ระบบผ่านหน้า /admin/login
                </p>
                <Button type="button" variant="primary" size="sm" onClick={() => void handleSetup2FA()}>
                  <Smartphone className="h-4 w-4" />
                  <span>ตั้งค่า 2FA สำหรับบัญชีฉัน</span>
                </Button>
              </div>
            )}
          </Card>

          <Card variant="glass" className="p-6 border-[#FF2E93]/30 space-y-4">
            <div className="flex items-center gap-2 border-b border-white/[0.08] pb-3">
              <KeyRound className="h-5 w-5 text-[#FF85C8]" />
              <h2 className="font-display text-base font-bold text-[#F4F1EA]">
                เปลี่ยนรหัสผ่านบัญชีแอดมินของฉัน
              </h2>
            </div>

            {pwdMsg && (
              <div
                className={`rounded-xl px-4 py-3 text-xs border ${
                  pwdMsg.type === 'ok'
                    ? 'bg-[#35D99A]/12 border-[#35D99A]/40 text-[#84F3C8]'
                    : 'bg-[#FF5577]/12 border-[#FF5577]/40 text-[#FFB5C4]'
                }`}
              >
                {pwdMsg.text}
              </div>
            )}

            <form onSubmit={handleChangeOwnPassword} className="space-y-3">
              <input
                type="password"
                required
                placeholder="รหัสผ่านปัจจุบัน"
                value={curPwd}
                onChange={(e) => setCurPwd(e.target.value)}
                className="h-10 w-full rounded-xl bg-[#080B14] border border-white/15 px-3 text-sm text-[#F4F1EA]"
              />
              <input
                type="password"
                required
                minLength={8}
                placeholder="รหัสผ่านใหม่ (8+ ตัว มีตัวอักษรและตัวเลข)"
                value={newPwd}
                onChange={(e) => setNewPwd(e.target.value)}
                className="h-10 w-full rounded-xl bg-[#080B14] border border-white/15 px-3 text-sm text-[#F4F1EA]"
              />
              <Button type="submit" variant="secondary" size="sm">
                อัปเดตรหัสผ่านแอดมิน
              </Button>
            </form>
          </Card>
        </div>
      )}

      {/* Preserve existing Firestore Site Settings Panel if Firebase Owner is signed in */}
      {isFirebaseOwner && (
        <div className="pt-4 border-t border-white/[0.08]">
          <LegacyFirestoreSettingsPanel />
        </div>
      )}
    </div>
  );
}
