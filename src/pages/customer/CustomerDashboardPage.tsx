import React, { useCallback, useEffect, useState } from 'react';
import {
  Bell,
  Calculator,
  CheckCheck,
  Gift,
  Image as ImageIcon,
  MapPin,
  ShieldCheck,
  Sparkles,
  UtensilsCrossed,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card } from '../../components/ui/Card';
import {
  authApi,
  type CustomerProfileDTO,
  type UserNotificationDTO,
} from '../../services/authApi';
import { useSessionAuth } from '../../context/SessionAuthContext';

export function CustomerDashboardPage() {
  const { user } = useSessionAuth();

  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<CustomerProfileDTO | null>(null);
  const [notifications, setNotifications] = useState<UserNotificationDTO[]>([]);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const data = await authApi.getCustomerDashboard();
      setProfile(data.profile);
      setNotifications(data.notifications);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const handleReadAll = async () => {
    await authApi.markAllNotificationsRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  };

  const handleReadOne = async (id: string) => {
    await authApi.markNotificationRead(id);
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
  };

  const points = profile?.membershipPoints ?? 0;
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <div className="space-y-6">
      {/* KPI Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card variant="glass" className="p-6 border-[#FFB000]/35">
          <p className="text-sm text-[#B7C0D4]">แต้มสะสมสมาชิก (Points)</p>
          <p className="mt-2 font-mono-tabular text-3xl sm:text-4xl font-bold text-[#FFB000]">
            {loading ? '—' : points.toLocaleString()}
          </p>
          <p className="mt-1.5 text-sm text-[#D4DAE8]">
            ระดับ: {profile?.membershipTier.replace('_', ' ') || 'NEON MEMBER'}
          </p>
        </Card>

        <Card variant="glass" className="p-6 border-[#FF1493]/35">
          <p className="text-sm text-[#B7C0D4]">การแจ้งเตือนโปรโมชั่น</p>
          <p className="mt-2 font-mono-tabular text-3xl sm:text-4xl font-bold text-[#FF85D5]">
            {loading ? '—' : unreadCount}
          </p>
          <p className="mt-1.5 text-sm text-[#D4DAE8]">ข้อความยังไม่ได้อ่าน</p>
        </Card>

        <Card variant="glass" className="p-6 border-[#39FF14]/35">
          <p className="text-sm text-[#B7C0D4]">สถานะบัญชี</p>
          <p className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#39FF14] flex items-center gap-2">
            <ShieldCheck className="h-6 w-6" />
            <span>{user?.status === 'active' ? 'ปกติ (Active)' : user?.status}</span>
          </p>
          <p className="mt-1.5 text-sm text-[#D4DAE8]">
            {user?.emailVerified ? 'ยืนยันอีเมลแล้ว' : 'รอยืนยันอีเมล'}
          </p>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Member Quick Services & Perks */}
        <Card variant="glass" className="lg:col-span-6 p-6 sm:p-7 border-[#00F5FF]/30 space-y-5">
          <div className="flex items-center gap-2.5 border-b border-white/[0.08] pb-4">
            <Sparkles className="h-5 w-5 text-[#00F5FF]" />
            <h2 className="font-display text-xl font-bold text-[#F8F6F0]">
              เมนูด่วนสำหรับสมาชิก LOFT BAR RAMA 5
            </h2>
          </div>

          <p className="text-base leading-relaxed text-[#D4DAE8]">
            สำรวจเมนูอาหารและเครื่องดื่มล่าสุด วางแผนงบประมาณก่อนมาร้าน หรือเช็กเส้นทางมายังถนนนครอินทร์ได้ทันที
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <Link
              to="/menu"
              className="neon-menu-card flex items-center gap-3.5 rounded-xl p-4"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FFB000]/16 border border-[#FFB000]/45 text-[#FFB000]">
                <UtensilsCrossed className="h-5 w-5" />
              </span>
              <div>
                <p className="text-base font-bold text-[#F8F6F0]">เมนูอาหาร &amp; เครื่องดื่ม</p>
                <p className="text-sm text-[#B7C0D4]">ดูครบทุกหมวดพร้อมราคา</p>
              </div>
            </Link>

            <Link
              to="/budget"
              className="neon-drink-card flex items-center gap-3.5 rounded-xl p-4"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#00F5FF]/16 border border-[#00F5FF]/45 text-[#00F5FF]">
                <Calculator className="h-5 w-5" />
              </span>
              <div>
                <p className="text-base font-bold text-[#F8F6F0]">คำนวณงบประมาณ</p>
                <p className="text-sm text-[#B7C0D4]">วางแผนงบต่อหัวก่อนมา</p>
              </div>
            </Link>

            <Link
              to="/gallery"
              className="neon-menu-card flex items-center gap-3.5 rounded-xl p-4"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#9D00FF]/18 border border-[#9D00FF]/45 text-[#D19CFF]">
                <ImageIcon className="h-5 w-5" />
              </span>
              <div>
                <p className="text-base font-bold text-[#F8F6F0]">แกลเลอรีบรรยากาศ</p>
                <p className="text-sm text-[#B7C0D4]">ภาพและวิดีโอภายในร้าน</p>
              </div>
            </Link>

            <Link
              to="/contact"
              className="neon-menu-card flex items-center gap-3.5 rounded-xl p-4"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FF1493]/16 border border-[#FF1493]/45 text-[#FF85D5]">
                <MapPin className="h-5 w-5" />
              </span>
              <div>
                <p className="text-base font-bold text-[#F8F6F0]">แผนที่ &amp; ติดต่อร้าน</p>
                <p className="text-sm text-[#B7C0D4]">เปิดทุกวัน 18:00–00:00 น.</p>
              </div>
            </Link>
          </div>
        </Card>

        {/* Promotion & Account Notifications */}
        <Card variant="glass" className="lg:col-span-6 p-6 sm:p-7 border-[#FF1493]/30 flex flex-col">
          <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] pb-4">
            <div className="flex items-center gap-2">
              <Bell className="h-5 w-5 text-[#FF85D5]" />
              <h2 className="font-display text-xl font-bold text-[#F8F6F0]">
                การแจ้งเตือน &amp; โปรโมชั่น
              </h2>
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => void handleReadAll()}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#00F5FF]/35 bg-[#00F5FF]/10 px-3 text-sm font-medium text-[#00F5FF] hover:bg-[#00F5FF]/20 transition-colors cursor-pointer shrink-0"
              >
                <CheckCheck className="h-4 w-4" />
                <span>อ่านทั้งหมด</span>
              </button>
            )}
          </div>

          <div className="mt-4 flex-1 space-y-3 overflow-y-auto max-h-[380px] pr-1">
            {loading ? (
              <p className="text-base text-[#B7C0D4]">กำลังโหลดการแจ้งเตือน...</p>
            ) : notifications.length === 0 ? (
              <div className="py-10 text-center text-base text-[#B7C0D4]">
                <Gift className="mx-auto h-8 w-8 text-[#9BA5BC] mb-2" />
                <p>ยังไม่มีการแจ้งเตือนใหม่ในขณะนี้</p>
              </div>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  onClick={() => !n.isRead && void handleReadOne(n.id)}
                  className={`rounded-xl border p-4 transition-colors cursor-pointer ${
                    n.isRead
                      ? 'bg-white/[0.02] border-white/[0.06] text-[#B7C0D4]'
                      : 'bg-[#FF1493]/10 border-[#FF1493]/35 text-[#F8F6F0]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-base font-semibold">{n.title}</p>
                    {!n.isRead && (
                      <span className="text-xs font-bold text-[#FF85D5] shrink-0">ใหม่</span>
                    )}
                  </div>
                  <p className="mt-1 text-sm leading-relaxed text-[#D4DAE8]">{n.message}</p>
                  <p className="mt-2 font-mono-tabular text-xs text-[#9BA5BC]">
                    {new Date(n.createdAt).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' })}
                  </p>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
