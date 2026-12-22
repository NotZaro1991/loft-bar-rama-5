import React, { useEffect, useRef, useState } from 'react';
import { KeyRound, Save, Upload, User } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { SafeImage } from '../../components/ui/SafeImage';
import { useSessionAuth } from '../../context/SessionAuthContext';
import { ApiError, authApi } from '../../services/authApi';
import { saveLocalMediaFile } from '../../utils/localMediaStore';

export function CustomerProfilePage() {
  const { user, setSessionUser } = useSessionAuth();
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [phone, setPhone] = useState(user?.profile?.phone || '');
  const [birthdate, setBirthdate] = useState(user?.profile?.birthdate || '');
  const [favoriteZone, setFavoriteZone] = useState(user?.profile?.favoriteZone || 'Camping Courtyard');
  const [avatarUrl, setAvatarUrl] = useState(user?.profile?.avatarUrl || '');
  const [promoOptIn, setPromoOptIn] = useState(user?.profile?.promoOptIn ?? true);

  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Change password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [savingPwd, setSavingPwd] = useState(false);
  const [pwdMsg, setPwdMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    if (!user) return;
    setFullName(user.fullName);
    setPhone(user.profile?.phone || '');
    setBirthdate(user.profile?.birthdate || '');
    setFavoriteZone(user.profile?.favoriteZone || 'Camping Courtyard');
    setAvatarUrl(user.profile?.avatarUrl || '');
    setPromoOptIn(user.profile?.promoOptIn ?? true);
  }, [user]);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    setUploadingAvatar(true);
    setProfileMsg(null);
    try {
      const { uri } = await saveLocalMediaFile(file);
      setAvatarUrl(uri);
      setProfileMsg({ type: 'ok', text: 'อัปโหลดรูปโปรไฟล์แล้ว กด "บันทึกโปรไฟล์" เพื่อยืนยัน' });
    } catch {
      setProfileMsg({ type: 'err', text: 'ไม่สามารถอัปโหลดรูปภาพได้' });
    } finally {
      setUploadingAvatar(false);
      e.target.value = '';
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg(null);
    try {
      const res = await authApi.updateCustomerProfile({
        fullName: fullName.trim(),
        phone: phone.trim(),
        birthdate: birthdate.trim(),
        favoriteZone,
        avatarUrl: avatarUrl.trim(),
        promoOptIn,
      });
      setSessionUser(res.user);
      setProfileMsg({ type: 'ok', text: res.message });
    } catch (err) {
      setProfileMsg({
        type: 'err',
        text: err instanceof ApiError ? err.message : 'ไม่สามารถบันทึกโปรไฟล์ได้',
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdMsg(null);
    if (newPassword !== confirmNewPassword) {
      setPwdMsg({ type: 'err', text: 'รหัสผ่านใหม่ทั้งสองช่องไม่ตรงกัน' });
      return;
    }
    setSavingPwd(true);
    try {
      const res = await authApi.changePassword(currentPassword, newPassword);
      setSessionUser(res.user);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setPwdMsg({ type: 'ok', text: res.message });
    } catch (err) {
      setPwdMsg({
        type: 'err',
        text: err instanceof ApiError ? err.message : 'เปลี่ยนรหัสผ่านไม่สำเร็จ',
      });
    } finally {
      setSavingPwd(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Edit Profile & Profile Picture */}
      <Card variant="glass" className="lg:col-span-7 p-6 border-[#35E8FF]/30">
        <div className="flex items-center gap-2.5 border-b border-white/[0.08] pb-4">
          <User className="h-5 w-5 text-[#35E8FF]" />
          <h2 className="font-display text-lg font-bold text-[#F4F1EA]">แก้ไขข้อมูลส่วนตัว &amp; รูปโปรไฟล์</h2>
        </div>

        {profileMsg && (
          <div
            className={`mt-4 rounded-xl px-4 py-3 text-xs sm:text-sm border ${
              profileMsg.type === 'ok'
                ? 'bg-[#35D99A]/12 border-[#35D99A]/40 text-[#84F3C8]'
                : 'bg-[#FF5577]/12 border-[#FF5577]/40 text-[#FFB5C4]'
            }`}
          >
            {profileMsg.text}
          </div>
        )}

        <form onSubmit={handleSaveProfile} className="mt-5 space-y-5">
          {/* Avatar Preview + Upload */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="h-20 w-20 rounded-2xl overflow-hidden border border-[#FF2E93]/45 bg-[#080B14] flex items-center justify-center shrink-0">
              {avatarUrl ? (
                <SafeImage src={avatarUrl} alt={fullName} className="h-full w-full object-cover" />
              ) : (
                <span className="font-display text-2xl font-bold text-[#FF85C8]">
                  {(fullName || 'LB').slice(0, 2).toUpperCase()}
                </span>
              )}
            </div>
            <div className="flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => void handleAvatarUpload(e)}
                  className="hidden"
                />
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={uploadingAvatar}
                  onClick={() => avatarInputRef.current?.click()}
                >
                  <Upload className="h-4 w-4" />
                  <span>{uploadingAvatar ? 'กำลังอัปโหลด...' : 'อัปโหลดรูปโปรไฟล์จากเครื่อง'}</span>
                </Button>
                {avatarUrl && (
                  <button
                    type="button"
                    onClick={() => setAvatarUrl('')}
                    className="inline-flex min-h-[36px] items-center rounded-lg border border-[#FF5577]/40 bg-[#FF5577]/10 px-3 text-xs font-medium text-[#FF85A1] hover:bg-[#FF5577]/20 transition-colors cursor-pointer"
                  >
                    ลบรูป
                  </button>
                )}
              </div>
              <input
                type="text"
                value={avatarUrl}
                onChange={(e) => setAvatarUrl(e.target.value)}
                placeholder="หรือวางลิงก์รูปภาพ https://..."
                className="h-10 w-full rounded-xl bg-[#080B14] border border-white/15 px-3 text-xs text-[#F4F1EA] placeholder:text-[#667085]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#D7DDF0] mb-1">ชื่อ-นามสกุล *</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="h-11 w-full rounded-xl bg-[#080B14] border border-white/15 px-3.5 text-sm text-[#F4F1EA]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#D7DDF0] mb-1">เบอร์โทรศัพท์</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="08x-xxx-xxxx"
                className="h-11 w-full rounded-xl bg-[#080B14] border border-white/15 px-3.5 text-sm text-[#F4F1EA]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#D7DDF0] mb-1">วันเกิด (สำหรับรับสิทธิ์โปรวันเกิด 10%)</label>
              <input
                type="date"
                value={birthdate}
                onChange={(e) => setBirthdate(e.target.value)}
                className="h-11 w-full rounded-xl bg-[#080B14] border border-white/15 px-3.5 font-mono-tabular text-sm text-[#F4F1EA]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#D7DDF0] mb-1">โซนที่นั่งประจำ</label>
              <select
                value={favoriteZone}
                onChange={(e) => setFavoriteZone(e.target.value)}
                className="h-11 w-full rounded-xl bg-[#080B14] border border-white/15 px-3.5 text-sm text-[#F4F1EA]"
              >
                <option value="Camping Courtyard">ลานแคมป์ปิ้งชิลล์</option>
                <option value="Live Music Stage Front">โซนหน้าเวทีดนตรีสด</option>
                <option value="Indoor Loft Air-Con">โซนห้องแอร์</option>
                <option value="VIP Party Table">โซนปาร์ตี้ VIP</option>
              </select>
            </div>
          </div>

          <label className="flex items-center gap-2.5 text-xs sm:text-sm text-[#D7DDF0] cursor-pointer">
            <input
              type="checkbox"
              checked={promoOptIn}
              onChange={(e) => setPromoOptIn(e.target.checked)}
              className="accent-[#FF2E93]"
            />
            <span>รับการแจ้งเตือนโปรโมชั่นและสิทธิพิเศษสำหรับสมาชิก LOFT BAR RAMA 5</span>
          </label>

          <div className="flex justify-end pt-2">
            <Button type="submit" variant="primary" size="md" disabled={savingProfile}>
              <Save className="h-4 w-4" />
              <span>{savingProfile ? 'กำลังบันทึก...' : 'บันทึกโปรไฟล์'}</span>
            </Button>
          </div>
        </form>
      </Card>

      {/* Change Password Card */}
      <Card variant="glass" className="lg:col-span-5 p-6 border-[#FF2E93]/30">
        <div className="flex items-center gap-2.5 border-b border-white/[0.08] pb-4">
          <KeyRound className="h-5 w-5 text-[#FF85C8]" />
          <h2 className="font-display text-lg font-bold text-[#F4F1EA]">เปลี่ยนรหัสผ่าน</h2>
        </div>

        <p className="mt-3 text-xs leading-relaxed text-[#9AA3B8]">
          ระบบจะเข้ารหัสรหัสผ่านใหม่ด้วย bcrypt และหมุนเวียน Session Cookie ใหม่ทันทีเพื่อความปลอดภัยสูงสุด
        </p>

        {pwdMsg && (
          <div
            className={`mt-4 rounded-xl px-4 py-3 text-xs sm:text-sm border ${
              pwdMsg.type === 'ok'
                ? 'bg-[#35D99A]/12 border-[#35D99A]/40 text-[#84F3C8]'
                : 'bg-[#FF5577]/12 border-[#FF5577]/40 text-[#FFB5C4]'
            }`}
          >
            {pwdMsg.text}
          </div>
        )}

        <form onSubmit={handleChangePassword} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs text-[#D7DDF0] mb-1">รหัสผ่านปัจจุบัน *</label>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="h-11 w-full rounded-xl bg-[#080B14] border border-white/15 px-3.5 text-sm text-[#F4F1EA]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#D7DDF0] mb-1">รหัสผ่านใหม่ (อย่างน้อย 8 ตัวอักษร + ตัวเลข) *</label>
            <input
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="h-11 w-full rounded-xl bg-[#080B14] border border-white/15 px-3.5 text-sm text-[#F4F1EA]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#D7DDF0] mb-1">ยืนยันรหัสผ่านใหม่ *</label>
            <input
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={confirmNewPassword}
              onChange={(e) => setConfirmNewPassword(e.target.value)}
              className="h-11 w-full rounded-xl bg-[#080B14] border border-white/15 px-3.5 text-sm text-[#F4F1EA]"
            />
          </div>

          <Button type="submit" variant="primary" size="md" disabled={savingPwd} className="w-full">
            <span>{savingPwd ? 'กำลังอัปเดต...' : 'อัปเดตรหัสผ่าน'}</span>
          </Button>
        </form>
      </Card>
    </div>
  );
}
