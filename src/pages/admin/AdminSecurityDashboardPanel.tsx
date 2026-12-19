import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  UserPlus,
  Users,
  Wifi,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ApiError, authApi, type AdminDashboardStatsDTO } from '../../services/authApi';

interface Props {
  onNavigateRoute: (routeKey: string) => void;
}

export function AdminSecurityDashboardPanel({ onNavigateRoute }: Props) {
  const [stats, setStats] = useState<AdminDashboardStatsDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadStats = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await authApi.getAdminDashboard();
      setStats(data);
    } catch (err) {
      setErrorMsg(err instanceof ApiError ? err.message : 'ไม่สามารถโหลดข้อมูลแดชบอร์ดได้');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStats();
  }, [loadStats]);

  if (errorMsg) {
    return (
      <Card variant="glass" className="p-6 border-[#FF5577]/40 space-y-3">
        <p className="text-sm text-[#FFB5C4]">{errorMsg}</p>
        <Button variant="secondary" size="sm" onClick={() => void loadStats()}>
          ลองโหลดใหม่
        </Button>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-wider text-[#35E8FF]">
            EXECUTIVE SECURITY &amp; MEMBER OVERVIEW
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#F4F1EA]">
            แดชบอร์ดผู้ดูแลระบบ (Admin Dashboard)
          </h1>
          <p className="mt-1 text-sm text-[#9AA3B8]">
            ติดตามสถิติสมาชิก ลูกค้าออนไลน์ตามเซสชันจริง และแจ้งเตือนความปลอดภัยแบบเรียลไทม์
          </p>
        </div>

        <Button variant="secondary" size="sm" onClick={() => void loadStats()} disabled={loading}>
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          <span>รีเฟรชข้อมูล</span>
        </Button>
      </div>

      {/* 5 Executive KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        <Card variant="glass" className="p-4 border-[#35E8FF]/30">
          <div className="flex items-center justify-between text-[#35E8FF]">
            <span className="text-xs text-[#9AA3B8]">สมาชิกทั้งหมด</span>
            <Users className="h-4 w-4" />
          </div>
          <p className="mt-2 font-mono-tabular text-2xl font-bold text-[#F4F1EA]">
            {loading ? '—' : stats?.totalMembers ?? 0}
          </p>
        </Card>

        <Card variant="glass" className="p-4 border-[#FF2E93]/30">
          <div className="flex items-center justify-between text-[#FF85C8]">
            <span className="text-xs text-[#9AA3B8]">สมาชิกใหม่ (7 วัน)</span>
            <UserPlus className="h-4 w-4" />
          </div>
          <p className="mt-2 font-mono-tabular text-2xl font-bold text-[#FF85C8]">
            {loading ? '—' : `+${stats?.newMembers7d ?? 0}`}
          </p>
        </Card>

        <Card variant="glass" className="p-4 border-[#35D99A]/30">
          <div className="flex items-center justify-between text-[#35D99A]">
            <span className="text-xs text-[#9AA3B8]">ออนไลน์ขณะนี้</span>
            <Wifi className="h-4 w-4" />
          </div>
          <p className="mt-2 font-mono-tabular text-2xl font-bold text-[#35D99A]">
            {loading ? '—' : stats?.onlineCustomers ?? 0}
          </p>
        </Card>

        <Card variant="glass" className="p-4 border-[#A56BFF]/30">
          <div className="flex items-center justify-between text-[#CFAFFF]">
            <span className="text-xs text-[#9AA3B8]">ผู้ดูแลระบบ</span>
            <ShieldCheck className="h-4 w-4" />
          </div>
          <p className="mt-2 font-mono-tabular text-2xl font-bold text-[#CFAFFF]">
            {loading ? '—' : stats?.totalAdmins ?? 0}
          </p>
        </Card>

        <Card variant="glass" className="p-4 border-[#FF5577]/35">
          <div className="flex items-center justify-between text-[#FF5577]">
            <span className="text-xs text-[#9AA3B8]">Security Alerts</span>
            <ShieldAlert className="h-4 w-4" />
          </div>
          <p className="mt-2 font-mono-tabular text-2xl font-bold text-[#FF5577]">
            {loading ? '—' : stats?.securityAlertsCount ?? 0}
          </p>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card variant="glass" className="lg:col-span-7 p-5 border-white/[0.08]">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-base sm:text-lg font-bold text-[#F4F1EA]">
                กราฟสถิติสมาชิกใหม่ (7 วันล่าสุด)
              </h2>
              <p className="text-xs text-[#9AA3B8]">ข้อมูลจริงจากตารางสมาชิกในระบบ</p>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats?.memberGrowth || []}>
                <defs>
                  <linearGradient id="loftPinkArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#FF2E93" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#FF2E93" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="date" stroke="#7C8499" fontSize={12} />
                <YAxis allowDecimals={false} stroke="#7C8499" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0D1220',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '12px',
                    color: '#F4F1EA',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="newMembers"
                  name="สมาชิกใหม่"
                  stroke="#FF2E93"
                  fill="url(#loftPinkArea)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card variant="glass" className="lg:col-span-5 p-5 border-white/[0.08]">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-base sm:text-lg font-bold text-[#F4F1EA]">
                สัดส่วนผู้ใช้งานตามบทบาท (7 Roles)
              </h2>
              <p className="text-xs text-[#9AA3B8]">Role-Based Access Control Distribution</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateRoute('roles')}
              className="text-xs text-[#35E8FF] hover:underline cursor-pointer"
            >
              จัดการบทบาท →
            </button>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats?.roleDistribution || []} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis type="number" allowDecimals={false} stroke="#7C8499" fontSize={12} />
                <YAxis type="category" dataKey="role" stroke="#B7BDCC" fontSize={11} width={88} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0D1220',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '12px',
                    color: '#F4F1EA',
                  }}
                />
                <Bar dataKey="count" name="จำนวนบัญชี" fill="#A56BFF" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Recent Activity & Security Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card variant="glass" className="lg:col-span-7 p-5 border-white/[0.08]">
          <div className="flex items-center justify-between border-b border-white/[0.08] pb-3.5">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-[#35E8FF]" />
              <h2 className="font-display text-base font-bold text-[#F4F1EA]">
                สรุปกิจกรรมล่าสุด (Recent Activity)
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigateRoute('audit-logs')}
              className="text-xs text-[#35E8FF] hover:underline cursor-pointer"
            >
              ดู Audit Logs ทั้งหมด →
            </button>
          </div>

          <div className="mt-3 divide-y divide-white/[0.05] max-h-[340px] overflow-y-auto">
            {(stats?.recentActivity || []).length === 0 ? (
              <p className="py-8 text-center text-sm text-[#9AA3B8]">ยังไม่มีบันทึกกิจกรรม</p>
            ) : (
              stats?.recentActivity.map((log) => (
                <div key={log.id} className="py-3 flex items-start justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-mono-tabular font-semibold text-[#35E8FF]">{log.action}</p>
                    <p className="text-[#D7DDF0] mt-0.5 truncate">
                      โดย <strong>{log.actorUsername}</strong> ({log.actorRole}) · {log.resourceType}
                    </p>
                  </div>
                  <span className="font-mono-tabular text-[11px] text-[#7C8499] whitespace-nowrap">
                    {new Date(log.createdAt).toLocaleString('th-TH', {
                      dateStyle: 'short',
                      timeStyle: 'short',
                    })}
                  </span>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card variant="glass" className="lg:col-span-5 p-5 border-[#FF5577]/30">
          <div className="flex items-center justify-between border-b border-white/[0.08] pb-3.5">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-[#FF5577]" />
              <h2 className="font-display text-base font-bold text-[#F4F1EA]">
                แจ้งเตือนความปลอดภัย (Security Alerts)
              </h2>
            </div>
          </div>

          <div className="mt-3 space-y-2.5 max-h-[340px] overflow-y-auto">
            {(stats?.securityAlerts || []).length === 0 ? (
              <p className="py-8 text-center text-sm text-[#35D99A]">
                ไม่พบเหตุการณ์ผิดปกติด้านความปลอดภัย
              </p>
            ) : (
              stats?.securityAlerts.map((alert) => (
                <div
                  key={alert.id}
                  className={`rounded-xl border p-3 text-xs ${
                    alert.severity === 'critical'
                      ? 'bg-[#FF5577]/12 border-[#FF5577]/45 text-[#FFB5C4]'
                      : 'bg-[#F4C76A]/10 border-[#F4C76A]/35 text-[#FCE0A6]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-tabular font-bold">{alert.action}</span>
                    <span className="font-mono-tabular text-[10px] opacity-80">
                      {new Date(alert.createdAt).toLocaleTimeString('th-TH')}
                    </span>
                  </div>
                  <p className="mt-1 opacity-90">
                    Actor: {alert.actorUsername} ({alert.actorRole}) · IP: {alert.ipAddress || '-'}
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
