import React, { useEffect, useMemo, useState } from 'react';
import { History, KeyRound, Plus, Save, Search, Settings, Shield, Trash2, Users } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCatalog } from '../../context/CatalogContext';
import {
  deleteUserAccount,
  saveSystemSettings,
  saveUserAccount,
} from '../../services/firestoreCatalog';
import { SystemSettingsDoc, UserRole } from '../../types/catalog';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';

function formatBangkokTime(ts: { toDate?: () => Date } | null): string {
  if (!ts || typeof ts.toDate !== 'function') return '-';
  return new Intl.DateTimeFormat('th-TH', {
    timeZone: 'Asia/Bangkok',
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(ts.toDate());
}

/* =========================================================================
   8. USER & ROLE MANAGEMENT (OWNER ONLY + SELF PASSWORD CHANGE)
   ========================================================================= */
export function AdminUsersPanel() {
  const { actor, isOwner, changeUserPassword } = useAuth();
  const { users } = useCatalog();

  const [uid, setUid] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [role, setRole] = useState<UserRole>('ADMIN');
  const [staffCanEditStock, setStaffCanEditStock] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Change own password
  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [pwdFeedback, setPwdFeedback] = useState<string | null>(null);

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actor || !isOwner) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const existing = users.find((u) => u.uid === uid.trim());
      await saveUserAccount(
        actor,
        {
          uid: uid.trim(),
          username: username.trim(),
          email: email.trim(),
          displayName: displayName.trim(),
          role,
          isActive: true,
          staffCanEditStock,
        },
        existing
      );
      setFeedback(`บันทึกสิทธิ์ผู้ใช้งาน "${displayName}" (${role}) เรียบร้อยแล้ว`);
      setUid('');
      setUsername('');
      setEmail('');
      setDisplayName('');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'ไม่สามารถบันทึกผู้ใช้ได้');
    } finally {
      setSubmitting(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdFeedback(null);
    try {
      await changeUserPassword(currentPwd, newPwd);
      setCurrentPwd('');
      setNewPwd('');
      setPwdFeedback('เปลี่ยนรหัสผ่านเรียบร้อยแล้ว');
    } catch (err) {
      setPwdFeedback(
        err instanceof Error
          ? err.message
          : 'เปลี่ยนรหัสผ่านไม่สำเร็จ (หากเข้าสู่ระบบด้วย Google ให้เปลี่ยนรหัสผ่านที่บัญชี Google)'
      );
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F4F1EA]">
          จัดการผู้ใช้งานและสิทธิ์ (RBAC)
        </h1>
        <p className="mt-1 text-sm text-[#9C988E]">
          กำหนดบทบาท OWNER / ADMIN / MANAGER / STAFF ผ่าน Firestore Security Rules อย่างปลอดภัย (ห้ามเก็บ Password ในฐานข้อมูล)
        </p>
      </div>

      {feedback && (
        <div className="rounded-xl bg-[#34D399]/10 border border-[#34D399]/30 px-4 py-3 text-xs text-[#6EE7B7]">
          {feedback}
        </div>
      )}

      {isOwner ? (
        <>
          <Card variant="surface" className="p-6">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#F4F1EA] mb-4">
              <Plus className="h-4 w-4 text-[#E5A93C]" />
              <span>เพิ่ม / อัปเดตสิทธิ์ผู้ใช้งาน</span>
            </div>
            <p className="text-xs text-[#9C988E] mb-4">
              วิธีเพิ่มทีมงาน: ให้ทีมงานลงชื่อเข้าใช้หน้า /admin เพื่อรับ Firebase UID (หรือสร้างบัญชีใน Firebase Console → Authentication) แล้วนำ UID และ Email มากำหนดสิทธิ์ด้านล่าง
            </p>
            <form onSubmit={handleSaveUser} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <input
                type="text"
                required
                placeholder="Firebase UID *"
                value={uid}
                onChange={(e) => setUid(e.target.value)}
                className="h-11 rounded-xl bg-[#07080B] border border-white/[0.12] px-3.5 font-mono-tabular text-xs text-[#F4F1EA]"
              />
              <input
                type="text"
                required
                placeholder="Username / Login ID *"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="h-11 rounded-xl bg-[#07080B] border border-white/[0.12] px-3.5 text-sm text-[#F4F1EA]"
              />
              <input
                type="email"
                required
                placeholder="Email *"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-11 rounded-xl bg-[#07080B] border border-white/[0.12] px-3.5 text-sm text-[#F4F1EA]"
              />
              <input
                type="text"
                required
                placeholder="ชื่อที่แสดง *"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="h-11 rounded-xl bg-[#07080B] border border-white/[0.12] px-3.5 text-sm text-[#F4F1EA]"
              />
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="h-11 rounded-xl bg-[#07080B] border border-white/[0.12] px-3 text-sm text-[#F4F1EA]"
              >
                <option value="OWNER">OWNER (สิทธิ์สูงสุด)</option>
                <option value="ADMIN">ADMIN (จัดการทุกโมดูลและผู้ใช้)</option>
                <option value="MANAGER">MANAGER (จัดการเมนู วัตถุดิบ สูตร งบประมาณ รายงาน)</option>
                <option value="STAFF">STAFF (ดูเมนู ปรับสต็อก และบันทึกยอดขายที่ได้รับอนุญาต)</option>
              </select>

              <div className="flex items-center justify-between gap-3">
                <label className="flex items-center gap-2 text-xs text-[#B7B3A8] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={staffCanEditStock}
                    onChange={(e) => setStaffCanEditStock(e.target.checked)}
                    className="accent-[#E5A93C]"
                  />
                  <span>STAFF ปรับสินค้าหมดได้</span>
                </label>
                <Button type="submit" variant="primary" size="sm" disabled={submitting}>
                  บันทึก
                </Button>
              </div>
            </form>
          </Card>

          <Card variant="surface" padded={false}>
            <div className="border-b border-white/[0.08] px-6 py-4 flex items-center gap-2 text-sm font-semibold text-[#F4F1EA]">
              <Users className="h-4 w-4 text-[#22D3EE]" />
              <span>รายชื่อผู้ใช้งานทั้งหมด ({users.length})</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="border-b border-white/[0.06] text-[11px] text-[#7C7A74]">
                  <tr>
                    <th className="px-6 py-3">ชื่อ / Username</th>
                    <th className="px-4 py-3">Email</th>
                    <th className="px-4 py-3">บทบาท</th>
                    <th className="px-4 py-3">สถานะ</th>
                    <th className="px-6 py-3 text-right">จัดการ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {users.map((u) => (
                    <tr key={u.uid}>
                      <td className="px-6 py-3.5">
                        <p className="font-medium text-[#F4F1EA]">{u.displayName}</p>
                        <p className="font-mono-tabular text-[11px] text-[#7C7A74]">@{u.username}</p>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#B7B3A8]">{u.email}</td>
                      <td className="px-4 py-3.5 font-mono-tabular text-xs text-[#E5A93C] font-semibold">
                        {u.role}
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        {u.isActive ? (
                          <span className="text-[#34D399]">เปิดใช้งาน</span>
                        ) : (
                          <span className="text-[#F87171]">ระงับสิทธิ์</span>
                        )}
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        {actor && u.uid !== actor.uid && (
                          <div className="inline-flex items-center gap-2">
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() =>
                                void saveUserAccount(
                                  actor,
                                  {
                                    uid: u.uid,
                                    username: u.username,
                                    email: u.email,
                                    displayName: u.displayName,
                                    role: u.role,
                                    isActive: !u.isActive,
                                    staffCanEditStock: u.staffCanEditStock,
                                  },
                                  u
                                )
                              }
                            >
                              {u.isActive ? 'ระงับสิทธิ์' : 'เปิดสิทธิ์'}
                            </Button>
                            <button
                              type="button"
                              onClick={() => void deleteUserAccount(actor, u)}
                              className="p-2 text-[#9C988E] hover:text-[#F87171] cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      ) : (
        <Card variant="surface" className="p-6 text-sm text-[#B7B3A8] flex items-center gap-3">
          <Shield className="h-5 w-5 text-[#E5A93C] shrink-0" />
          <span>การเพิ่มและลบผู้ใช้งานสงวนสิทธิ์เฉพาะบทบาท OWNER เท่านั้น</span>
        </Card>
      )}

      {/* Self Password Change (for Email/Password accounts) */}
      <Card variant="surface" className="p-6 max-w-xl">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#F4F1EA] mb-4">
          <KeyRound className="h-4 w-4 text-[#22D3EE]" />
          <span>เปลี่ยนรหัสผ่านบัญชีของฉัน (สำหรับบัญชี Email/Password)</span>
        </div>
        {pwdFeedback && <p className="mb-3 text-xs text-[#E5A93C]">{pwdFeedback}</p>}
        <form onSubmit={handleChangePassword} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="password"
            required
            placeholder="รหัสผ่านปัจจุบัน"
            value={currentPwd}
            onChange={(e) => setCurrentPwd(e.target.value)}
            className="h-11 rounded-xl bg-[#07080B] border border-white/[0.12] px-3.5 text-sm text-[#F4F1EA]"
          />
          <input
            type="password"
            required
            minLength={6}
            placeholder="รหัสผ่านใหม่ (อย่างน้อย 6 ตัว)"
            value={newPwd}
            onChange={(e) => setNewPwd(e.target.value)}
            className="h-11 rounded-xl bg-[#07080B] border border-white/[0.12] px-3.5 text-sm text-[#F4F1EA]"
          />
          <div className="sm:col-span-2 flex justify-end">
            <Button type="submit" variant="secondary" size="sm">
              อัปเดตรหัสผ่าน
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}

/* =========================================================================
   9. ACTIVITY LOGS (IMMUTABLE AUDIT TRAIL)
   ========================================================================= */
export function AdminActivityLogsPanel() {
  const { activityLogs } = useCatalog();
  const [search, setSearch] = useState('');
  const [entityFilter, setEntityFilter] = useState('all');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activityLogs.filter((log) => {
      if (entityFilter !== 'all' && log.entityType !== entityFilter) return false;
      if (q) {
        const hay = `${log.actorName} ${log.actorEmail} ${log.action} ${log.entityName} ${log.oldValue} ${log.newValue}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [activityLogs, search, entityFilter]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F4F1EA]">
          ประวัติการทำงาน (Activity Logs)
        </h1>
        <p className="mt-1 text-sm text-[#9C988E]">
          บันทึกทุกการเพิ่มสินค้า แก้ไขราคา ลบสินค้า เปลี่ยนหมวดหมู่ และโปรโมชั่น พร้อมค่าเดิมและค่าใหม่ (แก้ไขหรือลบย้อนหลังไม่ได้)
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7C7A74]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ค้นหาชื่อผู้ทำรายการ สินค้า หรือการกระทำ..."
            className="h-11 w-full rounded-xl bg-[#0F1117] border border-white/[0.1] pl-10 pr-4 text-sm text-[#F4F1EA]"
          />
        </div>
        <select
          value={entityFilter}
          onChange={(e) => setEntityFilter(e.target.value)}
          className="h-11 sm:w-52 rounded-xl bg-[#0F1117] border border-white/[0.1] px-3 text-sm text-[#F4F1EA]"
        >
          <option value="all">ทุกประเภทข้อมูล</option>
          <option value="ingredient">วัตถุดิบ / ปรับราคา</option>
          <option value="supplier">ซัพพลายเออร์</option>
          <option value="recipe">สูตรต้นทุนอาหาร</option>
          <option value="budget">งบประมาณ</option>
          <option value="purchase">จัดซื้อวัตถุดิบ</option>
          <option value="sale">ยอดขายรายวัน</option>
          <option value="expense">ค่าใช้จ่ายดำเนินงาน</option>
          <option value="product">เมนู / สินค้า</option>
          <option value="category">หมวดหมู่</option>
          <option value="promotion">โปรโมชั่น</option>
          <option value="image">รูปภาพ</option>
          <option value="import">นำเข้าไฟล์</option>
          <option value="user">ผู้ใช้งาน</option>
          <option value="settings">ตั้งค่าระบบ</option>
        </select>
      </div>

      <Card variant="surface" padded={false}>
        {filtered.length === 0 ? (
          <div className="py-12 text-center">
            <History className="mx-auto h-7 w-7 text-[#7C7A74]" />
            <p className="mt-2 text-sm text-[#7C7A74]">ไม่พบบันทึกประวัติการทำงาน</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/[0.08] text-[#7C7A74]">
                <tr>
                  <th className="px-5 py-3">วันและเวลา</th>
                  <th className="px-4 py-3">ผู้ดำเนินการ</th>
                  <th className="px-4 py-3">การกระทำ</th>
                  <th className="px-4 py-3">รายการ</th>
                  <th className="px-4 py-3">ค่าเดิม</th>
                  <th className="px-5 py-3">ค่าใหม่</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {filtered.map((log) => (
                  <tr key={log.id} className="hover:bg-white/[0.02]">
                    <td className="px-5 py-3 font-mono-tabular text-[#9C988E] whitespace-nowrap">
                      {formatBangkokTime(log.createdAt)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="text-[#F4F1EA]">{log.actorName}</span>
                      <span className="ml-1.5 font-mono-tabular text-[10px] text-[#E5A93C]">
                        ({log.actorRole})
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono-tabular text-[#22D3EE] whitespace-nowrap">
                      {log.action}
                    </td>
                    <td className="px-4 py-3 text-[#F4F1EA]">{log.entityName}</td>
                    <td className="px-4 py-3 text-[#9C988E] max-w-[220px] truncate" title={log.oldValue}>
                      {log.oldValue}
                    </td>
                    <td className="px-5 py-3 text-[#6EE7B7] max-w-[260px] truncate" title={log.newValue}>
                      {log.newValue}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

/* =========================================================================
   10. SYSTEM SETTINGS (OWNER ONLY)
   ========================================================================= */
export function AdminSettingsPanel() {
  const { actor, isOwner } = useAuth();
  const { systemSettings } = useCatalog();

  const [form, setForm] = useState<Omit<SystemSettingsDoc, 'updatedAt' | 'updatedBy'>>({
    brandName: systemSettings.brandName,
    currency: 'THB',
    defaultLanguage: systemSettings.defaultLanguage,
    ageVerificationEnabled: systemSettings.ageVerificationEnabled,
    showRegulatedBeverages: systemSettings.showRegulatedBeverages,
    allowStaffStockEdit: systemSettings.allowStaffStockEdit,
    businessHoursTh: systemSettings.businessHoursTh,
    businessHoursEn: systemSettings.businessHoursEn,
    addressTh: systemSettings.addressTh,
    addressEn: systemSettings.addressEn,
    phoneNumber: systemSettings.phoneNumber,
    lineOaUrl: systemSettings.lineOaUrl,
    instagramUrl: systemSettings.instagramUrl,
    facebookUrl: systemSettings.facebookUrl,
    maxLoginAttempts: systemSettings.maxLoginAttempts,
  });
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    setForm({
      brandName: systemSettings.brandName,
      currency: 'THB',
      defaultLanguage: systemSettings.defaultLanguage,
      ageVerificationEnabled: systemSettings.ageVerificationEnabled,
      showRegulatedBeverages: systemSettings.showRegulatedBeverages,
      allowStaffStockEdit: systemSettings.allowStaffStockEdit,
      businessHoursTh: systemSettings.businessHoursTh,
      businessHoursEn: systemSettings.businessHoursEn,
      addressTh: systemSettings.addressTh,
      addressEn: systemSettings.addressEn,
      phoneNumber: systemSettings.phoneNumber,
      lineOaUrl: systemSettings.lineOaUrl,
      instagramUrl: systemSettings.instagramUrl,
      facebookUrl: systemSettings.facebookUrl,
      maxLoginAttempts: systemSettings.maxLoginAttempts,
    });
  }, [systemSettings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actor || !isOwner) return;
    setSaving(true);
    setFeedback(null);
    try {
      await saveSystemSettings(actor, form);
      setFeedback('บันทึกการตั้งค่าระบบลง Firestore เรียบร้อยแล้ว (มีผลทันทีบนเว็บไซต์ลูกค้า)');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'ไม่สามารถบันทึกการตั้งค่าได้');
    } finally {
      setSaving(false);
    }
  };

  if (!isOwner) {
    return (
      <Card variant="surface" className="p-6 flex items-center gap-3 text-sm text-[#B7B3A8]">
        <Settings className="h-5 w-5 text-[#E5A93C] shrink-0" />
        <span>การตั้งค่าระบบทั้งหมดสงวนสิทธิ์เฉพาะ OWNER เท่านั้น</span>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F4F1EA]">
          ตั้งค่าระบบ (System Settings)
        </h1>
        <p className="mt-1 text-sm text-[#9C988E]">
          ควบคุมข้อมูลร้าน เวลาทำการ ช่องทางติดต่อ LINE OA และนโยบายการแสดงผลบนเว็บไซต์ลูกค้า
        </p>
      </div>

      {feedback && (
        <div className="rounded-xl bg-[#34D399]/10 border border-[#34D399]/30 px-4 py-3 text-xs text-[#6EE7B7]">
          {feedback}
        </div>
      )}

      <Card variant="surface" className="p-6 max-w-3xl">
        <form onSubmit={handleSave} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#B7B3A8] mb-1">ชื่อแบรนด์ร้าน</label>
              <input
                type="text"
                required
                value={form.brandName}
                onChange={(e) => setForm((s) => ({ ...s, brandName: e.target.value }))}
                className="h-11 w-full rounded-xl bg-[#07080B] border border-white/[0.12] px-3.5 text-sm text-[#F4F1EA]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#B7B3A8] mb-1">จำกัดจำนวนครั้ง Login ผิด</label>
              <input
                type="number"
                min={3}
                max={20}
                value={form.maxLoginAttempts}
                onChange={(e) =>
                  setForm((s) => ({ ...s, maxLoginAttempts: Number(e.target.value) || 5 }))
                }
                className="h-11 w-full rounded-xl bg-[#07080B] border border-white/[0.12] px-3.5 font-mono-tabular text-sm text-[#F4F1EA]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#B7B3A8] mb-1">เวลาเปิดบริการ (ไทย)</label>
              <input
                type="text"
                value={form.businessHoursTh}
                onChange={(e) => setForm((s) => ({ ...s, businessHoursTh: e.target.value }))}
                className="h-11 w-full rounded-xl bg-[#07080B] border border-white/[0.12] px-3.5 text-sm text-[#F4F1EA]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#B7B3A8] mb-1">เวลาเปิดบริการ (อังกฤษ)</label>
              <input
                type="text"
                value={form.businessHoursEn}
                onChange={(e) => setForm((s) => ({ ...s, businessHoursEn: e.target.value }))}
                className="h-11 w-full rounded-xl bg-[#07080B] border border-white/[0.12] px-3.5 text-sm text-[#F4F1EA]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#B7B3A8] mb-1">เบอร์โทรศัพท์ร้าน (Quick-Call)</label>
              <input
                type="text"
                placeholder="เช่น 02-xxx-xxxx"
                value={form.phoneNumber}
                onChange={(e) => setForm((s) => ({ ...s, phoneNumber: e.target.value }))}
                className="h-11 w-full rounded-xl bg-[#07080B] border border-white/[0.12] px-3.5 text-sm text-[#F4F1EA]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#B7B3A8] mb-1">ลิงก์ LINE Official Account</label>
              <input
                type="url"
                placeholder="https://lin.ee/..."
                value={form.lineOaUrl}
                onChange={(e) => setForm((s) => ({ ...s, lineOaUrl: e.target.value }))}
                className="h-11 w-full rounded-xl bg-[#07080B] border border-white/[0.12] px-3.5 text-sm text-[#F4F1EA]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#B7B3A8] mb-1">Instagram URL</label>
              <input
                type="url"
                value={form.instagramUrl}
                onChange={(e) => setForm((s) => ({ ...s, instagramUrl: e.target.value }))}
                className="h-11 w-full rounded-xl bg-[#07080B] border border-white/[0.12] px-3.5 text-sm text-[#F4F1EA]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#B7B3A8] mb-1">Facebook URL</label>
              <input
                type="url"
                placeholder="https://www.facebook.com/..."
                value={form.facebookUrl}
                onChange={(e) => setForm((s) => ({ ...s, facebookUrl: e.target.value }))}
                className="h-11 w-full rounded-xl bg-[#07080B] border border-white/[0.12] px-3.5 text-sm text-[#F4F1EA]"
              />
            </div>
          </div>

          <div className="space-y-3 border-t border-white/[0.08] pt-4">
            <label className="flex items-center gap-2.5 text-sm text-[#F4F1EA] cursor-pointer">
              <input
                type="checkbox"
                checked={form.showRegulatedBeverages}
                onChange={(e) =>
                  setForm((s) => ({ ...s, showRegulatedBeverages: e.target.checked }))
                }
                className="accent-[#E5A93C]"
              />
              <span>แสดงหมวดรายการเครื่องดื่มแอลกอฮอล์/บุหรี่บนหน้าเมนู (ตรวจสอบความสอดคล้องกฎหมายโดยผู้ดูแล)</span>
            </label>
            <label className="flex items-center gap-2.5 text-sm text-[#F4F1EA] cursor-pointer">
              <input
                type="checkbox"
                checked={form.ageVerificationEnabled}
                onChange={(e) =>
                  setForm((s) => ({ ...s, ageVerificationEnabled: e.target.checked }))
                }
                className="accent-[#E5A93C]"
              />
              <span>เปิดหน้าต่างยืนยันอายุ 20 ปีขึ้นไปก่อนเข้าชมเว็บไซต์</span>
            </label>
          </div>

          <div className="flex justify-end pt-4 border-t border-white/[0.08]">
            <Button type="submit" variant="primary" size="md" disabled={saving}>
              <Save className="h-4 w-4" />
              <span>{saving ? 'กำลังบันทึก...' : 'บันทึกการตั้งค่าระบบ'}</span>
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
